import { DurableObject } from 'cloudflare:workers';
import {
  VALID_PLAYER_COUNTS, ROLE_META, ACHIEVEMENTS, DEFAULT_HOUSE_RULES, TABLE_REACTIONS,
  normalizePlayerCount, getSeatRules, getRolePoints, getRoleRankOrder,
  sanitizeHouseRules, pickNPuns
} from '../../js/config.js';
import {
  createDeck, cardStr, is3D, analyzeCombo, canBeat,
  computeNextSuitLock, formatSuitLock, isFoulFinish
} from '../../js/rules.js';
import { aiPickMove, popSmartWorst } from '../../js/ai.js';
import { validatePlayerName } from '../../js/nameFilter.js';
import {
  PLAYER_CHARACTERS, EXPRESSIONS, OUTFIT_PALETTES,
  BG_DESIGNS, BG_COLORS, FRAMES, DEFAULT_AVATAR
} from '../../js/avatar.js';

const VALID_DIFFS = new Set(['easy', 'medium', 'hard', 'super', 'expert']);
const VALID_ROUNDS = new Set([1, 3, 5]);
const VALID_TIMERS = new Set([0, 30, 60]);
const VALID_CHAR_IDS = new Set(PLAYER_CHARACTERS.map(c => c.id));
const VALID_EXPR_IDS = new Set(EXPRESSIONS.map(e => e.id));
const VALID_OUTFIT_IDS = new Set(OUTFIT_PALETTES.map(o => o.id));
const VALID_BG_IDS = new Set(BG_COLORS.map(b => b.id));
const VALID_PAT_IDS = new Set(BG_DESIGNS.map(p => p.id));
const VALID_FRAME_IDS = new Set(FRAMES.map(f => f.id));
const VALID_BADGE_IDS = new Set(ACHIEVEMENTS.map(a => a.id));
const VALID_REACTION_IDS = new Set(TABLE_REACTIONS.map(r => r.id));
const REACTION_COOLDOWN_MS = 1500;
const BOT_STYLES = ['blitz', 'control', 'revolution', 'hunter'];

const IDLE_TTL_MS = 45 * 60 * 1000;
const DISCONNECT_TAKEOVER_MS = 45 * 1000;
const PILE_CLEAR_DELAY_MS = 650;
const PASS_CLEAR_DELAY_MS = 480;
const BOT_TURN_DELAY_MS = 680;
const ROUND_END_DELAY_MS = 720;

/* Pure, mathematically uniform Fisher-Yates shuffle using CSPRNG rejection sampling */
function cryptoShuffle(deck) {
  const a = deck.slice();
  const buf = new Uint32Array(1);
  for (let i = a.length - 1; i > 0; i--) {
    const range = i + 1;
    const maxUnbiased = Math.floor(0x100000000 / range) * range;
    let r;
    do {
      crypto.getRandomValues(buf);
      r = buf[0];
    } while (r >= maxUnbiased);
    const j = r % range;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sanitizeAvatarPayload(raw) {
  const src = (raw && typeof raw === 'object') ? raw : {};
  const charId = VALID_CHAR_IDS.has(src.charId) ? src.charId : DEFAULT_AVATAR.charId;
  const ch = PLAYER_CHARACTERS.find(c => c.id === charId) || PLAYER_CHARACTERS[0];
  return {
    charId: ch.id,
    mode: ch.mode,
    expr: VALID_EXPR_IDS.has(src.expr) ? src.expr : DEFAULT_AVATAR.expr,
    outfitColor: VALID_OUTFIT_IDS.has(src.outfitColor) ? src.outfitColor : 'orig',
    bg: VALID_BG_IDS.has(src.bg) ? src.bg : DEFAULT_AVATAR.bg,
    bgPattern: VALID_PAT_IDS.has(src.bgPattern) ? src.bgPattern : DEFAULT_AVATAR.bgPattern,
    frame: VALID_FRAME_IDS.has(src.frame) ? src.frame : DEFAULT_AVATAR.frame
  };
}

function sanitizeProfile(raw, seatIdx) {
  const src = (raw && typeof raw === 'object') ? raw : {};
  const nameCheck = validatePlayerName(src.name || '', 16);
  const fallback = `Player ${seatIdx + 1}`;
  const name = (nameCheck.ok && nameCheck.cleaned) ? nameCheck.cleaned : fallback;
  const badgeId = (typeof src.badgeId === 'string' && VALID_BADGE_IDS.has(src.badgeId)) ? src.badgeId : null;
  const level = Math.max(1, Math.min(999, Math.floor(Number(src.level) || 1)));
  const prestige = Math.max(0, Math.min(99, Math.floor(Number(src.prestige) || 0)));
  const isFounder = !!src.isFounder;
  return {
    name,
    avatar: sanitizeAvatarPayload(src.avatar),
    badgeId,
    level,
    prestige,
    isFounder
  };
}

function sanitizeSettings(raw, prev = null) {
  const base = prev || { playerCount: 4, totalRounds: 3, botDiff: 'medium', turnTimerSec: 0, houseRules: { ...DEFAULT_HOUSE_RULES } };
  const baseCount = normalizePlayerCount(base.playerCount);
  const baseHR = sanitizeHouseRules(base.houseRules);
  if (!raw || typeof raw !== 'object') return { ...base, playerCount: baseCount, houseRules: baseHR };
  const playerCount = VALID_PLAYER_COUNTS.includes(Number(raw.playerCount)) ? Number(raw.playerCount) : baseCount;
  const totalRounds = VALID_ROUNDS.has(Number(raw.totalRounds)) ? Number(raw.totalRounds) : base.totalRounds;
  const botDiff = VALID_DIFFS.has(raw.botDiff) ? raw.botDiff : base.botDiff;
  const turnTimerSec = VALID_TIMERS.has(Number(raw.turnTimerSec)) ? Number(raw.turnTimerSec) : base.turnTimerSec;
  const houseRules = (raw.houseRules && typeof raw.houseRules === 'object')
    ? sanitizeHouseRules(raw.houseRules)
    : baseHR;
  return { playerCount, totalRounds, botDiff, turnTimerSec, houseRules };
}

function emptySeat(seatIdx) {
  return {
    id: seatIdx,
    seatIdx,
    occupied: false,
    isHuman: false,
    isBot: false,
    sessionToken: null,
    name: `Bot ${seatIdx + 1}`,
    avatar: null,
    badgeId: null,
    level: 1,
    prestige: 0,
    isFounder: false,
    ready: false,
    aiStyle: 'balanced',
    hand: [],
    score: 0,
    finished: false,
    bankrupt: false,
    fouled: false,
    roundRole: 'commoner',
    disconnectedAt: null
  };
}

function createInitialRoom(code, initialSettings) {
  const now = Date.now();
  const settings = sanitizeSettings(initialSettings);
  const n = settings.playerCount;
  return {
    code,
    phase: 'lobby', // lobby | exchange | play | roundEnd | matchEnd
    hostSeat: 0,
    settings,
    seats: Array.from({ length: n }, (_, i) => emptySeat(i)),
    round: 1,
    isFirstMoveOfRound: true,
    isRev: false,
    is11Back: false,
    suitLock: null,
    prevRoles: Array(n).fill('commoner'),
    turnIdx: 0,
    tablePlay: null,
    trickPlays: Array(n).fill(null),
    lastTrickRecord: null,
    lastPlayerId: null,
    passed: Array(n).fill(false),
    finishOrder: [],
    playedCards: [],
    exchange: null,
    ranked: null,
    nextRoundVotes: [],
    pendingAction: null,
    turnDeadline: null,
    lastActivityAt: now,
    expiresAt: now + IDLE_TTL_MS
  };
}

export class TycoonRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.room = null;
    this.lastReactionAt = new Map();
    // Allow keepalive ping/pong without waking the Durable Object from hibernation
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair(
        JSON.stringify({ type: 'ping' }),
        JSON.stringify({ type: 'pong' })
      )
    );
  }

  async loadRoom() {
    if (!this.room) {
      this.room = (await this.ctx.storage.get('room')) || null;
    }
    return this.room;
  }

  async saveRoom() {
    if (!this.room) return;
    const now = Date.now();
    this.room.lastActivityAt = now;
    this.room.expiresAt = now + IDLE_TTL_MS;
    await this.ctx.storage.put('room', this.room);
    await this.scheduleNextAlarm();
  }

  async scheduleNextAlarm() {
    if (!this.room) return;
    const times = [];
    if (this.room.pendingAction && typeof this.room.pendingAction.at === 'number') {
      times.push(this.room.pendingAction.at);
    }
    if (typeof this.room.turnDeadline === 'number') {
      times.push(this.room.turnDeadline);
    }
    if (typeof this.room.expiresAt === 'number') {
      times.push(this.room.expiresAt);
    }
    if (times.length > 0) {
      const nextAt = Math.min(...times);
      await this.ctx.storage.setAlarm(Math.max(Date.now() + 25, nextAt));
    }
  }

  getConnectedSeatSet() {
    const connected = new Set();
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && typeof att.seatIdx === 'number') {
        connected.add(att.seatIdx);
      }
    }
    return connected;
  }

  sendTo(ws, payload) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {}
  }

  broadcastEvent(event) {
    const msg = JSON.stringify({ type: 'game_event', event });
    for (const ws of this.ctx.getWebSockets()) {
      try { ws.send(msg); } catch {}
    }
  }

  buildSnapshotForSeat(seatIdx) {
    const r = this.room;
    const connected = this.getConnectedSeatSet();
    const mySeatObj = r.seats[seatIdx];

    let myExchange = null;
    if (r.phase === 'exchange' && r.exchange) {
      const ex = r.exchange;
      const myRole = r.prevRoles[seatIdx];
      const hasRP = ex.riSeat >= 0 && ex.poSeat >= 0;
      const waitingFor = [];
      if (!ex.tyDone && ex.tySeat >= 0) waitingFor.push(r.seats[ex.tySeat].name);
      if (hasRP && !ex.riDone) waitingFor.push(r.seats[ex.riSeat].name);

      if (seatIdx === ex.tySeat && !ex.tyDone) {
        myExchange = { role: 'tycoon', need: 2, received: ex.beToTy, waiting: false, waitingFor };
      } else if (hasRP && seatIdx === ex.riSeat && !ex.riDone) {
        myExchange = { role: 'rich', need: 1, received: ex.poToRi, waiting: false, waitingFor };
      } else {
        const isParticipant = seatIdx === ex.tySeat || seatIdx === ex.beSeat || (hasRP && (seatIdx === ex.riSeat || seatIdx === ex.poSeat));
        const gave = seatIdx === ex.beSeat ? ex.beToTy : (hasRP && seatIdx === ex.poSeat ? ex.poToRi : []);
        myExchange = { role: myRole, need: 0, gave, neutral: !isParticipant, waiting: true, waitingFor };
      }
    }

    return {
      type: 'room_state',
      code: r.code,
      phase: r.phase,
      hostSeat: r.hostSeat,
      mySeat: seatIdx,
      settings: r.settings,
      round: r.round,
      totalRounds: r.settings.totalRounds,
      isFirstMoveOfRound: r.isFirstMoveOfRound,
      isRev: r.isRev,
      is11Back: !!r.is11Back,
      suitLock: Array.isArray(r.suitLock) ? r.suitLock : null,
      prevRoles: r.prevRoles,
      turnIdx: r.turnIdx,
      tablePlay: r.tablePlay,
      trickPlays: r.trickPlays,
      lastTrickRecord: r.lastTrickRecord,
      lastPlayerId: r.lastPlayerId,
      passed: r.passed,
      finishOrder: r.finishOrder,
      playedCards: r.playedCards,
      ranked: r.ranked,
      nextRoundVotes: r.nextRoundVotes || [],
      turnDeadline: r.turnDeadline,
      serverNow: Date.now(),
      myHand: mySeatObj ? mySeatObj.hand : [],
      myExchange,
      seats: r.seats.map(s => ({
        id: s.seatIdx,
        seatIdx: s.seatIdx,
        occupied: s.occupied,
        isHuman: s.isHuman,
        isBot: s.isBot,
        name: s.name,
        avatar: s.avatar,
        badgeId: s.badgeId,
        level: s.level,
        prestige: s.prestige,
        isFounder: !!s.isFounder,
        ready: s.ready,
        connected: s.isHuman ? connected.has(s.seatIdx) : true,
        aiStyle: s.aiStyle,
        cardCount: s.hand.length,
        score: s.score,
        finished: s.finished,
        bankrupt: s.bankrupt,
        fouled: !!s.fouled,
        roundRole: s.roundRole
      }))
    };
  }

  broadcastState() {
    if (!this.room) return;
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && typeof att.seatIdx === 'number') {
        this.sendTo(ws, this.buildSnapshotForSeat(att.seatIdx));
      }
    }
  }

  async fetch(request) {
    const code = request.headers.get('X-Room-Code') || 'UNKNOWN';
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seatIdx: null, sessionToken: null, roomCode: code });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, rawMessage) {
    let msg;
    try {
      msg = JSON.parse(typeof rawMessage === 'string' ? rawMessage : new TextDecoder().decode(rawMessage));
    } catch {
      this.sendTo(ws, { type: 'error', code: 'BAD_JSON', message: 'Invalid message format.' });
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'ping') {
      this.sendTo(ws, { type: 'pong' });
      return;
    }

    await this.loadRoom();
    const att = ws.deserializeAttachment() || { seatIdx: null, sessionToken: null, roomCode: 'UNKNOWN' };

    if (msg.type === 'join_room') {
      await this.handleJoin(ws, att, msg);
      return;
    }

    if (!this.room || typeof att.seatIdx !== 'number') {
      this.sendTo(ws, { type: 'error', code: 'NOT_JOINED', message: 'Join a room first.' });
      return;
    }

    const seatIdx = att.seatIdx;
    switch (msg.type) {
      case 'update_profile':
        await this.handleUpdateProfile(seatIdx, msg.profile);
        break;
      case 'update_settings':
        await this.handleUpdateSettings(ws, seatIdx, msg.settings);
        break;
      case 'toggle_ready':
        await this.handleToggleReady(seatIdx, msg.ready);
        break;
      case 'start_match':
        await this.handleStartMatch(ws, seatIdx);
        break;
      case 'play_cards':
        await this.handlePlayCards(ws, seatIdx, msg.cardUids);
        break;
      case 'pass_turn':
        await this.handlePassTurn(ws, seatIdx);
        break;
      case 'submit_exchange':
        await this.handleSubmitExchange(ws, seatIdx, msg.cardUids);
        break;
      case 'next_round':
        await this.handleNextRound(seatIdx);
        break;
      case 'back_to_lobby':
        await this.handleBackToLobby(seatIdx);
        break;
      case 'send_reaction':
        this.handleSendReaction(seatIdx, msg.reactionId);
        break;
      case 'leave_room':
        await this.handleLeaveRoom(ws, seatIdx);
        break;
      default:
        break;
    }
  }

  handleSendReaction(seatIdx, reactionId) {
    if (!this.room || this.room.phase === 'lobby') return;
    if (typeof reactionId !== 'string' || !VALID_REACTION_IDS.has(reactionId)) return;
    const seat = this.room.seats[seatIdx];
    if (!seat || !seat.isHuman) return;
    const now = Date.now();
    const prev = this.lastReactionAt.get(seatIdx) || 0;
    if (now - prev < REACTION_COOLDOWN_MS) return;
    this.lastReactionAt.set(seatIdx, now);
    this.broadcastEvent({ kind: 'reaction', seatIdx, reactionId, name: seat.name, isFounder: !!seat.isFounder });
  }

  async webSocketClose(ws) {
    await this.loadRoom();
    const att = ws.deserializeAttachment();
    if (!this.room || !att || typeof att.seatIdx !== 'number') return;

    const seatIdx = att.seatIdx;
    const seat = this.room.seats[seatIdx];
    if (!seat || !seat.isHuman) return;

    // Check if another active socket already took over this same seat (reconnect)
    const stillConnected = this.ctx.getWebSockets().some(other => {
      if (other === ws) return false;
      const oAtt = other.deserializeAttachment();
      return oAtt && oAtt.seatIdx === seatIdx;
    });
    if (stillConnected) return;

    if (this.room.phase === 'lobby') {
      // In lobby, leaving/closing frees the seat cleanly
      this.room.seats[seatIdx] = emptySeat(seatIdx);
      this.reassignHostIfNeeded();
      await this.saveRoom();
      this.broadcastState();
    } else {
      // Mid-match: keep their seat reserved so they can reconnect; schedule grace takeover if it's their turn
      seat.disconnectedAt = Date.now();
      this.refreshTurnDeadline();
      await this.saveRoom();
      this.broadcastState();
      this.broadcastEvent({ kind: 'toast', text: `${seat.name} disconnected (reconnecting...)` });
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }

  reassignHostIfNeeded() {
    if (!this.room) return;
    const host = this.room.seats[this.room.hostSeat];
    if (host && host.occupied && host.isHuman) return;
    const nextHuman = this.room.seats.find(s => s.occupied && s.isHuman);
    this.room.hostSeat = nextHuman ? nextHuman.seatIdx : 0;
  }

  async handleJoin(ws, att, msg) {
    const code = att.roomCode;
    const mode = msg.mode === 'create' ? 'create' : 'join';

    if (!this.room) {
      if (mode !== 'create') {
        this.sendTo(ws, {
          type: 'error',
          code: 'ROOM_NOT_FOUND',
          message: `Room ${code} was not found. Double-check the 6-letter code or ask the host to create a room.`
        });
        try { ws.close(1000, 'Room not found'); } catch {}
        return;
      }
      this.room = createInitialRoom(code, msg.settings);
    }

    // Check if reclaiming an existing human seat via sessionToken
    if (typeof msg.sessionToken === 'string' && msg.sessionToken.length >= 8) {
      const existing = this.room.seats.find(s => s.isHuman && s.sessionToken === msg.sessionToken);
      if (existing) {
        // Close any older socket attached to this seat
        for (const other of this.ctx.getWebSockets()) {
          if (other === ws) continue;
          const oAtt = other.deserializeAttachment();
          if (oAtt && oAtt.seatIdx === existing.seatIdx) {
            other.serializeAttachment({ seatIdx: null, sessionToken: null, roomCode: code });
            try { other.close(1000, 'Reconnected elsewhere'); } catch {}
          }
        }
        existing.disconnectedAt = null;
        if (this.room.phase === 'lobby' && msg.profile) {
          Object.assign(existing, sanitizeProfile(msg.profile, existing.seatIdx));
        }
        ws.serializeAttachment({ seatIdx: existing.seatIdx, sessionToken: existing.sessionToken, roomCode: code });
        this.refreshTurnDeadline();
        await this.saveRoom();
        this.sendTo(ws, {
          type: 'joined',
          roomCode: code,
          seatIdx: existing.seatIdx,
          sessionToken: existing.sessionToken,
          reconnected: true
        });
        this.broadcastState();
        return;
      }
    }

    if (this.room.phase !== 'lobby') {
      this.sendTo(ws, {
        type: 'error',
        code: 'IN_PROGRESS',
        message: 'That match has already started. Wait for the next match or check your room code.'
      });
      try { ws.close(1000, 'In progress'); } catch {}
      return;
    }

    const freeSeat = this.room.seats.find(s => !s.occupied);
    if (!freeSeat) {
      const cap = this.room.seats.length;
      this.sendTo(ws, {
        type: 'error',
        code: 'ROOM_FULL',
        message: `This room is already full (${cap}/${cap} players).`
      });
      try { ws.close(1000, 'Room full'); } catch {}
      return;
    }

    const humanCountBefore = this.room.seats.filter(s => s.occupied && s.isHuman).length;
    const profile = sanitizeProfile(msg.profile, freeSeat.seatIdx);
    const token = crypto.randomUUID();

    freeSeat.occupied = true;
    freeSeat.isHuman = true;
    freeSeat.isBot = false;
    freeSeat.sessionToken = token;
    freeSeat.name = profile.name;
    freeSeat.avatar = profile.avatar;
    freeSeat.badgeId = profile.badgeId;
    freeSeat.level = profile.level;
    freeSeat.prestige = profile.prestige;
    freeSeat.isFounder = !!profile.isFounder;
    freeSeat.ready = humanCountBefore === 0; // Host starts ready
    freeSeat.disconnectedAt = null;

    if (humanCountBefore === 0) {
      this.room.hostSeat = freeSeat.seatIdx;
      if (msg.settings) {
        const nextSettings = sanitizeSettings(msg.settings, this.room.settings);
        this.room.settings = nextSettings;
        if (nextSettings.playerCount !== this.room.seats.length) {
          this.resizeLobbySeats(nextSettings.playerCount);
        }
      }
    }

    const assignedSeat = this.room.seats.find(s => s.sessionToken === token) || freeSeat;
    ws.serializeAttachment({ seatIdx: assignedSeat.seatIdx, sessionToken: token, roomCode: code });
    await this.saveRoom();
    this.sendTo(ws, {
      type: 'joined',
      roomCode: code,
      seatIdx: assignedSeat.seatIdx,
      sessionToken: token,
      reconnected: false
    });
    this.broadcastState();
  }

  resizeLobbySeats(nextCount) {
    const r = this.room;
    const target = normalizePlayerCount(nextCount);
    const humans = r.seats.filter(s => s.occupied && s.isHuman);
    if (target < humans.length) {
      return {
        ok: false,
        message: `Cannot shrink table to ${target}P while ${humans.length} players are in the room.`
      };
    }
    const oldToNew = new Map();
    const newSeats = Array.from({ length: target }, (_, idx) => emptySeat(idx));
    humans.forEach((h, newIdx) => {
      oldToNew.set(h.seatIdx, newIdx);
      newSeats[newIdx] = { ...h, id: newIdx, seatIdx: newIdx };
    });
    r.seats = newSeats;
    r.hostSeat = oldToNew.has(r.hostSeat) ? oldToNew.get(r.hostSeat) : 0;
    r.prevRoles = Array(target).fill('commoner');
    r.trickPlays = Array(target).fill(null);
    r.passed = Array(target).fill(false);

    for (const sock of this.ctx.getWebSockets()) {
      const sAtt = sock.deserializeAttachment();
      if (sAtt && typeof sAtt.seatIdx === 'number' && oldToNew.has(sAtt.seatIdx)) {
        sock.serializeAttachment({ ...sAtt, seatIdx: oldToNew.get(sAtt.seatIdx) });
      }
    }
    return { ok: true };
  }

  async handleUpdateProfile(seatIdx, profile) {
    if (this.room.phase !== 'lobby') return;
    const seat = this.room.seats[seatIdx];
    if (!seat || !seat.isHuman) return;
    const clean = sanitizeProfile(profile, seatIdx);
    seat.name = clean.name;
    seat.avatar = clean.avatar;
    seat.badgeId = clean.badgeId;
    seat.level = clean.level;
    seat.prestige = clean.prestige;
    seat.isFounder = !!clean.isFounder;
    await this.saveRoom();
    this.broadcastState();
  }

  async handleUpdateSettings(ws, seatIdx, rawSettings) {
    if (this.room.phase !== 'lobby') return;
    if (seatIdx !== this.room.hostSeat) return;
    const nextSettings = sanitizeSettings(rawSettings, this.room.settings);
    if (nextSettings.playerCount !== this.room.seats.length) {
      const res = this.resizeLobbySeats(nextSettings.playerCount);
      if (!res.ok) {
        this.sendTo(ws, { type: 'error', code: 'TOO_MANY_PLAYERS', message: res.message });
        return;
      }
    }
    this.room.settings = nextSettings;
    await this.saveRoom();
    this.broadcastState();
  }

  async handleToggleReady(seatIdx, ready) {
    if (this.room.phase !== 'lobby') return;
    const seat = this.room.seats[seatIdx];
    if (!seat || !seat.isHuman) return;
    seat.ready = typeof ready === 'boolean' ? ready : !seat.ready;
    await this.saveRoom();
    this.broadcastState();
  }

  async handleLeaveRoom(ws, seatIdx) {
    const seat = this.room.seats[seatIdx];
    if (seat && seat.isHuman) {
      if (this.room.phase === 'lobby') {
        this.room.seats[seatIdx] = emptySeat(seatIdx);
        this.reassignHostIfNeeded();
      } else {
        // Convert voluntary mid-match leaver into an AI bot so friends can keep playing smoothly
        seat.isHuman = false;
        seat.isBot = true;
        seat.sessionToken = null;
        seat.disconnectedAt = null;
        seat.name = `${seat.name} (BOT)`;
        this.reassignHostIfNeeded();
        this.broadcastEvent({ kind: 'toast', text: `${seat.name} took over the seat.` });
        if (this.room.phase === 'play' && this.room.turnIdx === seatIdx && !this.room.pendingAction) {
          this.room.pendingAction = { type: 'bot_turn', at: Date.now() + BOT_TURN_DELAY_MS, seatIdx };
        } else if (this.room.phase === 'exchange') {
          this.autoCompleteBotExchanges();
        }
      }
    }
    ws.serializeAttachment({ seatIdx: null, sessionToken: null, roomCode: this.room.code });
    await this.saveRoom();
    this.broadcastState();
    try { ws.close(1000, 'Left room'); } catch {}
  }

  async handleStartMatch(ws, seatIdx) {
    if (this.room.phase !== 'lobby') return;
    if (seatIdx !== this.room.hostSeat) {
      this.sendTo(ws, { type: 'error', code: 'NOT_HOST', message: 'Only the host can start the match.' });
      return;
    }
    const humans = this.room.seats.filter(s => s.occupied && s.isHuman);
    if (humans.length < 1) {
      this.sendTo(ws, { type: 'error', code: 'NEED_PLAYERS', message: 'At least 1 human player is required to start.' });
      return;
    }
    const unready = humans.filter(s => s.seatIdx !== this.room.hostSeat && !s.ready);
    if (unready.length > 0) {
      this.sendTo(ws, { type: 'error', code: 'NOT_READY', message: `Waiting for ${unready.map(u => u.name).join(', ')} to ready up.` });
      return;
    }

    // Fill any empty seats with AI bots
    const n = this.room.seats.length;
    const botNames = pickNPuns(n);
    let botIdx = 0;
    this.room.seats.forEach((s, i) => {
      s.score = 0;
      s.hand = [];
      s.finished = false;
      s.bankrupt = false;
      s.fouled = false;
      s.roundRole = 'commoner';
      if (!s.occupied) {
        s.occupied = true;
        s.isHuman = false;
        s.isBot = true;
        s.name = botNames[botIdx] || `Parlour Bot ${i + 1}`;
        s.avatar = null;
        s.badgeId = null;
        s.isFounder = false;
        s.aiStyle = BOT_STYLES[botIdx % BOT_STYLES.length];
        botIdx++;
      } else {
        s.aiStyle = 'balanced';
      }
    });

    this.room.round = 1;
    this.room.prevRoles = Array(n).fill('commoner');
    this.room.ranked = null;
    this.startRound();
    await this.saveRoom();
    this.broadcastState();
  }

  buildDealOrder(n, prevRoles) {
    const rules = getSeatRules(n);
    const used = new Set();
    const order = [];
    for (const role of rules.finishRoles) {
      const idx = prevRoles.findIndex((pr, i) => pr === role && !used.has(i));
      if (idx >= 0) {
        order.push(idx);
        used.add(idx);
      }
    }
    for (let i = 0; i < n; i++) {
      if (!used.has(i)) order.push(i);
    }
    return order;
  }

  startRound() {
    const r = this.room;
    const n = r.seats.length;
    r.pendingAction = null;
    r.turnDeadline = null;
    r.isFirstMoveOfRound = true;
    r.isRev = false;
    r.is11Back = false;
    r.suitLock = null;
    r.tablePlay = null;
    r.trickPlays = Array(n).fill(null);
    r.lastTrickRecord = null;
    r.lastPlayerId = null;
    r.passed = Array(n).fill(false);
    r.finishOrder = [];
    r.playedCards = [];
    r.exchange = null;
    r.ranked = null;
    r.nextRoundVotes = [];
    r.seats.forEach(s => {
      s.hand = [];
      s.finished = false;
      s.bankrupt = false;
      s.fouled = false;
      s.roundRole = 'commoner';
    });

    const deck = cryptoShuffle(createDeck());
    const dealOrder = r.round > 1
      ? this.buildDealOrder(n, r.prevRoles)
      : Array.from({ length: n }, (_, i) => i);
    deck.forEach((card, i) => {
      r.seats[dealOrder[i % n]].hand.push(card);
    });

    if (r.round === 1) {
      const starter = r.seats.findIndex(s => s.hand.some(is3D));
      r.turnIdx = starter >= 0 ? starter : 0;
      r.phase = 'play';
      this.broadcastEvent({ kind: 'round_start', round: 1, leaderSeat: r.turnIdx, text: `${r.seats[r.turnIdx].name} holds 3♦ — Lead!` });
      this.scheduleTurnAfterChange();
    } else {
      this.beginExchange();
    }
  }

  popBest(seat, n) {
    seat.hand.sort((a, b) => cardStr(b, false) - cardStr(a, false));
    return seat.hand.splice(0, n);
  }

  popBotWorst(seat, n) {
    const diff = this.room.settings.botDiff || 'medium';
    const style = seat.aiStyle || 'balanced';
    if (diff === 'expert' || diff === 'super' || style !== 'balanced') {
      return popSmartWorst(seat, n, style);
    }
    seat.hand.sort((a, b) => cardStr(a, false) - cardStr(b, false));
    return seat.hand.splice(0, n);
  }

  beginExchange() {
    const r = this.room;
    const rules = getSeatRules(r.seats.length);
    const tySeat = r.prevRoles.findIndex(role => role === 'tycoon');
    const rawRi = r.prevRoles.findIndex(role => role === 'rich');
    const rawPo = r.prevRoles.findIndex(role => role === 'poor');
    const beSeat = r.prevRoles.findIndex(role => role === 'beggar');
    const hasRP = rules.hasRichPoor && rawRi >= 0 && rawPo >= 0;
    const riSeat = hasRP ? rawRi : -1;
    const poSeat = hasRP ? rawPo : -1;

    const beToTy = this.popBest(r.seats[beSeat], 2);
    const poToRi = hasRP ? this.popBest(r.seats[poSeat], 1) : [];
    r.seats[tySeat].hand.push(...beToTy);
    if (hasRP) r.seats[riSeat].hand.push(...poToRi);

    r.exchange = {
      tySeat, riSeat, poSeat, beSeat,
      beToTy, poToRi,
      tyDone: false, riDone: !hasRP,
      tyGiven: null, riGiven: null
    };
    r.phase = 'exchange';
    this.autoCompleteBotExchanges();
  }

  autoCompleteBotExchanges() {
    const r = this.room;
    if (r.phase !== 'exchange' || !r.exchange) return;
    const ex = r.exchange;
    if (!ex.tyDone && ex.tySeat >= 0 && r.seats[ex.tySeat].isBot) {
      ex.tyGiven = this.popBotWorst(r.seats[ex.tySeat], 2);
      ex.tyDone = true;
    }
    if (!ex.riDone && ex.riSeat >= 0 && r.seats[ex.riSeat].isBot) {
      ex.riGiven = this.popBotWorst(r.seats[ex.riSeat], 1);
      ex.riDone = true;
    }
    if (ex.tyDone && ex.riDone) {
      this.completeExchange();
    } else {
      this.refreshTurnDeadline();
    }
  }

  completeExchange() {
    const r = this.room;
    const ex = r.exchange;
    if (!ex) return;
    if (ex.tyGiven && ex.beSeat >= 0) r.seats[ex.beSeat].hand.push(...ex.tyGiven);
    if (ex.riGiven && ex.poSeat >= 0) r.seats[ex.poSeat].hand.push(...ex.riGiven);
    const beName = r.seats[ex.beSeat].name;
    r.exchange = null;
    r.turnIdx = ex.beSeat;
    r.phase = 'play';
    r.turnDeadline = null;
    this.broadcastEvent({
      kind: 'exchange_done',
      leaderSeat: ex.beSeat,
      text: `Card Exchange complete — ${beName} (Beggar) leads Round ${r.round}!`
    });
    this.scheduleTurnAfterChange();
  }

  async handleSubmitExchange(ws, seatIdx, cardUids) {
    const r = this.room;
    if (r.phase !== 'exchange' || !r.exchange) return;
    const ex = r.exchange;
    const isTy = seatIdx === ex.tySeat && !ex.tyDone;
    const isRi = ex.riSeat >= 0 && seatIdx === ex.riSeat && !ex.riDone;
    if (!isTy && !isRi) return;

    const need = isTy ? 2 : 1;
    const uidSet = new Set(Array.isArray(cardUids) ? cardUids.map(Number) : []);
    if (uidSet.size !== need) {
      this.sendTo(ws, { type: 'error', code: 'BAD_EXCHANGE', message: `Select exactly ${need} card${need > 1 ? 's' : ''} to return.` });
      return;
    }

    const seat = r.seats[seatIdx];
    const chosen = seat.hand.filter(c => uidSet.has(c.uid));
    if (chosen.length !== need) {
      this.sendTo(ws, { type: 'error', code: 'BAD_EXCHANGE', message: 'Selected cards are not in your hand.' });
      return;
    }
    seat.hand = seat.hand.filter(c => !uidSet.has(c.uid));

    if (isTy) {
      ex.tyGiven = chosen;
      ex.tyDone = true;
    } else {
      ex.riGiven = chosen;
      ex.riDone = true;
    }

    if (ex.tyDone && ex.riDone) {
      this.completeExchange();
    } else {
      this.refreshTurnDeadline();
    }
    await this.saveRoom();
    this.broadcastState();
  }

  nextActive(from) {
    const n = this.room.seats.length || 4;
    for (let s = 1; s <= n; s++) {
      const i = (from + s) % n;
      const p = this.room.seats[i];
      if (!p.finished && !p.bankrupt) return i;
    }
    return -1;
  }

  unseenJokers() {
    return Math.max(0, 2 - this.room.playedCards.filter(c => c.isJoker).length);
  }

  refreshTurnDeadline() {
    const r = this.room;
    const connected = this.getConnectedSeatSet();
    if (r.pendingAction) {
      r.turnDeadline = null;
      return;
    }
    if (r.phase === 'play') {
      const cur = r.seats[r.turnIdx];
      if (!cur || cur.isBot || cur.finished || cur.bankrupt) {
        r.turnDeadline = null;
        return;
      }
      if (!connected.has(cur.seatIdx)) {
        r.turnDeadline = Date.now() + DISCONNECT_TAKEOVER_MS;
      } else if (r.settings.turnTimerSec > 0) {
        r.turnDeadline = Date.now() + r.settings.turnTimerSec * 1000;
      } else {
        r.turnDeadline = null;
      }
    } else if (r.phase === 'exchange' && r.exchange) {
      const ex = r.exchange;
      const pendingSeats = [];
      if (!ex.tyDone && ex.tySeat >= 0) pendingSeats.push(ex.tySeat);
      if (!ex.riDone && ex.riSeat >= 0) pendingSeats.push(ex.riSeat);
      const anyDisconnected = pendingSeats.some(s => r.seats[s]?.isHuman && !connected.has(s));
      if (anyDisconnected) {
        r.turnDeadline = Date.now() + DISCONNECT_TAKEOVER_MS;
      } else if (r.settings.turnTimerSec > 0) {
        r.turnDeadline = Date.now() + Math.max(30, r.settings.turnTimerSec) * 1000;
      } else {
        r.turnDeadline = null;
      }
    } else {
      r.turnDeadline = null;
    }
  }

  scheduleTurnAfterChange() {
    const r = this.room;
    if (r.phase !== 'play') return;
    const cur = r.seats[r.turnIdx];
    if (!cur || cur.finished || cur.bankrupt) return;
    if (cur.isBot) {
      r.turnDeadline = null;
      r.pendingAction = { type: 'bot_turn', at: Date.now() + BOT_TURN_DELAY_MS, seatIdx: cur.seatIdx };
    } else {
      r.pendingAction = null;
      this.refreshTurnDeadline();
    }
  }

  async handlePlayCards(ws, seatIdx, cardUids) {
    const r = this.room;
    if (r.phase !== 'play' || r.pendingAction || r.turnIdx !== seatIdx) return;
    const p = r.seats[seatIdx];
    if (!p || p.finished || p.bankrupt) return;

    const uidSet = new Set(Array.isArray(cardUids) ? cardUids.map(Number) : []);
    const cards = p.hand.filter(c => uidSet.has(c.uid));
    if (cards.length !== uidSet.size || cards.length === 0) {
      this.sendTo(ws, { type: 'error', code: 'BAD_CARDS', message: 'Selected cards are not in your hand.' });
      return;
    }

    const hr = sanitizeHouseRules(r.settings?.houseRules);
    const effectiveRev = !!(r.isRev !== !!r.is11Back);
    const combo = analyzeCombo(cards, { sequences: !!hr.sequences, tablePlay: r.tablePlay, rev: effectiveRev });
    const must3D = r.round === 1 && r.isFirstMoveOfRound;
    if (!combo || (must3D && !combo.cards.some(is3D)) || !canBeat(combo, r.tablePlay, effectiveRev, r.suitLock)) {
      this.sendTo(ws, { type: 'error', code: 'ILLEGAL_PLAY', message: 'That play is not legal.' });
      return;
    }

    this.executePlay(seatIdx, combo);
    await this.saveRoom();
    this.broadcastState();
  }

  async handlePassTurn(ws, seatIdx) {
    const r = this.room;
    if (r.phase !== 'play' || r.pendingAction || r.turnIdx !== seatIdx) return;
    if (!r.tablePlay) {
      this.sendTo(ws, { type: 'error', code: 'CANNOT_PASS_LEAD', message: 'You must lead a card.' });
      return;
    }
    this.executePass(seatIdx);
    await this.saveRoom();
    this.broadcastState();
  }

  executePlay(pid, combo) {
    const r = this.room;
    const n = r.seats.length;
    const rules = getSeatRules(n);
    const hr = sanitizeHouseRules(r.settings?.houseRules);
    const p = r.seats[pid];
    const prevTp = r.tablePlay;
    const effectiveRevBefore = !!(r.isRev !== !!r.is11Back);

    r.isFirstMoveOfRound = false;
    r.turnDeadline = null;
    const uids = new Set(combo.cards.map(c => c.uid));
    p.hand = p.hand.filter(c => !uids.has(c.uid));
    r.playedCards.push(...combo.cards);
    const wasSingleJ = prevTp && prevTp.isPureJoker && prevTp.count === 1;
    r.tablePlay = combo;
    r.trickPlays[pid] = combo;
    r.lastPlayerId = pid;

    const events = [{ kind: 'play', seatIdx: pid, label: combo.label }];
    let clearPile = false;
    let clearReason = '';

    // Suit Lock activation
    if (hr.suitLock && !r.suitLock && prevTp) {
      const locked = computeNextSuitLock(combo, prevTp, r.suitLock);
      if (locked) {
        r.suitLock = locked;
        const sym = formatSuitLock(locked);
        events.push({ kind: 'speech', seatIdx: pid, text: `🔒 ${sym} LOCK!` });
        events.push({ kind: 'toast', text: `Suit Lock active: ${sym} only!` });
      }
    }

    if (combo.isPureJoker && combo.count === 2) {
      clearPile = true;
      clearReason = 'Double Joker';
      events.push({ kind: 'speech', seatIdx: pid, text: 'DOUBLE JOKER!', sfx: 'stop8' });
    }
    if (combo.isSingle3S && wasSingleJ) {
      clearPile = true;
      clearReason = '3♠ Reversal';
      events.push({ kind: 'speech', seatIdx: pid, text: '3♠ SNIPE!', sfx: 'snipe' });
    }
    if (combo.isQuad) {
      r.isRev = !r.isRev;
      events.push({ kind: 'revolution', seatIdx: pid, on: r.isRev });
    }
    if (combo.isEight) {
      clearPile = true;
      clearReason = combo.isQuad ? 'Quad 8-Stop + Rev' : '8-Stop';
      events.push({ kind: 'speech', seatIdx: pid, text: '8-STOP!', sfx: 'stop8' });
    }

    // 11-Back temporary polarity reversal until pile clears (skipped on Quad J to avoid self-canceling Revolution)
    if (hr.elevenBack && combo.isJack && !combo.isQuad && !clearPile) {
      r.is11Back = !r.is11Back;
      events.push({ kind: 'speech', seatIdx: pid, text: '🔄 11-BACK!', sfx: 'rev' });
      events.push({ kind: 'toast', text: '11-Back! Card strength reversed for this trick.' });
    }

    if (p.hand.length === 0) {
      const cleanDoneCount = r.seats.filter(pl => pl.finished && !pl.bankrupt && !pl.fouled).length;
      const bottomDoneCount = r.seats.filter(pl => pl.bankrupt || pl.fouled).length;
      p.finished = true;
      r.finishOrder.push(pid);

      if (isFoulFinish(combo, effectiveRevBefore, hr)) {
        p.fouled = true;
        p.roundRole = rules.finishRoles[Math.max(0, n - 1 - bottomDoneCount)];
        events.push({
          kind: 'foul',
          seatIdx: pid,
          text: `${p.name} FOULED OUT — drops to ${ROLE_META[p.roundRole]?.label || p.roundRole}!`
        });
      } else {
        events.push({ kind: 'speech', seatIdx: pid, text: 'OUT!' });
        p.roundRole = rules.finishRoles[Math.min(cleanDoneCount, n - 1)];
        if (cleanDoneCount === 0 && r.round > 1) {
          const defTy = r.prevRoles.findIndex(role => role === 'tycoon');
          if (defTy >= 0 && defTy !== pid && !r.seats[defTy].finished && !r.seats[defTy].bankrupt) {
            const dt = r.seats[defTy];
            dt.bankrupt = true;
            dt.roundRole = rules.finishRoles[Math.max(0, n - 1 - bottomDoneCount)];
            r.playedCards.push(...dt.hand);
            dt.hand = [];
            events.push({ kind: 'bankrupt', seatIdx: defTy, bySeatIdx: pid, text: `${dt.name} is BANKRUPT!` });
          }
        }
      }
    }

    const active = r.seats.filter(pl => !pl.finished && !pl.bankrupt);
    if (active.length <= 1) {
      events.forEach(ev => this.broadcastEvent(ev));
      if (active.length === 1) {
        const cleanDoneCount = r.seats.filter(pl => pl.finished && !pl.bankrupt && !pl.fouled).length;
        active[0].roundRole = rules.finishRoles[Math.min(cleanDoneCount, n - 1)];
        active[0].finished = true;
        r.finishOrder.push(active[0].seatIdx);
      }
      r.pendingAction = { type: 'finish_round', at: Date.now() + ROUND_END_DELAY_MS };
      return;
    }

    // 5-Skip: skip 1 active non-passed opponent per 5 played (skipping all clears pile)
    let customNextTurn = null;
    if (hr.fiveSkip && combo.isFive && !clearPile) {
      const skipCount = combo.fiveCount || 1;
      const eligible = [];
      for (let s = 1; s < n; s++) {
        const idx = (pid + s) % n;
        const pl = r.seats[idx];
        if (pl && !pl.finished && !pl.bankrupt && !r.passed[idx]) eligible.push(idx);
      }
      events.push({ kind: 'speech', seatIdx: pid, text: skipCount > 1 ? `5-SKIP ×${skipCount}!` : '5-SKIP!' });
      const toSkip = eligible.slice(0, skipCount);
      toSkip.forEach(sid => events.push({ kind: 'speech', seatIdx: sid, text: 'SKIPPED!' }));
      if (skipCount >= eligible.length) {
        clearPile = true;
        clearReason = '5-Skip Clear';
        events.push({ kind: 'speech', seatIdx: pid, text: '5-SKIP CLEAR!', sfx: 'stop8' });
      } else {
        customNextTurn = eligible[skipCount];
      }
    }

    events.forEach(ev => this.broadcastEvent(ev));

    if (clearPile) {
      const nextTurnSeat = (!p.finished && !p.bankrupt) ? pid : this.nextActive(pid);
      r.pendingAction = { type: 'clear_pile', at: Date.now() + PILE_CLEAR_DELAY_MS, reason: clearReason, nextTurnSeat };
      return;
    }

    let nx = customNextTurn !== null ? customNextTurn : this.nextActive(pid);
    let g = 0;
    while (r.passed[nx] && g < n) {
      nx = this.nextActive(nx);
      g++;
    }
    r.turnIdx = nx;
    this.scheduleTurnAfterChange();
  }

  executePass(pid) {
    const r = this.room;
    const n = r.seats.length;
    r.passed[pid] = true;
    r.turnDeadline = null;
    this.broadcastEvent({ kind: 'pass', seatIdx: pid });

    const left = r.seats.filter(p => !p.finished && !p.bankrupt && !r.passed[p.seatIdx]);
    if (left.length === 0 || (left.length === 1 && left[0].seatIdx === r.lastPlayerId)) {
      const lp = r.seats[r.lastPlayerId];
      const nextTurnSeat = (lp && !lp.finished && !lp.bankrupt)
        ? lp.seatIdx
        : this.nextActive(r.lastPlayerId ?? pid);
      r.pendingAction = { type: 'clear_pile', at: Date.now() + PASS_CLEAR_DELAY_MS, reason: 'All Passed', nextTurnSeat };
      return;
    }

    let nx = this.nextActive(pid);
    let g = 0;
    while (r.passed[nx] && g < n) {
      nx = this.nextActive(nx);
      g++;
    }
    r.turnIdx = nx;
    this.scheduleTurnAfterChange();
  }

  runAiForSeat(seatIdx) {
    const r = this.room;
    if (r.phase !== 'play') return;
    const p = r.seats[seatIdx];
    if (!p || p.finished || p.bankrupt) return;
    const diff = r.settings.botDiff || 'medium';
    const hr = sanitizeHouseRules(r.settings?.houseRules);
    const mv = aiPickMove(p, diff, {
      round: r.round,
      isFirstMoveOfRound: r.isFirstMoveOfRound,
      tablePlay: r.tablePlay,
      isRev: r.isRev,
      is11Back: !!r.is11Back,
      suitLock: r.suitLock,
      houseRules: hr,
      players: r.seats,
      unseenJokers: this.unseenJokers(),
      playedCards: r.playedCards,
      prevRoles: r.prevRoles,
      aiStyle: p.aiStyle || 'balanced'
    });
    if (mv) this.executePlay(seatIdx, mv);
    else this.executePass(seatIdx);
  }

  finishRound() {
    const r = this.room;
    const n = r.seats.length;
    r.pendingAction = null;
    r.turnDeadline = null;
    r.is11Back = false;
    r.suitLock = null;
    const isFinal = r.round >= r.settings.totalRounds;

    r.seats.forEach((p, i) => {
      p.score += getRolePoints(p.roundRole, n);
      r.prevRoles[i] = p.roundRole;
    });

    const ranked = r.seats.map(p => ({
      id: p.seatIdx,
      seatIdx: p.seatIdx,
      isHuman: p.isHuman,
      isBot: p.isBot,
      name: p.name,
      avatar: p.avatar,
      role: p.roundRole,
      bankrupt: p.bankrupt,
      fouled: !!p.fouled,
      pts: getRolePoints(p.roundRole, n),
      total: p.score
    }));

    if (isFinal) {
      ranked.sort((a, b) => (b.total !== a.total ? b.total - a.total : getRoleRankOrder(a.role, n) - getRoleRankOrder(b.role, n)));
    } else {
      ranked.sort((a, b) => getRoleRankOrder(a.role, n) - getRoleRankOrder(b.role, n));
    }

    r.ranked = ranked;
    r.nextRoundVotes = [];
    r.phase = isFinal ? 'matchEnd' : 'roundEnd';
    this.broadcastEvent({ kind: isFinal ? 'match_end' : 'round_end', round: r.round });
  }

  async handleNextRound(seatIdx) {
    const r = this.room;
    if (r.phase !== 'roundEnd') return;
    if (!r.nextRoundVotes.includes(seatIdx)) r.nextRoundVotes.push(seatIdx);

    const connected = this.getConnectedSeatSet();
    const connectedHumans = r.seats.filter(s => s.isHuman && connected.has(s.seatIdx));
    const allVoted = connectedHumans.every(s => r.nextRoundVotes.includes(s.seatIdx));

    // Host can advance right away, or auto-advance once all connected humans click Next Round
    if (seatIdx === r.hostSeat || allVoted) {
      r.round++;
      this.startRound();
    }
    await this.saveRoom();
    this.broadcastState();
  }

  async handleBackToLobby(seatIdx) {
    const r = this.room;
    if (r.phase !== 'matchEnd') return;
    if (seatIdx !== r.hostSeat) return;

    const n = r.seats.length;
    const connected = this.getConnectedSeatSet();
    r.phase = 'lobby';
    r.round = 1;
    r.isRev = false;
    r.is11Back = false;
    r.suitLock = null;
    r.tablePlay = null;
    r.trickPlays = Array(n).fill(null);
    r.lastTrickRecord = null;
    r.lastPlayerId = null;
    r.passed = Array(n).fill(false);
    r.finishOrder = [];
    r.playedCards = [];
    r.exchange = null;
    r.ranked = null;
    r.pendingAction = null;
    r.turnDeadline = null;
    r.nextRoundVotes = [];

    // Keep connected humans, clear bots and disconnected seats
    r.seats = r.seats.map((s, idx) => {
      if (s.isHuman && connected.has(idx)) {
        return {
          ...emptySeat(idx),
          occupied: true,
          isHuman: true,
          isBot: false,
          sessionToken: s.sessionToken,
          name: s.name,
          avatar: s.avatar,
          badgeId: s.badgeId,
          level: s.level,
          prestige: s.prestige,
          isFounder: !!s.isFounder,
          ready: idx === r.hostSeat
        };
      }
      return emptySeat(idx);
    });
    this.reassignHostIfNeeded();
    if (r.seats[r.hostSeat]?.isHuman) r.seats[r.hostSeat].ready = true;

    await this.saveRoom();
    this.broadcastState();
  }

  async alarm() {
    await this.loadRoom();
    if (!this.room) return;
    const r = this.room;
    const now = Date.now();

    // 1. Idle cleanup if nobody is connected and TTL expired
    if (now >= r.expiresAt && this.ctx.getWebSockets().length === 0) {
      this.room = null;
      await this.ctx.storage.deleteAll();
      return;
    }

    let changed = false;

    // 2. Process pending timed game actions (clear pile, bot turn, finish round)
    if (r.pendingAction && now >= r.pendingAction.at) {
      const act = r.pendingAction;
      r.pendingAction = null;
      changed = true;

      if (act.type === 'clear_pile') {
        const n = r.seats.length;
        r.lastTrickRecord = {
          reason: act.reason,
          plays: r.trickPlays.map((pl, i) => pl ? { name: r.seats[i].name, label: pl.label } : null).filter(Boolean)
        };
        r.tablePlay = null;
        r.is11Back = false;
        r.suitLock = null;
        r.trickPlays = Array(n).fill(null);
        r.passed = Array(n).fill(false);
        r.turnIdx = act.nextTurnSeat;
        this.scheduleTurnAfterChange();
      } else if (act.type === 'finish_round') {
        this.finishRound();
      } else if (act.type === 'bot_turn') {
        if (r.phase === 'play' && r.turnIdx === act.seatIdx) {
          this.runAiForSeat(act.seatIdx);
        }
      }
    }

    // 3. Process optional turn timer or disconnected human takeover
    if (!r.pendingAction && typeof r.turnDeadline === 'number' && now >= r.turnDeadline) {
      r.turnDeadline = null;
      changed = true;

      if (r.phase === 'play') {
        const cur = r.seats[r.turnIdx];
        if (cur && !cur.finished && !cur.bankrupt) {
          this.broadcastEvent({ kind: 'toast', text: `${cur.name} timed out — auto-playing turn.` });
          this.runAiForSeat(cur.seatIdx);
        }
      } else if (r.phase === 'exchange' && r.exchange) {
        const ex = r.exchange;
        if (!ex.tyDone && ex.tySeat >= 0) {
          ex.tyGiven = this.popBotWorst(r.seats[ex.tySeat], 2);
          ex.tyDone = true;
        }
        if (!ex.riDone && ex.riSeat >= 0) {
          ex.riGiven = this.popBotWorst(r.seats[ex.riSeat], 1);
          ex.riDone = true;
        }
        this.completeExchange();
      }
    }

    if (changed) {
      await this.saveRoom();
      this.broadcastState();
    } else {
      await this.scheduleNextAlarm();
    }
  }
}
