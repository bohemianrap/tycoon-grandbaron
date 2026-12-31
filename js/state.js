import {
  SAVE_KEY, LIVE_KEY, SPEED_MS, CARD_BACKS, FELT_COLORS, BGM_TRACKS, VALID_PLAYER_COUNTS, DEFAULT_HOUSE_RULES,
  migrateBgmId, normalizePlayerCount, sanitizeHouseRules, getLevelInfo, getLadderTierInfo, getAchievementById, pickNPuns
} from './config.js';
import { defaultAvatar, sanitizeAvatar } from './avatar.js';
import { validatePlayerName } from './nameFilter.js';
import { sfx, music } from './audio.js';

export function emptyMatchBonuses() {
  return { snipes: 0, revolutions: 0, stops8: 0, bankrupts: 0, comebacks: 0 };
}

/* ==================== PERSISTENCE & LIVE STATE ==================== */
export function defaultSettings() {
  const p = pickNPuns(5);
  return {
    theme: 'emerald', felt: 'emerald', bgm: 'saloon', musicVol: 0.6, cardBack: 'bullion', cardFront: 'classic',
    specialArt: true, fourColor: false, speed: 'normal', totalRounds: 3, playerCount: 4, sfxMuted: false, musicOn: true,
    houseRules: { ...DEFAULT_HOUSE_RULES },
    names: ['YOU', p[0], p[1], p[2], p[3], p[4]],
    profile: {
      xp: 0, bestLevel: 1,
      supporterPack: false, founderXpBoost: true,
      devExpertUnlocked: false, devBacksUnlocked: false, devAvatarUnlocked: false,
      achievements: [], equippedBadge: null, tutorialsDone: [],
      avatar: defaultAvatar()
    },
    ladder: { tier: 1, wins: 0, losses: 0, highestUnlocked: 1, clearedTiers: [], tier11Unlocked: false, apexCrown: false },
    ledger: {
      matches: 0, wins: 0, secondPlace: 0, top2: 0, curStreak: 0, bestStreak: 0, perfectGames: 0,
      byDiff: { easy: { w: 0, m: 0 }, medium: { w: 0, m: 0 }, hard: { w: 0, m: 0 }, super: { w: 0, m: 0 }, expert: { w: 0, m: 0 } },
      tycoon: 0, rich: 0, poor: 0, beggar: 0,
      bankruptCaused: 0, bankruptSuffered: 0, snipes: 0, stops8: 0, revolutions: 0, comebacks: 0
    }
  };
}

export function loadSettings() {
  try {
    const def = defaultSettings();
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    const prof = { ...def.profile, ...(p.profile || {}) };
    prof.xp = Math.max(0, Math.floor(Number(prof.xp) || 0));
    const lvInfo = getLevelInfo(prof.xp);
    prof.bestLevel = Math.max(1, Math.floor(Number(prof.bestLevel) || 1), lvInfo.level);
    prof.supporterPack = !!prof.supporterPack;
    prof.founderXpBoost = prof.founderXpBoost !== false;
    prof.devExpertUnlocked = !!(prof.devExpertUnlocked || p.devUnlockExpert);
    prof.devBacksUnlocked = !!prof.devBacksUnlocked;
    prof.devAvatarUnlocked = !!prof.devAvatarUnlocked;
    prof.achievements = Array.isArray(prof.achievements)
      ? Array.from(new Set(prof.achievements.filter(id => typeof id === 'string' && !!getAchievementById(id))))
      : [];
    if (prof.supporterPack) {
      if (!prof.achievements.includes('founder_sovereign')) prof.achievements.push('founder_sovereign');
    } else {
      prof.achievements = prof.achievements.filter(id => id !== 'founder_sovereign');
    }
    prof.equippedBadge = (typeof prof.equippedBadge === 'string' && prof.achievements.includes(prof.equippedBadge))
      ? prof.equippedBadge
      : null;
    prof.tutorialsDone = Array.isArray(prof.tutorialsDone)
      ? Array.from(new Set(prof.tutorialsDone.filter(id => typeof id === 'string')))
      : [];
    const led = {
      ...def.ledger,
      ...(p.ledger || {}),
      byDiff: { ...def.ledger.byDiff, ...((p.ledger && p.ledger.byDiff) || {}) }
    };
    led.perfectGames = Math.max(0, Math.floor(Number(led.perfectGames) || 0));
    led.secondPlace = Math.max(0, Math.floor(Number(led.secondPlace) || 0));
    led.top2 = Math.max((led.wins || 0) + led.secondPlace, Math.floor(Number(led.top2) || 0));
    led.comebacks = Math.max(0, Math.floor(Number(led.comebacks) || 0));
    const vol = typeof p.musicVol === 'number' && !Number.isNaN(p.musicVol)
      ? Math.max(0, Math.min(1, p.musicVol))
      : 0.6;
    const lad = { ...def.ladder, ...(p.ladder || {}) };
    const tInfo = getLadderTierInfo(lad.tier || 1);
    const wn = tInfo.winsNeeded || 1;
    if ((lad.wins || 0) >= wn || (lad.losses || 0) >= wn) {
      lad.wins = 0;
      lad.losses = 0;
    }
    prof.avatar = sanitizeAvatar(prof.avatar, { profile: prof, ladder: lad, ledger: led }, lvInfo);
    const savedNames = Array.isArray(p.names) ? p.names : [];
    const cleanNames = Array.from({ length: 6 }, (_, idx) => {
      const candidate = savedNames[idx];
      if (typeof candidate === 'string' && candidate.trim()) {
        const check = validatePlayerName(candidate, idx === 0 ? 16 : 18);
        if (check.ok) return check.cleaned;
      }
      return def.names[idx];
    });
    const feltObj = FELT_COLORS.find(f => f.id === p.felt);
    const safeFelt = (feltObj && (!feltObj.founder || prof.supporterPack)) ? feltObj.id : def.felt;
    const rawBgm = migrateBgmId(p.bgm);
    const bgmObj = BGM_TRACKS.find(b => b.id === rawBgm);
    const safeBgm = (bgmObj && (!bgmObj.founder || prof.supporterPack)) ? bgmObj.id : def.bgm;
    const backObj = CARD_BACKS.find(b => b.id === p.cardBack);
    const safeCardBack = (backObj && (!backObj.founder || prof.supporterPack || prof.devBacksUnlocked)) ? backObj.id : (p.cardBack || def.cardBack);
    return {
      ...def, ...p,
      felt: safeFelt,
      bgm: safeBgm,
      cardBack: safeCardBack,
      fourColor: !!p.fourColor,
      playerCount: normalizePlayerCount(p.playerCount),
      houseRules: sanitizeHouseRules(p.houseRules),
      musicVol: vol,
      names: cleanNames,
      profile: prof,
      ladder: lad,
      ledger: led
    };
  } catch {
    return defaultSettings();
  }
}

export const settings = loadSettings();

export function persistSettings() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(settings)); } catch {}
}

sfx.muted = !!settings.sfxMuted;
music.enabled = settings.musicOn !== false;
music.setVolume(settings.musicVol);
music.setTrack(settings.bgm || 'saloon');

export function isFounderActive() {
  return !!settings.profile?.supporterPack;
}

export function isFounderXpBoostActive() {
  return isFounderActive() && settings.profile?.founderXpBoost !== false;
}

export function isFeltUnlocked(feltOrId) {
  const felt = typeof feltOrId === 'string'
    ? FELT_COLORS.find(f => f.id === feltOrId)
    : feltOrId;
  if (!felt || !felt.founder) return true;
  return isFounderActive();
}

export function isBgmUnlocked(bgmOrId) {
  const bgm = typeof bgmOrId === 'string'
    ? BGM_TRACKS.find(b => b.id === bgmOrId)
    : bgmOrId;
  if (!bgm || !bgm.founder) return true;
  return isFounderActive();
}

export function isExpertUnlocked() {
  return getLevelInfo(settings.profile?.xp || 0).level >= 10 || !!settings.profile?.devExpertUnlocked;
}

export function isCardBackUnlocked(backOrId) {
  const back = typeof backOrId === 'string'
    ? CARD_BACKS.find(b => b.id === backOrId)
    : backOrId;
  if (!back) return true;
  if (back.founder) return isFounderActive() || !!settings.profile?.devBacksUnlocked;
  if (!back.unlockTier) return true;
  if (settings.profile?.devBacksUnlocked) return true;
  const lad = settings.ladder || {};
  const cleared = Array.isArray(lad.clearedTiers) ? lad.clearedTiers : [];
  if (cleared.includes(back.unlockTier)) return true;
  if (back.unlockTier === 11 && lad.apexCrown) return true;
  return false;
}

export function getEquippedBadge() {
  const id = settings.profile?.equippedBadge;
  if (!id) return null;
  const unlocked = Array.isArray(settings.profile?.achievements) ? settings.profile.achievements : [];
  if (!unlocked.includes(id)) return null;
  return getAchievementById(id);
}

export function getPlayerAvatar() {
  if (!settings.profile) settings.profile = defaultSettings().profile;
  const lvInfo = getLevelInfo(settings.profile?.xp || 0);
  const clean = sanitizeAvatar(settings.profile.avatar, settings, lvInfo);
  if (!settings.profile.avatar || typeof settings.profile.avatar !== 'object') {
    settings.profile.avatar = clean;
  } else {
    Object.assign(settings.profile.avatar, clean);
  }
  return settings.profile.avatar;
}

export const state = {
  difficulty: 'medium', totalRounds: 3, ladderTier: null, fastFwd: false,
  tutorialMode: false, tutorialLabel: '',
  houseRules: { ...DEFAULT_HOUSE_RULES },
  round: 1, humanTycoonRounds: 0, matchBonuses: emptyMatchBonuses(),
  isFirstMoveOfRound: true, isRev: false, is11Back: false, suitLock: null, sortAsc: true,
  players: [], prevRoles: ['commoner', 'commoner', 'commoner', 'commoner'],
  turnIdx: 0, tablePlay: null, trickPlays: [null, null, null, null], lastTrickRecord: null,
  lastAnimatedId: null, lastPlayerId: null, passed: [false, false, false, false],
  finishOrder: [], playedCards: [], selectedUids: new Set(), hintUids: new Set(),
  roundBadges: [], phase: 'title', timers: [],
  reactionExprs: {},
  online: {
    active: false, roomCode: null, mySeat: 0, hostSeat: 0,
    status: 'idle', turnDeadline: null, serverOffsetMs: 0, lastSnapshot: null,
    xpAwarded: false, lastXpSummary: null, tycoonRounds: 0, countedRound: 0
  }
};

export function schedule(fn, ms) {
  const mult = state.fastFwd ? 0.16 : (SPEED_MS[settings.speed] || 1.0);
  const id = setTimeout(() => {
    state.timers = state.timers.filter(t => t !== id);
    fn();
  }, Math.max(40, Math.round(ms * mult)));
  state.timers.push(id);
  return id;
}

export function clearTimers() {
  state.timers.forEach(clearTimeout);
  state.timers = [];
}

export function unseenJokers() {
  return Math.max(0, 2 - state.playedCards.filter(c => c.isJoker).length);
}

export function nextActive(from) {
  const n = state.players.length || 4;
  for (let s = 1; s <= n; s++) {
    const i = (from + s) % n;
    if (state.players[i] && !state.players[i].finished && !state.players[i].bankrupt) return i;
  }
  return -1;
}

export function saveLiveState() {
  if (state.tutorialMode) return;
  if (state.online && state.online.active) return;
  if (!state.players || !VALID_PLAYER_COUNTS.includes(state.players.length)) return;
  const isSaveable =
    state.phase === 'play' ||
    state.phase === 'exchange' ||
    (state.phase === 'roundEnd' && state.round < state.totalRounds);
  if (!isSaveable) {
    if (state.phase === 'roundEnd' && state.round >= state.totalRounds) clearLiveState();
    return;
  }
  try {
    localStorage.setItem(LIVE_KEY, JSON.stringify({
      difficulty: state.difficulty, totalRounds: state.totalRounds, ladderTier: state.ladderTier,
      houseRules: sanitizeHouseRules(state.houseRules),
      round: state.round, humanTycoonRounds: state.humanTycoonRounds || 0,
      matchBonuses: state.matchBonuses || emptyMatchBonuses(),
      isFirstMoveOfRound: state.isFirstMoveOfRound, isRev: state.isRev,
      is11Back: !!state.is11Back, suitLock: Array.isArray(state.suitLock) ? state.suitLock : null,
      sortAsc: state.sortAsc,
      players: state.players, prevRoles: state.prevRoles, turnIdx: state.turnIdx, tablePlay: state.tablePlay,
      trickPlays: state.trickPlays, lastTrickRecord: state.lastTrickRecord, lastPlayerId: state.lastPlayerId,
      passed: state.passed, finishOrder: state.finishOrder, playedCards: state.playedCards,
      roundBadges: state.roundBadges, phase: state.phase
    }));
  } catch {}
}

export function clearLiveState() {
  try { localStorage.removeItem(LIVE_KEY); } catch {}
}

export function hasLiveState() {
  try { return !!localStorage.getItem(LIVE_KEY); } catch { return false; }
}

export function readLiveState() {
  try {
    const raw = localStorage.getItem(LIVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
