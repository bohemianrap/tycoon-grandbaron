import {
  VALID_PLAYER_COUNTS, SEAT_COLORS, ROLE_META, HOUSE_RULES, DEFAULT_HOUSE_RULES,
  XP_DIFF_MULT, XP_ROUND_MULT, XP_PLAY_BONUS, TABLE_REACTIONS,
  SECRET_TIER_11, getBaseXpForPlace, getTableReactionById,
  getLevelInfo, getLadderTierInfo, getTierCardBack, makePixelAvatar,
  normalizePlayerCount, getSeatRules, getRolePoints, getRoleRankOrder,
  sanitizeHouseRules, getHouseRuleConflicts, toggleHouseRule, getActiveHouseRules, formatHouseRulesSummary,
  pickNPuns, evaluateAchievements, getAchievementById
} from './config.js';
import {
  createDeck, shuffle, cardStr, is3D, analyzeCombo, canBeat,
  computeNextSuitLock, formatSuitLock, isFoulFinish
} from './rules.js';
import { aiPickMove, popSmartWorst } from './ai.js';
import { sfx, music } from './audio.js';
import { renderPlayerAvatar } from './avatar.js';
import { validatePlayerName } from './nameFilter.js';
import {
  defaultSettings, settings, persistSettings,
  isFounderActive, isFounderXpBoostActive, isFeltUnlocked, isBgmUnlocked,
  isExpertUnlocked, isCardBackUnlocked, getPlayerAvatar,
  emptyMatchBonuses, state, schedule, clearTimers, unseenJokers, nextActive,
  saveLiveState, clearLiveState, readLiveState
} from './state.js';
import {
  $, on, escapeHtml, showToast, showRevolutionBanner, setRevolution, showSpeech, showReactionBubble,
  startMoneyFountain, stopMoneyFountain, openModal, closeModal, closeAllModals,
  navInit, navReplace, navPopIf, navConsumeSuppressedPop, navSyncDepthFromState, getOpenDismissibleModals,
  checkLiveState, setTitleView, setOptionsTab, renderHomeSummaries, renderOptionsPreview, renderPlayerAvatarSlots,
  initCharacterStudioDraft, setCharacterStudioNameDraft, syncStudioDraftUnlocks, saveCharacterStudioDraft,
  revertCharacterStudioDraft, randomizeCharacterStudioDraft, renderCharacterStudioUI, setCharacterStudioCat,
  renderCard, renderTable, layoutPlayerHand, renderPlayerHand,
  updateButtons, renderXPUI, syncDifficultyUI, renderThemeUI, renderFeltUI,
  renderBGMUI, syncVolumeUI, renderFrontUI, renderBackUI, showCardBackUnlockPopup, renderLadderModal, renderLedger,
  syncSpeedUI, syncRoundsUI, syncSeatsUI, syncHouseRulesUI, openHouseRuleInfo, openActiveHouseRulesInfo,
  syncSpecialArtUI, syncFourColorUI, syncSfxUI, syncMusicUI, syncNamesUI, syncFounderUI
} from './ui.js';
import {
  setMultiplayerHandlers, getOnlineServerUrl, getCustomServerUrl, setCustomServerUrl,
  cleanRoomCode, isValidRoomCode, createPrivateRoom, joinPrivateRoom,
  syncOnlineProfile, sendLobbySettings, sendToggleReady, sendStartOnlineMatch,
  sendPlayCards, sendPassTurn, sendExchangeCards, sendNextRound, sendBackToLobby,
  sendTableReaction, leavePrivateRoom, buildInviteLink
} from './multiplayer.js';
import {
  initRulesAcademy, openRulesAcademy,
  handleTutorialPlay, handleTutorialPass, handleTutorialHint, exitTutorial
} from './tutorial.js';

let resetConfirmArmed = false;
let onlineTimerTick = null;

function stopOnlineTimerTick() {
  if (onlineTimerTick) {
    clearInterval(onlineTimerTick);
    onlineTimerTick = null;
  }
  const ht = $('hud-timer');
  if (ht) {
    ht.style.display = 'none';
    ht.classList.remove('urgent');
  }
}

function resetOnlineState() {
  stopOnlineTimerTick();
  state.online = {
    active: false, roomCode: null, mySeat: 0, hostSeat: 0,
    status: 'idle', turnDeadline: null, serverOffsetMs: 0, lastSnapshot: null,
    xpAwarded: false, lastXpSummary: null, tycoonRounds: 0, countedRound: 0
  };
}

/* ==================== MATCH LIFECYCLE ==================== */
function goToTitle(opts = {}) {
  if (state.online && state.online.active && !opts.keepOnline) {
    leavePrivateRoom();
    resetOnlineState();
  } else {
    stopOnlineTimerTick();
  }
  state.tutorialMode = false;
  state.tutorialLabel = '';
  const thud = $('tutorial-hud');
  if (thud) { thud.style.display = 'none'; thud.innerHTML = ''; }
  stopMoneyFountain();
  clearTimers();
  closeReactionTray();
  closeAllModals();
  setRevolution(false);
  state.phase = 'title';
  document.body.className = 'mode-title';
  setTitleView('home', { skipNav: true });
  if (!opts.fromPop && !opts.skipNavPop) {
    navPopIf(st => st.tycoonNav === 'game' || st.tycoonNav === 'view' || st.tycoonNav === 'modal');
  }
  renderXPUI();
  syncDifficultyUI();
  renderBackUI();
  checkLiveState();
}

function startMatch() {
  if (state.online && state.online.active) {
    leavePrivateRoom();
    resetOnlineState();
  }
  sfx.unlock();
  const numSeats = normalizePlayerCount(settings.playerCount);
  settings.playerCount = numSeats;
  for (let i = 0; i < numSeats; i++) {
    const inp = $(`name-${i}`);
    if (inp) {
      const check = validatePlayerName(inp.value, i === 0 ? 16 : 18);
      if (!check.ok) {
        showToast(`⚠ ${check.reason}`, 2400);
        inp.focus();
        return;
      }
      settings.names[i] = check.cleaned;
      inp.value = check.cleaned;
    }
  }
  if (music.enabled && !music.running) music.start();
  stopMoneyFountain();
  clearTimers();
  state.ladderTier = null;
  state.fastFwd = false;
  state.houseRules = sanitizeHouseRules(settings.houseRules);
  state.is11Back = false;
  state.suitLock = null;
  persistSettings();
  state.round = 1;
  state.humanTycoonRounds = 0;
  state.matchBonuses = emptyMatchBonuses();
  state.totalRounds = [1, 3, 5].includes(Number(settings.totalRounds)) ? Number(settings.totalRounds) : 3;
  state.prevRoles = Array(numSeats).fill('commoner');
  state.players = Array.from({ length: numSeats }, (_, id) => ({
    id, name: settings.names[id] || (id === 0 ? 'YOU' : `Bot ${id}`), color: SEAT_COLORS[id], isHuman: id === 0,
    px: null, aiDiff: null, aiStyle: 'balanced',
    hand: [], score: 0, finished: false, bankrupt: false, fouled: false, roundRole: 'commoner'
  }));
  document.body.className = 'mode-game';
  closeAllModals();
  navReplace('game');
  startRound();
}

function startLadderMatch(tierNum) {
  if (state.online && state.online.active) {
    leavePrivateRoom();
    resetOnlineState();
  }
  sfx.unlock();
  if (music.enabled && !music.running) music.start();
  stopMoneyFountain();
  clearTimers();
  state.fastFwd = false;
  state.houseRules = { ...DEFAULT_HOUSE_RULES };
  state.is11Back = false;
  state.suitLock = null;
  const info = getLadderTierInfo(tierNum);
  const winsNeeded = info.winsNeeded || 1;
  if (settings.ladder.tier !== info.tier || settings.ladder.wins >= winsNeeded || settings.ladder.losses >= winsNeeded) {
    settings.ladder.wins = 0;
    settings.ladder.losses = 0;
  }
  state.ladderTier = info.tier;
  state.difficulty = info.diff;
  state.totalRounds = 3;
  settings.ladder.tier = info.tier;
  const rawP0 = ($('name-0')?.value?.trim()) || settings.names[0] || 'YOU';
  const p0Check = validatePlayerName(rawP0, 16);
  const p0 = p0Check.ok ? p0Check.cleaned : (validatePlayerName(settings.names[0], 16).ok ? settings.names[0] : 'YOU');
  settings.names[0] = p0;
  persistSettings();
  state.round = 1;
  state.humanTycoonRounds = 0;
  state.matchBonuses = emptyMatchBonuses();
  state.prevRoles = ['commoner', 'commoner', 'commoner', 'commoner'];
  state.players = [0, 1, 2, 3].map(id => ({
    id, name: id === 0 ? p0 : info.bots[id - 1], color: SEAT_COLORS[id], isHuman: id === 0,
    px: id === 0 ? null : info.px[id - 1],
    aiDiff: id === 0 ? null : (info.botDiffs ? info.botDiffs[id - 1] : info.diff),
    aiStyle: id === 0 ? 'balanced' : (info.styles ? info.styles[id - 1] : 'balanced'),
    hand: [], score: 0, finished: false, bankrupt: false, fouled: false, roundRole: 'commoner'
  }));
  document.body.className = 'mode-game';
  closeAllModals();
  navReplace('game');
  startRound();
}

function resumeLiveState() {
  try {
    const saved = readLiveState();
    if (!saved) return;
    if (!Array.isArray(saved.players) || !VALID_PLAYER_COUNTS.includes(saved.players.length) ||
        typeof saved.round !== 'number' || typeof saved.totalRounds !== 'number' ||
        (saved.phase === 'roundEnd' && saved.round >= saved.totalRounds)) {
      clearLiveState();
      checkLiveState();
      showToast('Previous match already finished');
      goToTitle();
      return;
    }
    stopMoneyFountain();
    clearTimers();
    closeAllModals();
    Object.assign(state, saved);
    state.houseRules = state.ladderTier ? { ...DEFAULT_HOUSE_RULES } : sanitizeHouseRules(saved.houseRules);
    state.is11Back = !!saved.is11Back;
    state.suitLock = Array.isArray(saved.suitLock) ? saved.suitLock : null;
    state.humanTycoonRounds = Number(saved.humanTycoonRounds) || 0;
    state.matchBonuses = { ...emptyMatchBonuses(), ...(saved.matchBonuses || {}) };
    state.selectedUids = new Set();
    state.hintUids = new Set();
    state.timers = [];
    state.fastFwd = false;
    setRevolution(!!state.isRev);
    document.body.className = `mode-game${state.isRev ? ' revolution' : ''}`;
    navReplace('game');
    if (state.phase === 'roundEnd' && state.round < state.totalRounds) {
      state.round++;
      startRound();
      return;
    }
    if (state.phase === 'exchange') {
      startRound();
      return;
    }
    if (state.phase === 'play') {
      renderTable();
      if (state.players[state.turnIdx] && !state.players[state.turnIdx].isHuman) schedule(runAI, 700);
      return;
    }
    clearLiveState();
    checkLiveState();
    goToTitle();
  } catch {
    clearLiveState();
    checkLiveState();
    showToast('Previous match already finished');
    goToTitle();
  }
}

function buildRoundDealOrder(n, prevRoles) {
  const rules = getSeatRules(n);
  const used = new Set();
  const order = [];
  for (const role of rules.finishRoles) {
    const idx = prevRoles.findIndex((r, i) => r === role && !used.has(i));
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

function startRound() {
  clearTimers();
  stopMoneyFountain();
  setRevolution(false);
  state.is11Back = false;
  state.suitLock = null;
  const n = state.players.length || 4;
  state.fastFwd = false;
  state.isFirstMoveOfRound = true;
  state.tablePlay = null;
  state.trickPlays = Array(n).fill(null);
  state.lastTrickRecord = null;
  state.lastAnimatedId = null;
  state.lastPlayerId = null;
  state.passed = Array(n).fill(false);
  state.finishOrder = [];
  state.playedCards = [];
  state.selectedUids.clear();
  state.hintUids.clear();
  state.roundBadges = [];
  state.players.forEach(p => { p.hand = []; p.finished = false; p.bankrupt = false; p.fouled = false; p.roundRole = 'commoner'; });
  const deck = shuffle(createDeck());
  const order = state.round > 1
    ? buildRoundDealOrder(n, state.prevRoles)
    : Array.from({ length: n }, (_, i) => i);
  deck.forEach((c, i) => state.players[order[i % n]].hand.push(c));
  sfx.card();
  if (state.round === 1) {
    const s = state.players.findIndex(p => p.hand.some(is3D));
    state.turnIdx = s >= 0 ? s : 0;
    state.phase = 'play';
    showToast(`${state.players[state.turnIdx].name} holds 3♦ — Lead!`);
    renderTable();
    saveLiveState();
    if (!state.players[state.turnIdx].isHuman) schedule(runAI, 820);
  } else {
    openExchange();
  }
}

function openExchange() {
  state.phase = 'exchange';
  saveLiveState();
  const n = state.players.length || 4;
  const rules = getSeatRules(n);
  const ty = state.players.findIndex((_, i) => state.prevRoles[i] === 'tycoon');
  const ri = state.players.findIndex((_, i) => state.prevRoles[i] === 'rich');
  const po = state.players.findIndex((_, i) => state.prevRoles[i] === 'poor');
  const be = state.players.findIndex((_, i) => state.prevRoles[i] === 'beggar');
  const hasRP = rules.hasRichPoor && ri >= 0 && po >= 0;
  const popBest = (p, cnt) => { p.hand.sort((a, b) => cardStr(b, false) - cardStr(a, false)); return p.hand.splice(0, cnt); };
  const popWorst = (p, cnt) => {
    const botDiff = p.aiDiff || state.difficulty;
    const botStyle = p.aiStyle || 'balanced';
    if (botDiff === 'expert' || botDiff === 'super' || botStyle !== 'balanced') return popSmartWorst(p, cnt, botStyle);
    p.hand.sort((a, b) => cardStr(a, false) - cardStr(b, false));
    return p.hand.splice(0, cnt);
  };
  const beToTy = popBest(state.players[be], 2);
  const poToRi = hasRP ? popBest(state.players[po], 1) : [];
  state.players[ty].hand.push(...beToTy);
  if (hasRP) state.players[ri].hand.push(...poToRi);

  const desc = $('exchange-desc'), cardsEl = $('exchange-cards'), okBtn = $('btn-exchange-ok');
  const myRole = state.prevRoles[0];
  const done = (tyG, riG) => {
    if (tyG) state.players[be].hand.push(...tyG);
    if (hasRP && riG) state.players[po].hand.push(...riG);
    closeModal('modal-exchange');
    state.turnIdx = be;
    state.phase = 'play';
    showToast(`${state.players[be].name} (Beggar) leads Round ${state.round}!`);
    renderTable();
    saveLiveState();
    if (!state.players[be].isHuman) schedule(runAI, 820);
  };

  if (myRole === 'tycoon' || (hasRP && myRole === 'rich')) {
    const need = myRole === 'tycoon' ? 2 : 1;
    const rec = myRole === 'tycoon' ? beToTy : poToRi;
    if (desc) desc.innerHTML = `Received: <strong>${rec.map(c => c.isJoker ? 'JOKER' : c.rank).join(', ')}</strong>. Pick <strong>${need}</strong> card${need > 1 ? 's' : ''} to send back:`;
    const picked = new Set();
    if (okBtn) { okBtn.textContent = 'CONFIRM'; okBtn.disabled = true; }
    if (cardsEl) {
      cardsEl.innerHTML = state.players[0].hand.slice().sort((a, b) => cardStr(a, false) - cardStr(b, false)).map(c => renderCard(c)).join('');
      cardsEl.querySelectorAll('.p-card').forEach(el => el.addEventListener('click', () => {
        const uid = Number(el.dataset.uid);
        if (picked.has(uid)) { picked.delete(uid); el.classList.remove('selected'); }
        else if (picked.size < need) { picked.add(uid); el.classList.add('selected'); }
        if (okBtn) okBtn.disabled = picked.size !== need;
      }));
    }
    if (okBtn) okBtn.onclick = () => {
      const chosen = state.players[0].hand.filter(c => picked.has(c.uid));
      state.players[0].hand = state.players[0].hand.filter(c => !picked.has(c.uid));
      if (myRole === 'tycoon') done(chosen, hasRP ? popWorst(state.players[ri], 1) : null);
      else done(popWorst(state.players[ty], 2), chosen);
    };
  } else if (myRole === 'beggar' || (hasRP && myRole === 'poor')) {
    const tyG = popWorst(state.players[ty], 2);
    const riG = hasRP ? popWorst(state.players[ri], 1) : null;
    const lost = myRole === 'beggar' ? beToTy : poToRi;
    const got = myRole === 'beggar' ? tyG : riG;
    if (desc) desc.innerHTML = `As <strong>${myRole.toUpperCase()}</strong>, you gave <strong>${lost.map(c => c.isJoker ? 'JOKER' : c.rank).join(', ')}</strong> and received <strong>${got.map(c => c.isJoker ? 'JOKER' : c.rank).join(', ')}</strong>.`;
    if (cardsEl) cardsEl.innerHTML = got.map(c => renderCard(c)).join('');
    if (okBtn) { okBtn.textContent = 'CONFIRM'; okBtn.disabled = false; okBtn.onclick = () => done(tyG, riG); }
  } else {
    const tyG = popWorst(state.players[ty], 2);
    const riG = hasRP ? popWorst(state.players[ri], 1) : null;
    const roleLbl = (ROLE_META[myRole]?.label || 'COMMONER').toUpperCase();
    const swapNote = hasRP
      ? 'Tycoon ↔ Beggar (2 cards) and Rich ↔ Poor (1 card) completed their swaps.'
      : 'Tycoon ↔ Beggar (2 cards) completed their swap.';
    if (desc) desc.innerHTML = `As <strong>${roleLbl}</strong>, you sit out this round's Card Exchange. <span style="color:var(--muted);">${swapNote}</span>`;
    if (cardsEl) cardsEl.innerHTML = '';
    if (okBtn) { okBtn.textContent = 'CONTINUE ▶'; okBtn.disabled = false; okBtn.onclick = () => done(tyG, riG); }
  }
  openModal('modal-exchange');
}

function recordClearedTrick(reason) {
  state.lastTrickRecord = {
    reason,
    plays: state.trickPlays.map((pl, i) => pl ? { name: state.players[i].name, label: pl.label } : null).filter(Boolean)
  };
}

function executePlay(pid, combo) {
  const n = state.players.length || 4;
  const rules = getSeatRules(n);
  const hr = state.houseRules || DEFAULT_HOUSE_RULES;
  const p = state.players[pid];
  const prevTp = state.tablePlay;
  const effectiveRevBefore = !!(state.isRev !== !!state.is11Back);

  sfx.card();
  state.isFirstMoveOfRound = false;
  state.selectedUids.clear();
  state.hintUids.clear();
  const uids = new Set(combo.cards.map(c => c.uid));
  p.hand = p.hand.filter(c => !uids.has(c.uid));
  state.playedCards.push(...combo.cards);
  const wasSingleJ = prevTp && prevTp.isPureJoker && prevTp.count === 1;
  state.tablePlay = combo;
  state.trickPlays[pid] = combo;
  state.lastAnimatedId = pid;
  state.lastPlayerId = pid;

  let clearPile = false, clearReason = '';
  if (!state.matchBonuses) state.matchBonuses = emptyMatchBonuses();

  // Suit Lock activation (before checking pile clear)
  if (hr.suitLock && !state.suitLock && prevTp) {
    const locked = computeNextSuitLock(combo, prevTp, state.suitLock);
    if (locked) {
      state.suitLock = locked;
      showSpeech(pid, `🔒 ${formatSuitLock(locked)} LOCK!`);
      showToast(`Suit Lock active: ${formatSuitLock(locked)} only!`);
    }
  }

  if (combo.isPureJoker && combo.count === 2) { clearPile = true; clearReason = 'Double Joker'; sfx.stop8(); showSpeech(pid, 'DOUBLE JOKER!'); }
  if (combo.isSingle3S && wasSingleJ) { clearPile = true; clearReason = '3♠ Reversal'; sfx.snipe(); showSpeech(pid, '3♠ SNIPE!'); if (p.isHuman) { settings.ledger.snipes++; state.matchBonuses.snipes++; } }
  if (combo.isQuad) { const onRev = !state.isRev; setRevolution(onRev); sfx.rev(); showRevolutionBanner(onRev); if (p.isHuman) { settings.ledger.revolutions++; state.matchBonuses.revolutions++; } }
  if (combo.isEight) { clearPile = true; clearReason = combo.isQuad ? 'Quad 8-Stop + Rev' : '8-Stop'; sfx.stop8(); showSpeech(pid, '8-STOP!'); if (p.isHuman) { settings.ledger.stops8++; state.matchBonuses.stops8++; } }

  // 11-Back: temporary polarity reversal until the trick pile clears (skipped on Quad J to avoid self-canceling Revolution)
  if (hr.elevenBack && combo.isJack && !combo.isQuad && !clearPile) {
    state.is11Back = !state.is11Back;
    sfx.rev();
    showSpeech(pid, '🔄 11-BACK!');
    showToast('11-Back! Card strength reversed for this trick.');
  }

  if (p.hand.length === 0) {
    const cleanDoneCount = state.players.filter(pl => pl.finished && !pl.bankrupt && !pl.fouled).length;
    const bottomDoneCount = state.players.filter(pl => pl.bankrupt || pl.fouled).length;
    p.finished = true;
    state.finishOrder.push(pid);

    if (isFoulFinish(combo, effectiveRevBefore, hr)) {
      p.fouled = true;
      p.roundRole = rules.finishRoles[Math.max(0, n - 1 - bottomDoneCount)];
      sfx.bankrupt();
      showSpeech(pid, 'FOUL FINISH!');
      showToast(`${p.name} FOULED OUT — drops to ${ROLE_META[p.roundRole]?.label || p.roundRole}!`, 2400);
    } else {
      showSpeech(pid, 'OUT!');
      p.roundRole = rules.finishRoles[Math.min(cleanDoneCount, n - 1)];
      if (cleanDoneCount === 0 && state.round > 1) {
        const defTy = state.players.findIndex((_, i) => state.prevRoles[i] === 'tycoon');
        if (defTy >= 0 && defTy !== pid && !state.players[defTy].finished && !state.players[defTy].bankrupt) {
          const dt = state.players[defTy];
          dt.bankrupt = true;
          dt.roundRole = rules.finishRoles[Math.max(0, n - 1 - bottomDoneCount)];
          state.playedCards.push(...dt.hand);
          dt.hand = [];
          sfx.bankrupt();
          showSpeech(defTy, 'BANKRUPT!');
          showToast(`${dt.name} is BANKRUPT!`);
          if (p.isHuman) { settings.ledger.bankruptCaused++; state.matchBonuses.bankrupts++; }
          if (dt.isHuman) settings.ledger.bankruptSuffered++;
        }
      }
    }
  }

  const active = state.players.filter(pl => !pl.finished && !pl.bankrupt);
  if (active.length <= 1) {
    if (active.length === 1) {
      const cleanDoneCount = state.players.filter(pl => pl.finished && !pl.bankrupt && !pl.fouled).length;
      active[0].roundRole = rules.finishRoles[Math.min(cleanDoneCount, n - 1)];
      active[0].finished = true;
      state.finishOrder.push(active[0].id);
    }
    renderTable();
    schedule(finishRound, 680);
    return;
  }

  // 5-Skip: skip 1 active non-passed opponent per 5 played (if all skipped, clear pile!)
  let customNextTurn = null;
  if (hr.fiveSkip && combo.isFive && !clearPile) {
    const skipCount = combo.fiveCount || 1;
    const eligible = [];
    for (let s = 1; s < n; s++) {
      const idx = (pid + s) % n;
      const pl = state.players[idx];
      if (pl && !pl.finished && !pl.bankrupt && !state.passed[idx]) eligible.push(idx);
    }
    showSpeech(pid, skipCount > 1 ? `5-SKIP ×${skipCount}!` : '5-SKIP!');
    const toSkip = eligible.slice(0, skipCount);
    toSkip.forEach(sid => showSpeech(sid, 'SKIPPED!'));
    if (skipCount >= eligible.length) {
      clearPile = true;
      clearReason = '5-Skip Clear';
      sfx.stop8();
    } else {
      customNextTurn = eligible[skipCount];
    }
  }

  if (clearPile) {
    renderTable();
    schedule(() => {
      recordClearedTrick(clearReason);
      state.tablePlay = null;
      state.is11Back = false;
      state.suitLock = null;
      state.trickPlays = Array(n).fill(null);
      state.passed = Array(n).fill(false);
      state.turnIdx = (!p.finished && !p.bankrupt) ? pid : nextActive(pid);
      renderTable();
      saveLiveState();
      if (!state.players[state.turnIdx].isHuman) schedule(runAI, 620);
    }, 600);
    return;
  }
  let nx = customNextTurn !== null ? customNextTurn : nextActive(pid);
  let g = 0;
  while (state.passed[nx] && g < n) { nx = nextActive(nx); g++; }
  state.turnIdx = nx;
  renderTable();
  saveLiveState();
  if (!state.players[state.turnIdx].isHuman) schedule(runAI, 680);
}

function executePass(pid) {
  const n = state.players.length || 4;
  state.passed[pid] = true;
  sfx.pass();
  showSpeech(pid, 'PASS');
  state.selectedUids.clear();
  state.hintUids.clear();
  const left = state.players.filter(p => !p.finished && !p.bankrupt && !state.passed[p.id]);
  if (left.length === 0 || (left.length === 1 && left[0].id === state.lastPlayerId)) {
    renderTable();
    schedule(() => {
      recordClearedTrick('All Passed');
      state.tablePlay = null;
      state.is11Back = false;
      state.suitLock = null;
      state.trickPlays = Array(n).fill(null);
      state.passed = Array(n).fill(false);
      const lp = state.players[state.lastPlayerId];
      state.turnIdx = (lp && !lp.finished && !lp.bankrupt) ? lp.id : nextActive(state.lastPlayerId ?? pid);
      renderTable();
      saveLiveState();
      if (!state.players[state.turnIdx].isHuman) schedule(runAI, 580);
    }, 450);
    return;
  }
  let nx = nextActive(pid), g = 0;
  while (state.passed[nx] && g < n) { nx = nextActive(nx); g++; }
  state.turnIdx = nx;
  renderTable();
  saveLiveState();
  if (!state.players[state.turnIdx].isHuman) schedule(runAI, 580);
}

function runAI() {
  if (state.phase !== 'play') return;
  const p = state.players[state.turnIdx];
  if (!p || p.isHuman || p.finished || p.bankrupt) return;
  const botDiff = p.aiDiff || state.difficulty;
  const botStyle = p.aiStyle || 'balanced';
  const mv = aiPickMove(p, botDiff, {
    round: state.round, isFirstMoveOfRound: state.isFirstMoveOfRound,
    tablePlay: state.tablePlay, isRev: state.isRev, is11Back: !!state.is11Back,
    suitLock: state.suitLock, houseRules: state.houseRules || DEFAULT_HOUSE_RULES,
    players: state.players, unseenJokers: unseenJokers(), playedCards: state.playedCards,
    prevRoles: state.prevRoles, aiStyle: botStyle
  });
  if (mv) executePlay(p.id, mv);
  else executePass(p.id);
}

function buildSkillBonusItems(mb) {
  const src = mb || emptyMatchBonuses();
  const bonusItems = [];
  if (src.snipes > 0) bonusItems.push({ icon: '♠', label: src.snipes > 1 ? `3♠ Snipe ×${src.snipes}` : '3♠ Snipe', xp: src.snipes * XP_PLAY_BONUS.snipe });
  if (src.revolutions > 0) bonusItems.push({ icon: '⟲', label: src.revolutions > 1 ? `Revolution ×${src.revolutions}` : 'Revolution', xp: src.revolutions * XP_PLAY_BONUS.revolution });
  if (src.stops8 > 0) {
    const cnt = Math.min(src.stops8, XP_PLAY_BONUS.stop8MaxCount);
    bonusItems.push({ icon: '✋', label: cnt > 1 ? `8-Stop ×${cnt}` : '8-Stop', xp: cnt * XP_PLAY_BONUS.stop8 });
  }
  if (src.bankrupts > 0) bonusItems.push({ icon: '💥', label: src.bankrupts > 1 ? `Bankruptcy ×${src.bankrupts}` : 'Bankruptcy', xp: src.bankrupts * XP_PLAY_BONUS.bankrupt });
  if (src.comebacks > 0) bonusItems.push({ icon: '🦅', label: src.comebacks > 1 ? `Beggar→Tycoon ×${src.comebacks}` : 'Beggar→Tycoon', xp: src.comebacks * XP_PLAY_BONUS.comeback });
  return bonusItems;
}

function renderStandingsXpBox(sXp, xpSummary, { ladderOutcome = null } = {}) {
  if (!sXp) return;
  if (!xpSummary) {
    sXp.style.display = 'none';
    sXp.innerHTML = '';
    return;
  }
  const places = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
  const lvUp = xpSummary.after.level > xpSummary.before.level;
  const prestigeUp = xpSummary.after.prestige > xpSummary.before.prestige;
  const unlockedExpertNow = xpSummary.before.level < 10 && xpSummary.after.level >= 10 && !settings.profile?.devExpertUnlocked;
  const totalRounds = xpSummary.totalRounds || state.totalRounds || 3;
  const playerCount = xpSummary.playerCount || state.players.length || 4;
  const diffLabel = xpSummary.diffLabel || `${state.difficulty.toUpperCase()} (${xpSummary.dMult}x)`;
  const diamondSvg = `<svg class="diamond-gem-svg" viewBox="0 0 24 20" aria-hidden="true">
    <polygon points="6,1 18,1 23,7 12,19 1,7" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1"/>
    <polygon points="6,1 12,7 1,7" fill="#e0f2fe"/>
    <polygon points="18,1 23,7 12,7" fill="#bae6fd"/>
    <polygon points="6,1 18,1 12,7" fill="#ffffff"/>
    <polygon points="1,7 12,7 12,19" fill="#0284c7" opacity="0.55"/>
  </svg>`;
  const perfectBannerHTML = xpSummary.isPerfectGame ? `<div class="perfect-game-banner">
    <span class="diamond-sparkle s1"></span><span class="diamond-sparkle s2"></span>
    <span class="diamond-sparkle s3"></span><span class="diamond-sparkle s4"></span>
    <div class="diamond-row">
      ${diamondSvg}
      <span class="diamond-title-text">PERFECT GAME!</span>
      <span class="diamond-xp-pill">1.25× XP</span>
      ${diamondSvg}
    </div>
    <div class="diamond-sub-text">SWEPT TYCOON ALL ${totalRounds}/${totalRounds} ROUNDS</div>
  </div>` : '';

  let ladderBannerHTML = '';
  if (ladderOutcome) {
    const lo = ladderOutcome;
    const isWinEnd = lo.status === 'cleared' || lo.status === 'secret_reveal' || lo.status === 'apex_crown';
    const isLost = lo.status === 'lost';
    const bCls = isWinEnd ? 'win' : (isLost ? 'loss' : 'live');
    const headline = lo.status === 'apex_crown'
      ? '👑 APEX CARD SHARKS CONQUERED!'
      : lo.status === 'secret_reveal'
        ? '★ TIER 10 CLEARED — SECRET CHALLENGER!'
        : lo.status === 'cleared'
          ? `★ TIER ${lo.tier} CLEARED!${lo.tier < 10 ? ` TIER ${lo.tier + 1} UNLOCKED` : ''}`
          : isLost
            ? (lo.bestOf === 1 ? `DEFEATED ON TIER ${lo.tier}` : `SERIES LOST (${lo.wins}–${lo.losses}) ON TIER ${lo.tier}`)
            : `SERIES ${lo.wins}–${lo.losses} • FIRST TO ${lo.winsNeeded}`;
    const pipsHTML = lo.bestOf > 1
      ? `<div style="display:flex;gap:4px;justify-content:center;margin-top:4px;">${Array.from({ length: lo.bestOf }).map((_, i) => `<span class="ladder-pip ${i < lo.wins ? 'w' : (i < lo.wins + lo.losses ? 'l' : '')}"></span>`).join('')}</div>`
      : '';
    ladderBannerHTML = `<div class="ladder-series-banner ${bCls}">
      <div style="font-size:12px;font-weight:900;letter-spacing:0.08em;">${headline}</div>
      ${pipsHTML}
    </div>`;
  }

  const achUnlockHTML = xpSummary.newAchievements.map(ach => {
    const eq = settings.profile?.equippedBadge === ach.id;
    return `<div class="ach-unlock-banner rarity-${ach.rarity}">
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        <div class="ach-unlock-icon rarity-${ach.rarity}">${ach.icon}</div>
        <div style="min-width:0;text-align:left;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-size:9.5px;font-weight:900;letter-spacing:0.12em;color:#fef08a;">★ ACHIEVEMENT &amp; BADGE UNLOCKED</span>
            <span class="ach-xp-pill">+${ach.xp} XP</span>
          </div>
          <div style="font-size:13.5px;font-weight:800;color:#fff;">${ach.name}</div>
          <div style="font-size:10px;color:var(--muted);">${ach.desc}</div>
        </div>
      </div>
      <button type="button" class="lux-btn ${eq ? 'cyan' : 'gold'} btn-equip-unlocked-badge" data-equip-badge="${ach.id}" style="padding:5px 10px;font-size:10px;flex-shrink:0;" ${eq ? 'disabled' : ''}>${eq ? '✓ EQUIPPED' : 'EQUIP'}</button>
    </div>`;
  }).join('');

  const runnerUpBannerHTML = xpSummary.myPlaceIdx === 1
    ? `<div class="runner-up-callout">
        <span>🥈 <strong>SILVER RUNNER-UP</strong> — +${xpSummary.placeXp} Place XP</span>
        ${xpSummary.streakProtected ? `<span class="streak-shield-pill">🛡 STREAK HELD (${settings.ledger.curStreak})</span>` : ''}
      </div>`
    : '';

  const bonusChipsHTML = xpSummary.bonusItems.length > 0
    ? `<div class="xp-bonus-chips">${xpSummary.bonusItems.map(b => `<span class="xp-bonus-chip">${b.icon} ${b.label} <strong>+${b.xp}</strong></span>`).join('')}</div>`
    : '';

  const nextLabel = xpSummary.after.isMax
    ? `${xpSummary.after.currentXp} / ${xpSummary.after.neededXp} XP to Prestige ★${xpSummary.after.prestige + 1}`
    : `${xpSummary.after.currentXp} / ${xpSummary.after.neededXp} XP to LV ${xpSummary.after.level + 1}`;
  const startPct = (lvUp || prestigeUp) ? 0 : xpSummary.before.pct;

  sXp.style.display = 'block';
  sXp.innerHTML = `${ladderBannerHTML}${perfectBannerHTML}${achUnlockHTML}<div class="standings-xp-box">
    ${runnerUpBannerHTML}
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <span class="xp-lv-pill ${xpSummary.after.isMax ? 'max-prestige' : ''}">${xpSummary.after.badgeLabel}</span>
        <span style="font-size:10.5px;font-weight:700;color:${xpSummary.after.rank.color};">${xpSummary.after.rank.icon} ${xpSummary.after.rank.title}</span>
        <span style="font-size:10.5px;color:var(--muted);">• ${places[xpSummary.myPlaceIdx] || `${xpSummary.myPlaceIdx + 1}th`} (${playerCount}P) • ${diffLabel} • ${totalRounds}R (${xpSummary.rMult}x)${xpSummary.isPerfectGame ? ' • <span style="color:#7dd3fc;font-weight:700;">◆ 1.25x</span>' : ''}${xpSummary.founderMult > 1 ? ' • <span class="founder-xp-pill">★ 1.5× FOUNDER</span>' : ''}</span>
      </div>
      <strong style="font-size:13.5px;color:#34d399;">+${xpSummary.actualDelta} XP</strong>
    </div>
    ${bonusChipsHTML}
    <div class="xp-bar-track"><div id="standings-xp-fill" class="xp-bar-fill ${xpSummary.after.isMax ? 'prestige' : ''}" style="width:${startPct}%;"></div></div>
    <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--muted);">
      <span>${nextLabel}</span>
      <span>Total: ${settings.profile.xp.toLocaleString()} XP</span>
    </div>
    ${lvUp ? `<div class="level-up-banner">★ LEVEL UP! REACHED LEVEL ${xpSummary.after.level} — ${xpSummary.after.rank.title.toUpperCase()}${unlockedExpertNow ? ' • EXPERT AI UNLOCKED!' : ''} ★</div>` : ''}
    ${prestigeUp ? `<div class="level-up-banner prestige">★ PRESTIGE STAR EARNED! SOVEREIGN ★${xpSummary.after.prestige} ★</div>` : ''}
  </div>`;

  sXp.querySelectorAll('.btn-equip-unlocked-badge').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      const bid = btn.dataset.equipBadge;
      const ach = getAchievementById(bid);
      if (!ach) return;
      settings.profile.equippedBadge = bid;
      persistSettings();
      renderXPUI();
      if (state.players.length) renderTable();
      sXp.querySelectorAll('.btn-equip-unlocked-badge').forEach(other => {
        const isThis = other.dataset.equipBadge === bid;
        other.textContent = isThis ? '✓ EQUIPPED' : 'EQUIP';
        other.classList.toggle('cyan', isThis);
        other.classList.toggle('gold', !isThis);
        other.disabled = isThis;
      });
      showToast(`Equipped Badge: ${ach.icon} ${ach.name}!`);
    });
  });
  setTimeout(() => {
    const fill = $('standings-xp-fill');
    if (fill) fill.style.width = `${xpSummary.after.pct}%`;
  }, 120);
  if (lvUp || prestigeUp || xpSummary.newAchievements.length > 0) {
    setTimeout(() => sfx.levelUp(), 260);
  }
}

function awardOnlineMatchXp(snap) {
  if (!snap || snap.phase !== 'matchEnd') return null;
  if (state.online.xpAwarded) return state.online.lastXpSummary || null;

  const ranked = Array.isArray(snap.ranked) ? snap.ranked : [];
  const n = normalizePlayerCount(snap.seats?.length || ranked.length || 4);
  const myPlaceIdx = Math.max(0, ranked.findIndex(r => r.seatIdx === snap.mySeat));
  const totalRounds = Number(snap.totalRounds) || 3;

  // All-human Private Rooms award Super Hard (2.0x) XP so full-friend tables are never penalized vs bot rooms; rooms with any bot use that room's bot difficulty
  const hasBots = Array.isArray(snap.seats) && snap.seats.some(s => s.isBot);
  const effDiff = hasBots ? (snap.settings?.botDiff || 'medium') : 'super';
  const dMult = XP_DIFF_MULT[effDiff] ?? 1.0;
  const rMult = XP_ROUND_MULT[totalRounds] ?? 1.0;

  settings.ledger.matches++;
  const d = hasBots ? settings.ledger.byDiff[effDiff] : null;
  if (d) d.m++;

  let streakProtected = false;
  if (myPlaceIdx === 0) {
    settings.ledger.wins++;
    settings.ledger.top2 = (settings.ledger.top2 || 0) + 1;
    settings.ledger.curStreak++;
    settings.ledger.bestStreak = Math.max(settings.ledger.bestStreak, settings.ledger.curStreak);
    if (d) d.w++;
  } else if (myPlaceIdx === 1) {
    settings.ledger.secondPlace = (settings.ledger.secondPlace || 0) + 1;
    settings.ledger.top2 = (settings.ledger.top2 || 0) + 1;
    streakProtected = (settings.ledger.curStreak || 0) > 0;
  } else {
    settings.ledger.curStreak = 0;
  }

  const isPerfectGame = totalRounds >= 3 && (state.online.tycoonRounds || 0) === totalRounds && myPlaceIdx === 0;
  if (isPerfectGame) settings.ledger.perfectGames = (settings.ledger.perfectGames || 0) + 1;

  const baseXp = getBaseXpForPlace(myPlaceIdx, n);
  const perfectMult = isPerfectGame ? 1.25 : 1.0;
  const founderMult = isFounderXpBoostActive() ? 1.5 : 1.0;
  const placeXp = Math.max(0, Math.round(baseXp * dMult * rMult * perfectMult * founderMult));

  const mb = state.matchBonuses || emptyMatchBonuses();
  const bonusItems = buildSkillBonusItems(mb);
  const skillBonusXp = bonusItems.reduce((sum, b) => sum + b.xp, 0);

  const newAchievements = evaluateAchievements(settings);
  const achBonusXp = newAchievements.reduce((sum, a) => sum + a.xp, 0);

  // Guaranteed non-negative XP delta — zero XP loss possible
  const deltaXp = Math.max(0, placeXp + skillBonusXp + achBonusXp);
  const prevXp = settings.profile?.xp || 0;
  const before = getLevelInfo(prevXp);
  const nextXp = Math.max(prevXp, prevXp + deltaXp);
  const after = getLevelInfo(nextXp);
  settings.profile.xp = nextXp;
  settings.profile.bestLevel = Math.max(settings.profile.bestLevel || 1, after.level);

  const xpSummary = {
    myPlaceIdx, playerCount: n, baseXp, dMult, rMult, perfectMult, founderMult, isPerfectGame, streakProtected,
    diffLabel: hasBots ? `${effDiff.toUpperCase()} BOTS (${dMult}x)` : `ALL HUMANS (${dMult}x)`,
    totalRounds, placeXp, bonusItems, skillBonusXp, newAchievements, achBonusXp,
    deltaXp, before, after, actualDelta: Math.max(0, nextXp - prevXp)
  };

  state.online.xpAwarded = true;
  state.online.lastXpSummary = xpSummary;
  persistSettings();
  renderXPUI();
  syncDifficultyUI();
  renderBackUI();
  return xpSummary;
}

function finishRound() {
  state.phase = 'roundEnd';
  state.fastFwd = false;
  state.is11Back = false;
  state.suitLock = null;
  const n = state.players.length || 4;
  const isFinal = state.round >= state.totalRounds;
  const prevMyRole = state.prevRoles[0];
  state.players.forEach((p, i) => {
    p.score += getRolePoints(p.roundRole, n);
    state.prevRoles[i] = p.roundRole;
  });
  const myRole = state.players[0].roundRole;
  if (settings.ledger[myRole] !== undefined) settings.ledger[myRole]++;
  if (myRole === 'tycoon') state.humanTycoonRounds = (state.humanTycoonRounds || 0) + 1;
  if (state.round > 1 && prevMyRole === 'beggar' && myRole === 'tycoon') {
    settings.ledger.comebacks = (settings.ledger.comebacks || 0) + 1;
    if (!state.matchBonuses) state.matchBonuses = emptyMatchBonuses();
    state.matchBonuses.comebacks++;
  }
  const ranked = state.players.map(p => ({
    id: p.id, isHuman: p.isHuman, name: p.name, role: p.roundRole,
    bankrupt: p.bankrupt, fouled: !!p.fouled, pts: getRolePoints(p.roundRole, n), total: p.score
  }));

  let xpSummary = null;
  let ladderOutcome = null;
  if (isFinal) {
    ranked.sort((a, b) => b.total !== a.total ? b.total - a.total : getRoleRankOrder(a.role, n) - getRoleRankOrder(b.role, n));
    const myPlaceIdx = Math.max(0, ranked.findIndex(r => r.isHuman));
    settings.ledger.matches++;
    const d = settings.ledger.byDiff[state.difficulty];
    if (d) d.m++;

    let streakProtected = false;
    if (myPlaceIdx === 0) {
      settings.ledger.wins++;
      settings.ledger.top2 = (settings.ledger.top2 || 0) + 1;
      settings.ledger.curStreak++;
      settings.ledger.bestStreak = Math.max(settings.ledger.bestStreak, settings.ledger.curStreak);
      if (d) d.w++;
    } else if (myPlaceIdx === 1) {
      settings.ledger.secondPlace = (settings.ledger.secondPlace || 0) + 1;
      settings.ledger.top2 = (settings.ledger.top2 || 0) + 1;
      streakProtected = (settings.ledger.curStreak || 0) > 0;
    } else {
      settings.ledger.curStreak = 0;
    }

    const isPerfectGame = state.totalRounds >= 3 && state.humanTycoonRounds === state.totalRounds && myPlaceIdx === 0;
    if (isPerfectGame) settings.ledger.perfectGames = (settings.ledger.perfectGames || 0) + 1;

    if (state.ladderTier) {
      const lad = settings.ladder;
      const tierInfo = getLadderTierInfo(state.ladderTier);
      const winsNeeded = tierInfo.winsNeeded || 1;
      const bestOf = tierInfo.bestOf || 1;
      if (myPlaceIdx === 0) lad.wins = (lad.wins || 0) + 1;
      else lad.losses = (lad.losses || 0) + 1;
      if (!Array.isArray(lad.clearedTiers)) lad.clearedTiers = [];
      const curW = lad.wins;
      const curL = lad.losses;

      if (curW >= winsNeeded) {
        const wt = state.ladderTier;
        const wasAlreadyCleared = lad.clearedTiers.includes(wt) || (wt === 11 && !!lad.apexCrown);
        const newlyUnlockedBack = !wasAlreadyCleared ? getTierCardBack(wt) : null;
        lad.wins = 0;
        lad.losses = 0;
        if (!lad.clearedTiers.includes(wt)) lad.clearedTiers.push(wt);
        if (wt < 10) {
          lad.highestUnlocked = Math.max(lad.highestUnlocked || 1, wt + 1);
          ladderOutcome = { status: 'cleared', tier: wt, name: tierInfo.name, wins: curW, losses: curL, winsNeeded, bestOf, newlyUnlockedBack };
        } else if (wt === 10 && !lad.tier11Unlocked) {
          lad.tier11Unlocked = true;
          ladderOutcome = { status: 'secret_reveal', tier: wt, name: tierInfo.name, wins: curW, losses: curL, winsNeeded, bestOf, newlyUnlockedBack };
        } else if (wt === 11) {
          lad.apexCrown = true;
          ladderOutcome = { status: 'apex_crown', tier: wt, name: tierInfo.name, wins: curW, losses: curL, winsNeeded, bestOf, newlyUnlockedBack };
        } else {
          ladderOutcome = { status: 'cleared', tier: wt, name: tierInfo.name, wins: curW, losses: curL, winsNeeded, bestOf, newlyUnlockedBack };
        }
      } else if (curL >= winsNeeded) {
        lad.wins = 0;
        lad.losses = 0;
        ladderOutcome = { status: 'lost', tier: state.ladderTier, name: tierInfo.name, wins: curW, losses: curL, winsNeeded, bestOf };
      } else {
        ladderOutcome = { status: 'continue', tier: state.ladderTier, name: tierInfo.name, wins: curW, losses: curL, winsNeeded, bestOf };
      }
    }

    const baseXp = getBaseXpForPlace(myPlaceIdx, n);
    const dMult = XP_DIFF_MULT[state.difficulty] ?? 1.0;
    const rMult = XP_ROUND_MULT[state.totalRounds] ?? 1.0;
    const perfectMult = isPerfectGame ? 1.25 : 1.0;
    const founderMult = isFounderXpBoostActive() ? 1.5 : 1.0;
    const placeXp = Math.max(0, Math.round(baseXp * dMult * rMult * perfectMult * founderMult));

    const mb = state.matchBonuses || emptyMatchBonuses();
    const bonusItems = buildSkillBonusItems(mb);
    const skillBonusXp = bonusItems.reduce((sum, b) => sum + b.xp, 0);

    const newAchievements = evaluateAchievements(settings);
    const achBonusXp = newAchievements.reduce((sum, a) => sum + a.xp, 0);

    const deltaXp = Math.max(0, placeXp + skillBonusXp + achBonusXp);
    const prevXp = settings.profile?.xp || 0;
    const before = getLevelInfo(prevXp);
    const nextXp = Math.max(prevXp, prevXp + deltaXp);
    const after = getLevelInfo(nextXp);
    settings.profile.xp = nextXp;
    settings.profile.bestLevel = Math.max(settings.profile.bestLevel || 1, after.level);
    xpSummary = {
      myPlaceIdx, playerCount: n, baseXp, dMult, rMult, perfectMult, founderMult, isPerfectGame, streakProtected,
      diffLabel: `${state.difficulty.toUpperCase()} (${dMult}x)`,
      totalRounds: state.totalRounds,
      placeXp, bonusItems, skillBonusXp, newAchievements, achBonusXp,
      deltaXp, before, after, actualDelta: Math.max(0, nextXp - prevXp)
    };

    clearLiveState();
    checkLiveState();
  } else {
    ranked.sort((a, b) => getRoleRankOrder(a.role, n) - getRoleRankOrder(b.role, n));
    saveLiveState();
  }
  persistSettings();
  renderXPUI();
  syncDifficultyUI();
  renderBackUI();

  const sSub = $('standings-sub'), sTitle = $('standings-title'), sList = $('standings-list'), sXp = $('standings-xp');
  if (sSub) {
    if (isFinal && ladderOutcome) {
      const fmt = ladderOutcome.bestOf === 1 ? 'BEST OF 1' : `BEST OF ${ladderOutcome.bestOf}`;
      sSub.textContent = `TIER ${ladderOutcome.tier}: ${ladderOutcome.name.toUpperCase()} • ${fmt}`;
    } else {
      sSub.textContent = isFinal ? 'FINAL MATCH STANDINGS (TOTAL SCORE)' : `ROUND ${state.round} OF ${state.totalRounds} COMPLETE`;
    }
  }
  if (sTitle) sTitle.textContent = isFinal ? `${ranked[0].name} WINS!` : 'ROUND STANDINGS';
  const medals = ['🏆', '🥈', '🥉', '4.', '5.', '6.'];
  if (sList) sList.innerHTML = ranked.map((r, i) => {
    const rKey = r.fouled ? 'foul' : (r.bankrupt ? 'bankrupt' : r.role);
    const m = ROLE_META[rKey] || ROLE_META.commoner;
    const rowBorder = i === 0
      ? 'var(--accent-alt)'
      : (isFinal && i === 1 ? 'rgba(203,213,225,0.68)' : 'rgba(255,255,255,0.12)');
    const rowBg = (isFinal && i === 1 && r.isHuman)
      ? 'linear-gradient(135deg, rgba(148,163,184,0.18), rgba(0,0,0,0.46))'
      : 'rgba(0,0,0,0.42)';
    const pl = state.players[r.id];
    const avHtml = r.isHuman
      ? `<span class="standings-avatar-wrap">${renderPlayerAvatar(getPlayerAvatar(), 28, { role: rKey })}</span>`
      : (pl && pl.px ? `<span class="standings-avatar-wrap">${makePixelAvatar(pl.px, 28)}</span>` : '');
    return `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:9px;background:${rowBg};border:1.5px solid ${rowBorder};">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;">
        <span style="font-size:15px;font-weight:800;">${medals[i] || `${i + 1}.`}</span>
        ${avHtml}
        <span style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${r.name}</span>
        <span class="role-badge ${m.cls}">${m.label}</span>
        ${isFinal && i === 0 ? `<span class="role-badge role-tycoon">CHAMPION</span>` : ''}
        ${isFinal && i === 1 ? `<span class="role-badge role-runnerup">RUNNER-UP</span>` : ''}
      </div>
      <div style="text-align:right;font-size:12px;">
        <div style="color:var(--accent-alt);font-weight:800;">${r.total} PTS</div>
        <div style="color:var(--muted);font-size:10px;">+${r.pts}</div>
      </div>
    </div>`;
  }).join('');

  renderStandingsXpBox(sXp, isFinal ? xpSummary : null, { ladderOutcome });
  const sReact = $('standings-react-bar');
  if (sReact) sReact.style.display = 'none';

  let pendingUnlockBack = (isFinal && ladderOutcome && ladderOutcome.newlyUnlockedBack) ? ladderOutcome.newlyUnlockedBack : null;
  const withUnlockPopup = (nextFn) => {
    if (pendingUnlockBack) {
      const ub = pendingUnlockBack;
      pendingUnlockBack = null;
      showCardBackUnlockPopup(ub, nextFn);
    } else {
      nextFn();
    }
  };

  const nb = $('btn-standings-next'), mb = $('btn-standings-menu'), cb = $('btn-close-standings');
  if (nb) {
    if (isFinal) {
      if (ladderOutcome) {
        if (ladderOutcome.status === 'continue') nb.textContent = `NEXT MATCH (${ladderOutcome.wins}–${ladderOutcome.losses}) ▶`;
        else if (ladderOutcome.status === 'secret_reveal') nb.textContent = 'CLAIM CROWN ▶';
        else if (ladderOutcome.status === 'lost') nb.textContent = 'THRONE RUN ▶';
        else nb.textContent = 'CONTINUE RUN ▶';
      } else {
        nb.textContent = 'PLAY AGAIN ▶';
      }
    } else {
      nb.textContent = `ROUND ${state.round + 1} ▶`;
    }
    nb.onclick = () => {
      stopMoneyFountain();
      closeModal('modal-standings');
      withUnlockPopup(() => {
        if (isFinal) {
          if (ladderOutcome) {
            if (ladderOutcome.status === 'continue') {
              startLadderMatch(state.ladderTier);
            } else if (ladderOutcome.status === 'secret_reveal') {
              goToTitle();
              const sp = $('secret-shark-portraits');
              if (sp) sp.innerHTML = SECRET_TIER_11.px.map(px => makePixelAvatar(px, 68)).join('');
              const ov = $('secret-shark-overlay');
              if (ov) { ov.classList.remove('show'); void ov.offsetWidth; ov.classList.add('show'); }
            } else {
              if (ladderOutcome.status === 'apex_crown') showToast('TRUE APEX SHARK!');
              else if (ladderOutcome.status === 'cleared') showToast(`Tier ${ladderOutcome.tier} Cleared!`);
              else if (ladderOutcome.status === 'lost') showToast(`Defeated on Tier ${ladderOutcome.tier}.`);
              renderLadderModal(startLadderMatch);
              goToTitle({ skipNavPop: true });
              openModal('modal-ladder', { replaceNav: true });
            }
          } else {
            startMatch();
          }
        } else {
          state.round++;
          startRound();
        }
      });
    };
  }
  if (mb) {
    mb.style.display = isFinal ? 'inline-flex' : 'none';
    mb.onclick = () => {
      stopMoneyFountain();
      closeModal('modal-standings');
      withUnlockPopup(goToTitle);
    };
  }
  if (cb) cb.onclick = () => {
    stopMoneyFountain();
    closeModal('modal-standings');
    if (!isFinal) { state.round++; startRound(); }
    else withUnlockPopup(goToTitle);
  };
  openModal('modal-standings');
  if (isFinal && ranked[0].isHuman) {
    const sc = $('standings-card');
    if (sc) sc.classList.add('victory-glow');
    sfx.championFanfare();
    startMoneyFountain();
  } else {
    stopMoneyFountain();
  }
}

/* ==================== PRIVATE ROOM ONLINE MULTIPLAYER ==================== */
function toLocalSeat(serverSeat, mySeat, totalSeats = state.players.length || 4) {
  if (typeof serverSeat !== 'number') return null;
  const n = Math.max(1, totalSeats);
  return ((serverSeat - mySeat) % n + n) % n;
}

function setPrivateRoomBanner(text = '', isError = false) {
  const el = $('pr-status-banner');
  if (!el) return;
  if (!text) {
    el.style.display = 'none';
    el.textContent = '';
    el.classList.remove('err');
    return;
  }
  el.style.display = 'block';
  el.textContent = text;
  el.classList.toggle('err', !!isError);
}

function renderPrivateServerConfigUI() {
  const url = getOnlineServerUrl();
  const custom = getCustomServerUrl();
  const pill = $('pr-server-pill');
  const inp = $('pr-server-input');
  const details = $('pr-server-details');
  if (pill) {
    if (url) {
      pill.textContent = url.includes('localhost') ? 'Local Dev' : 'Connected URL';
      pill.classList.add('ok');
    } else {
      pill.textContent = 'Not Set';
      pill.classList.remove('ok');
    }
  }
  if (inp && document.activeElement !== inp) {
    inp.value = custom || url || '';
  }
  if (details && !url) {
    details.open = true;
  }
}

function showPrivateRoomEntryView() {
  const entry = $('pr-entry-view');
  const lobby = $('pr-lobby-view');
  const title = $('pr-modal-title');
  if (entry) entry.style.display = 'block';
  if (lobby) lobby.style.display = 'none';
  if (title) title.textContent = 'Private Room';
  renderPlayerAvatarSlots();
  renderPrivateServerConfigUI();
}

function renderPrivateLobby(snap) {
  const entry = $('pr-entry-view');
  const lobby = $('pr-lobby-view');
  const title = $('pr-modal-title');
  if (entry) entry.style.display = 'none';
  if (lobby) lobby.style.display = 'block';
  if (title) title.textContent = `Room ${snap.code}`;

  const codeEl = $('pr-lobby-code');
  if (codeEl) codeEl.textContent = snap.code;

  const isHost = snap.mySeat === snap.hostSeat;
  const totalSeats = snap.seats.length || 4;
  const grid = $('pr-seat-grid');
  if (grid) {
    grid.innerHTML = snap.seats.map((s) => {
      if (!s.occupied) {
        return `<div class="pr-seat-card is-empty">
          <div class="pr-seat-empty-icon">🤖</div>
          <div class="pr-seat-info">
            <div class="pr-seat-name-row"><span class="pr-seat-name" style="color:var(--muted);">Open Seat ${s.seatIdx + 1}</span></div>
            <div class="pr-seat-pills"><span class="pr-pill bot">AI Bot Fill</span></div>
          </div>
        </div>`;
      }
      const isMe = s.seatIdx === snap.mySeat;
      const isSeatHost = s.seatIdx === snap.hostSeat;
      const avHtml = s.avatar ? renderPlayerAvatar(s.avatar, 46) : '';
      const badge = s.badgeId ? getAchievementById(s.badgeId) : null;
      const lvLabel = s.prestige > 0 ? `★${s.prestige}` : `LV ${s.level || 1}`;
      return `<div class="pr-seat-card ${isMe ? 'is-me' : ''}">
        <div class="pr-seat-av">${avHtml}</div>
        <div class="pr-seat-info">
          <div class="pr-seat-name-row">
            <span class="pr-seat-name">${escapeHtml(s.name)}</span>
            ${isMe ? `<span style="font-size:9px;color:#6ee7b7;font-weight:800;">(YOU)</span>` : ''}
          </div>
          <div class="pr-seat-pills">
            <span class="xp-lv-pill" style="padding:0 5px;font-size:8.5px;">${lvLabel}</span>
            ${isSeatHost ? `<span class="pr-pill host">👑 Host</span>` : ''}
            ${s.ready ? `<span class="pr-pill ready">✓ Ready</span>` : `<span class="pr-pill wait">Not Ready</span>`}
            ${s.connected === false ? `<span class="pr-pill offline">Offline</span>` : ''}
            ${badge ? `<span class="hud-badge-pill rarity-${badge.rarity}" style="font-size:8.5px;padding:1px 5px;">${badge.icon} ${escapeHtml(badge.name)}</span>` : ''}
          </div>
        </div>
      </div>`;
    }).join('');
  }

  const humans = snap.seats.filter(s => s.occupied && s.isHuman);
  const botFill = Math.max(0, totalSeats - humans.length);
  const unready = humans.filter(s => s.seatIdx !== snap.hostSeat && !s.ready);
  const mySeatObj = snap.seats[snap.mySeat];

  // Sync lobby settings pills (editable by host only)
  const st = snap.settings || { playerCount: totalSeats, totalRounds: 3, botDiff: 'medium', turnTimerSec: 0 };
  const curSeatCount = normalizePlayerCount(st.playerCount || totalSeats);
  document.querySelectorAll('[data-pr-seats]').forEach(btn => {
    const val = Number(btn.dataset.prSeats);
    const active = val === curSeatCount;
    const tooSmall = val < humans.length;
    btn.classList.toggle('gold', active);
    btn.disabled = !isHost || tooSmall;
    btn.title = tooSmall ? `${humans.length} players are already in this room` : `${val}-Player Table`;
  });
  document.querySelectorAll('[data-pr-rounds]').forEach(btn => {
    const active = Number(btn.dataset.prRounds) === Number(st.totalRounds);
    btn.classList.toggle('gold', active);
    btn.disabled = !isHost;
  });
  document.querySelectorAll('[data-pr-diff]').forEach(btn => {
    const active = btn.dataset.prDiff === st.botDiff;
    btn.classList.toggle('gold', active);
    btn.disabled = !isHost;
  });
  document.querySelectorAll('[data-pr-timer]').forEach(btn => {
    const active = Number(btn.dataset.prTimer) === Number(st.turnTimerSec);
    btn.classList.toggle('cyan', active);
    btn.disabled = !isHost;
  });

  const curHR = sanitizeHouseRules(st.houseRules);
  const hrSummaryEl = $('pr-hr-summary');
  if (hrSummaryEl) hrSummaryEl.textContent = formatHouseRulesSummary(curHR);
  const hrRow = $('pr-hr-row');
  if (hrRow) {
    hrRow.innerHTML = HOUSE_RULES.map(rule => {
      const onRule = !!curHR[rule.id];
      const conflicts = !onRule ? getHouseRuleConflicts(rule.id, curHR) : [];
      const blocked = conflicts.length > 0;
      const tip = blocked
        ? `${rule.name}: incompatible with ${conflicts.map(c => c.name).join(', ')}`
        : `${rule.name}: ${rule.desc}`;
      return `<span class="pr-hr-pair ${onRule ? 'active' : ''}">
        <button type="button" class="pr-hr-chip ${onRule ? 'active' : ''} ${blocked ? 'blocked' : ''}" data-pr-hr="${rule.id}" ${!isHost || blocked ? 'disabled' : ''} title="${escapeHtml(tip)}">
          <span class="pr-hr-box">${blocked ? '🔒' : (onRule ? '✓' : '')}</span>
          <span>${rule.icon} ${escapeHtml(rule.name)}</span>
        </button>
        <button type="button" class="pr-hr-help" data-pr-hr-help="${rule.id}" title="Read ${escapeHtml(rule.name)} rules" aria-label="Read ${escapeHtml(rule.name)} rules">?</button>
      </span>`;
    }).join('');
    if (isHost) {
      hrRow.querySelectorAll('[data-pr-hr]').forEach(btn => {
        btn.addEventListener('click', () => {
          sfx.click();
          const res = toggleHouseRule(curHR, btn.dataset.prHr);
          if (res.blockedBy && res.blockedBy.length > 0) {
            showToast(`Cannot enable with ${res.blockedBy.map(c => c.name).join(', ')}`, 2200);
            return;
          }
          sendLobbySettings({ houseRules: res.rules });
        });
      });
    }
    hrRow.querySelectorAll('[data-pr-hr-help]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.unlock();
        sfx.click();
        openHouseRuleInfo(btn.dataset.prHrHelp, curHR);
      });
    });
  }

  const hint = $('pr-lobby-hint');
  if (hint) {
    if (humans.length < 1) {
      hint.textContent = `Share code ${snap.code} to invite friends.`;
    } else if (unready.length > 0) {
      hint.textContent = `Waiting for ${unready.map(u => u.name).join(', ')} to click Ready.`;
    } else if (humans.length === 1 && botFill > 0) {
      hint.textContent = `Solo ready! Share code ${snap.code} to invite friends, or start now with ${botFill} AI bot${botFill > 1 ? 's' : ''} (${st.botDiff.toUpperCase()}).`;
    } else if (botFill > 0) {
      hint.textContent = `${humans.length} players ready + ${botFill} AI bot${botFill > 1 ? 's' : ''} (${st.botDiff.toUpperCase()}) will fill empty seats.`;
    } else {
      hint.textContent = `${totalSeats}/${totalSeats} players ready — full human table!`;
    }
  }

  const btnReady = $('btn-pr-ready');
  const btnStart = $('btn-pr-start');
  if (btnReady) {
    btnReady.style.display = isHost ? 'none' : 'inline-flex';
    btnReady.textContent = mySeatObj?.ready ? '✓ READY (TAP TO UNREADY)' : 'READY UP';
    btnReady.classList.toggle('gold', !mySeatObj?.ready);
    btnReady.classList.toggle('cyan', !!mySeatObj?.ready);
  }
  if (btnStart) {
    btnStart.style.display = isHost ? 'inline-flex' : 'none';
    btnStart.disabled = humans.length < 1 || unready.length > 0;
  }
}

function updateOnlineTimerHud() {
  const ht = $('hud-timer');
  if (!ht) return;
  const deadline = state.online?.turnDeadline;
  if (!state.online?.active || !deadline || (state.phase !== 'play' && state.phase !== 'exchange')) {
    ht.style.display = 'none';
    ht.classList.remove('urgent');
    return;
  }
  const nowServer = Date.now() + (state.online.serverOffsetMs || 0);
  const remSec = Math.max(0, Math.ceil((deadline - nowServer) / 1000));
  ht.style.display = 'inline-flex';
  ht.textContent = `⏱ ${remSec}s`;
  ht.classList.toggle('urgent', remSec <= 10);
}

function syncOnlineTimerLoop(deadline) {
  state.online.turnDeadline = deadline || null;
  updateOnlineTimerHud();
  if (deadline && !onlineTimerTick) {
    onlineTimerTick = setInterval(updateOnlineTimerHud, 500);
  } else if (!deadline && onlineTimerTick) {
    stopOnlineTimerTick();
  }
}

function renderOnlineExchangeModal(snap) {
  const ex = snap.myExchange;
  if (!ex) return;
  const desc = $('exchange-desc');
  const cardsEl = $('exchange-cards');
  const okBtn = $('btn-exchange-ok');

  if (!ex.waiting && (ex.role === 'tycoon' || ex.role === 'rich')) {
    const need = ex.need || 1;
    const rec = ex.received || [];
    if (desc) {
      desc.innerHTML = `Received: <strong>${rec.map(c => c.isJoker ? 'JOKER' : c.rank).join(', ')}</strong>. Pick <strong>${need}</strong> card${need > 1 ? 's' : ''} to send back:`;
    }
    const picked = new Set();
    if (okBtn) {
      okBtn.textContent = 'CONFIRM';
      okBtn.disabled = true;
    }
    if (cardsEl) {
      const sorted = (snap.myHand || []).slice().sort((a, b) => cardStr(a, false) - cardStr(b, false));
      cardsEl.innerHTML = sorted.map(c => renderCard(c)).join('');
      cardsEl.querySelectorAll('.p-card').forEach(el => el.addEventListener('click', () => {
        const uid = Number(el.dataset.uid);
        if (picked.has(uid)) { picked.delete(uid); el.classList.remove('selected'); }
        else if (picked.size < need) { picked.add(uid); el.classList.add('selected'); }
        if (okBtn) okBtn.disabled = picked.size !== need;
      }));
    }
    if (okBtn) {
      okBtn.onclick = () => {
        if (picked.size !== need) return;
        okBtn.disabled = true;
        okBtn.textContent = 'SENDING...';
        sendExchangeCards(Array.from(picked));
      };
    }
  } else {
    const waitingNames = (ex.waitingFor || []).map(escapeHtml).join(' & ');
    const gaveList = (ex.gave || []).map(c => c.isJoker ? 'JOKER' : c.rank).join(', ');
    const roleLabel = escapeHtml((ROLE_META[ex.role]?.label || ex.role || 'COMMONER').toUpperCase());
    if (desc) {
      if (ex.neutral) {
        desc.innerHTML = `As <strong>${roleLabel}</strong>, you sit out Card Exchange. Waiting for <strong>${waitingNames || 'Tycoon / Rich'}</strong> to choose returns...`;
      } else if (gaveList) {
        desc.innerHTML = `As <strong>${roleLabel}</strong>, you gave <strong>${gaveList}</strong>. Waiting for <strong>${waitingNames || 'Tycoon / Rich'}</strong> to choose returns...`;
      } else {
        desc.innerHTML = `Exchange submitted! Waiting for <strong>${waitingNames || 'other player'}</strong>...`;
      }
    }
    if (cardsEl) {
      cardsEl.innerHTML = (ex.gave || []).map(c => renderCard(c)).join('');
    }
    if (okBtn) {
      okBtn.textContent = 'WAITING...';
      okBtn.disabled = true;
      okBtn.onclick = null;
    }
  }
  openModal('modal-exchange', { skipNav: true });
}

function renderOnlineStandingsModal(snap) {
  const isFinal = snap.phase === 'matchEnd';
  const ranked = snap.ranked || [];
  const isHost = snap.mySeat === snap.hostSeat;
  const sSub = $('standings-sub'), sTitle = $('standings-title'), sList = $('standings-list'), sXp = $('standings-xp');

  if (sSub) {
    sSub.textContent = isFinal
      ? `PRIVATE ROOM ${snap.code} • FINAL STANDINGS`
      : `PRIVATE ROOM ${snap.code} • ROUND ${snap.round} OF ${snap.totalRounds} COMPLETE`;
  }
  if (sTitle) {
    sTitle.textContent = isFinal && ranked[0] ? `${ranked[0].name} WINS!` : 'ROUND STANDINGS';
  }
  const medals = ['🏆', '🥈', '🥉', '4.', '5.', '6.'];
  if (sList) {
    sList.innerHTML = ranked.map((r, i) => {
      const rKey = r.fouled ? 'foul' : (r.bankrupt ? 'bankrupt' : r.role);
      const m = ROLE_META[rKey] || ROLE_META.commoner;
      const isMe = r.seatIdx === snap.mySeat;
      const rowBorder = i === 0
        ? 'var(--accent-alt)'
        : (isMe ? 'rgba(52,211,153,0.68)' : 'rgba(255,255,255,0.12)');
      const rowBg = isMe
        ? 'linear-gradient(135deg, rgba(16,185,129,0.16), rgba(0,0,0,0.46))'
        : 'rgba(0,0,0,0.42)';
      const avHtml = r.avatar
        ? `<span class="standings-avatar-wrap">${renderPlayerAvatar(r.avatar, 28, { role: rKey })}</span>`
        : '';
      return `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:9px;background:${rowBg};border:1.5px solid ${rowBorder};">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;">
          <span style="font-size:15px;font-weight:800;">${medals[i] || `${i + 1}.`}</span>
          ${avHtml}
          <span style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(r.name)}${isMe ? ' (YOU)' : ''}</span>
          <span class="role-badge ${m.cls}">${m.label}</span>
          ${r.isBot ? `<span class="opp-mini-tag bot">BOT</span>` : ''}
          ${isFinal && i === 0 ? `<span class="role-badge role-tycoon">CHAMPION</span>` : ''}
        </div>
        <div style="text-align:right;font-size:12px;">
          <div style="color:var(--accent-alt);font-weight:800;">${r.total} PTS</div>
          <div style="color:var(--muted);font-size:10px;">+${r.pts}</div>
        </div>
      </div>`;
    }).join('');
  }
  const xpSummary = isFinal ? awardOnlineMatchXp(snap) : null;
  renderStandingsXpBox(sXp, xpSummary);
  const sReact = $('standings-react-bar');
  if (sReact) sReact.style.display = 'flex';

  const nb = $('btn-standings-next'), mb = $('btn-standings-menu'), cb = $('btn-close-standings');
  const myVoted = Array.isArray(snap.nextRoundVotes) && snap.nextRoundVotes.includes(snap.mySeat);

  if (nb) {
    if (isFinal) {
      nb.textContent = isHost ? 'BACK TO LOBBY (REMATCH) ▶' : 'WAITING FOR HOST...';
      nb.disabled = !isHost;
      nb.onclick = () => {
        if (!isHost) return;
        stopMoneyFountain();
        sendBackToLobby();
      };
    } else {
      nb.textContent = isHost
        ? `START ROUND ${snap.round + 1} ▶`
        : (myVoted ? '✓ READY — WAITING...' : `READY FOR ROUND ${snap.round + 1} ▶`);
      nb.disabled = !isHost && myVoted;
      nb.onclick = () => {
        sendNextRound();
      };
    }
  }
  if (mb) {
    mb.style.display = isFinal ? 'inline-flex' : 'none';
    mb.textContent = 'LEAVE ROOM';
    mb.onclick = () => {
      stopMoneyFountain();
      closeModal('modal-standings', { skipNav: true });
      goToTitle();
    };
  }
  if (cb) {
    cb.onclick = () => {
      if (isFinal) {
        stopMoneyFountain();
        closeModal('modal-standings', { skipNav: true });
        goToTitle();
      } else if (isHost) {
        sendNextRound();
      }
    };
  }

  openModal('modal-standings', { skipNav: true });
  if (isFinal && ranked[0] && ranked[0].seatIdx === snap.mySeat) {
    const sc = $('standings-card');
    if (sc) sc.classList.add('victory-glow');
    sfx.championFanfare();
    startMoneyFountain();
  } else {
    stopMoneyFountain();
  }
}

function applyOnlineRoomState(snap) {
  const mySeat = snap.mySeat;
  const totalSeats = snap.seats?.length || 4;
  const prevPhase = state.online.lastSnapshot?.phase;
  const prevRolesBefore = state.online.lastSnapshot?.prevRoles;
  state.online.active = true;
  state.online.actionPending = false;
  state.online.roomCode = snap.code;
  state.online.mySeat = mySeat;
  state.online.hostSeat = snap.hostSeat;
  state.online.serverOffsetMs = snap.serverNow ? (snap.serverNow - Date.now()) : 0;
  state.online.lastSnapshot = snap;

  if (snap.phase === 'lobby') {
    const returningFromMatch = prevPhase && prevPhase !== 'lobby';
    state.online.xpAwarded = false;
    state.online.lastXpSummary = null;
    state.online.tycoonRounds = 0;
    state.online.countedRound = 0;
    state.matchBonuses = emptyMatchBonuses();
    stopMoneyFountain();
    stopOnlineTimerTick();
    setRevolution(false);
    state.is11Back = false;
    state.suitLock = null;
    closeModal('modal-standings', { skipNav: true });
    closeModal('modal-exchange', { skipNav: true });
    state.phase = 'title';
    document.body.className = 'mode-title';
    setPrivateRoomBanner('');
    renderPrivateLobby(snap);
    openModal('modal-private-room', { skipNav: true });
    if (returningFromMatch) syncOnlineProfile();
    return;
  }

  // Starting a brand-new online match from lobby: reset per-match XP/bonus trackers
  if (prevPhase === 'lobby' || !prevPhase) {
    state.online.xpAwarded = false;
    state.online.lastXpSummary = null;
    state.online.tycoonRounds = 0;
    state.online.countedRound = 0;
    state.matchBonuses = emptyMatchBonuses();
  }

  // Track per-round roles & Beggar->Tycoon comeback once per completed online round
  if ((snap.phase === 'roundEnd' || snap.phase === 'matchEnd') && snap.round && state.online.countedRound !== snap.round) {
    state.online.countedRound = snap.round;
    const myRow = Array.isArray(snap.ranked) ? snap.ranked.find(r => r.seatIdx === mySeat) : null;
    const myRole = myRow?.role;
    if (myRole && settings.ledger[myRole] !== undefined) settings.ledger[myRole]++;
    if (myRole === 'tycoon') state.online.tycoonRounds = (state.online.tycoonRounds || 0) + 1;
    const prevRole = Array.isArray(prevRolesBefore) ? prevRolesBefore[mySeat] : null;
    if (snap.round > 1 && prevRole === 'beggar' && myRole === 'tycoon') {
      settings.ledger.comebacks = (settings.ledger.comebacks || 0) + 1;
      if (!state.matchBonuses) state.matchBonuses = emptyMatchBonuses();
      state.matchBonuses.comebacks++;
    }
    persistSettings();
  }

  // Active match phases: exchange | play | roundEnd | matchEnd
  closeModal('modal-private-room', { skipNav: true });
  clearTimers();
  state.ladderTier = null;
  state.fastFwd = false;
  state.difficulty = snap.settings?.botDiff || 'medium';
  state.houseRules = sanitizeHouseRules(snap.settings?.houseRules);
  state.round = snap.round;
  state.totalRounds = snap.totalRounds;
  state.isFirstMoveOfRound = !!snap.isFirstMoveOfRound;
  state.isRev = !!snap.isRev;
  state.is11Back = !!snap.is11Back;
  state.suitLock = Array.isArray(snap.suitLock) ? snap.suitLock : null;
  state.phase = snap.phase === 'matchEnd' ? 'roundEnd' : snap.phase;
  state.tablePlay = snap.tablePlay || null;
  state.lastTrickRecord = snap.lastTrickRecord || null;
  state.playedCards = snap.playedCards || [];

  // Rotate seats clockwise so local player is ALWAYS South (local slot 0)
  const rotatedPlayers = Array.from({ length: totalSeats }, (_, localSlot) => {
    const serverSeat = (mySeat + localSlot) % totalSeats;
    const s = snap.seats[serverSeat];
    return {
      id: localSlot,
      serverSeat,
      name: s.name,
      color: SEAT_COLORS[localSlot % SEAT_COLORS.length],
      isHuman: s.isHuman,
      isBot: s.isBot,
      connected: s.connected,
      avatar: localSlot === 0 ? getPlayerAvatar() : s.avatar,
      badgeId: s.badgeId,
      level: s.level,
      prestige: s.prestige,
      isFounder: localSlot === 0 ? isFounderActive() : !!s.isFounder,
      px: null,
      aiDiff: null,
      aiStyle: s.aiStyle || 'balanced',
      hand: localSlot === 0 ? (snap.myHand || []) : [],
      cardCount: localSlot === 0 ? (snap.myHand || []).length : s.cardCount,
      score: s.score,
      finished: s.finished,
      bankrupt: s.bankrupt,
      fouled: !!s.fouled,
      roundRole: s.roundRole
    };
  });

  state.players = rotatedPlayers;
  state.prevRoles = Array.from({ length: totalSeats }, (_, ls) => snap.prevRoles[(mySeat + ls) % totalSeats] || 'commoner');
  state.trickPlays = Array.from({ length: totalSeats }, (_, ls) => snap.trickPlays[(mySeat + ls) % totalSeats] || null);
  state.passed = Array.from({ length: totalSeats }, (_, ls) => !!snap.passed[(mySeat + ls) % totalSeats]);
  state.turnIdx = toLocalSeat(snap.turnIdx, mySeat, totalSeats) ?? 0;
  state.lastPlayerId = typeof snap.lastPlayerId === 'number' ? toLocalSeat(snap.lastPlayerId, mySeat, totalSeats) : null;
  state.finishOrder = (snap.finishOrder || []).map(s => toLocalSeat(s, mySeat, totalSeats));

  // Keep only selected card UIDs that are still in local player's hand
  const handUids = new Set((snap.myHand || []).map(c => c.uid));
  for (const uid of Array.from(state.selectedUids)) {
    if (!handUids.has(uid)) state.selectedUids.delete(uid);
  }
  state.hintUids.clear();

  document.body.className = `mode-game${state.isRev ? ' revolution' : ''}`;
  setRevolution(state.isRev);
  if (prevPhase === 'lobby' && music.enabled && !music.running) music.start();
  renderTable();
  syncOnlineTimerLoop(snap.turnDeadline);

  if (snap.phase === 'exchange') {
    closeModal('modal-standings', { skipNav: true });
    renderOnlineExchangeModal(snap);
  } else {
    closeModal('modal-exchange', { skipNav: true });
  }

  if (snap.phase === 'roundEnd' || snap.phase === 'matchEnd') {
    renderOnlineStandingsModal(snap);
  } else {
    closeModal('modal-standings', { skipNav: true });
  }
}

function handleOnlineGameEvent(ev) {
  if (!ev || !state.online.active) return;
  const mySeat = state.online.mySeat;
  const totalSeats = state.players.length || state.online.lastSnapshot?.seats?.length || 4;
  const localSeat = typeof ev.seatIdx === 'number' ? toLocalSeat(ev.seatIdx, mySeat, totalSeats) : null;
  if (!state.matchBonuses) state.matchBonuses = emptyMatchBonuses();
  switch (ev.kind) {
    case 'play':
      sfx.card();
      if (localSeat !== null) state.lastAnimatedId = localSeat;
      break;
    case 'pass':
      sfx.pass();
      if (localSeat !== null) showSpeech(localSeat, 'PASS');
      break;
    case 'speech':
      if (ev.sfx && typeof sfx[ev.sfx] === 'function') sfx[ev.sfx]();
      if (localSeat !== null && ev.text) showSpeech(localSeat, ev.text);
      if (localSeat === 0) {
        if (ev.sfx === 'snipe') {
          settings.ledger.snipes = (settings.ledger.snipes || 0) + 1;
          state.matchBonuses.snipes++;
        } else if (ev.text === '8-STOP!') {
          settings.ledger.stops8 = (settings.ledger.stops8 || 0) + 1;
          state.matchBonuses.stops8++;
        }
      }
      break;
    case 'revolution':
      sfx.rev();
      showRevolutionBanner(!!ev.on);
      if (localSeat === 0) {
        settings.ledger.revolutions = (settings.ledger.revolutions || 0) + 1;
        state.matchBonuses.revolutions++;
      }
      break;
    case 'bankrupt':
      sfx.bankrupt();
      if (localSeat !== null) showSpeech(localSeat, 'BANKRUPT!');
      if (ev.text) showToast(ev.text, 2600);
      if (localSeat === 0) {
        settings.ledger.bankruptSuffered = (settings.ledger.bankruptSuffered || 0) + 1;
      } else if (typeof ev.bySeatIdx === 'number' && ev.bySeatIdx === mySeat) {
        settings.ledger.bankruptCaused = (settings.ledger.bankruptCaused || 0) + 1;
        state.matchBonuses.bankrupts++;
      }
      break;
    case 'foul':
      sfx.bankrupt();
      if (localSeat !== null) showSpeech(localSeat, 'FOUL FINISH!');
      if (ev.text) showToast(ev.text, 2600);
      break;
    case 'reaction': {
      const rx = getTableReactionById(ev.reactionId);
      if (rx && localSeat !== null) {
        const isF = !!ev.isFounder || !!state.players[localSeat]?.isFounder;
        triggerTableReactionVisual(localSeat, rx, ev.name || state.players[localSeat]?.name, isF);
      }
      break;
    }
    case 'round_start':
      sfx.card();
      if (ev.text) showToast(ev.text, 2400);
      break;
    case 'exchange_done':
    case 'toast':
      if (ev.text) showToast(ev.text, 2400);
      break;
    default:
      break;
  }
}

/* ==================== 1-TAP TABLE REACTIONS ==================== */
const reactionExprTimers = new Map();
let lastLocalReactionAt = 0;
const LOCAL_REACTION_COOLDOWN_MS = 1600;

function closeReactionTray() {
  const tray = $('react-tray');
  const btn = $('btn-react-toggle');
  if (tray) tray.classList.remove('open');
  if (btn) {
    btn.classList.remove('active');
    btn.setAttribute('aria-expanded', 'false');
  }
}

function toggleReactionTray() {
  const tray = $('react-tray');
  const btn = $('btn-react-toggle');
  if (!tray || !btn) return;
  const nextOpen = !tray.classList.contains('open');
  tray.classList.toggle('open', nextOpen);
  btn.classList.toggle('active', nextOpen);
  btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
}

function triggerTableReactionVisual(localSeat, rx, senderName = '', isFounder = false) {
  if (!rx) return;
  sfx.react();
  if (!state.reactionExprs) state.reactionExprs = {};
  const prevTimer = reactionExprTimers.get(localSeat);
  if (prevTimer) clearTimeout(prevTimer);

  state.reactionExprs[localSeat] = { expr: rx.expr, until: Date.now() + 2800 };
  showReactionBubble(localSeat, rx.emoji, rx.label, 2600, { isFounder: !!isFounder });

  if (localSeat === 0) {
    renderPlayerAvatarSlots();
  } else if (state.players.length) {
    renderTable();
  }

  const stModal = $('modal-standings');
  if (stModal && stModal.classList.contains('open')) {
    const who = senderName || state.players[localSeat]?.name || 'Player';
    showToast(`${who}: ${rx.emoji} ${rx.label}`, 2200);
  }

  const tId = setTimeout(() => {
    reactionExprTimers.delete(localSeat);
    if (state.reactionExprs && state.reactionExprs[localSeat] && state.reactionExprs[localSeat].until <= Date.now()) {
      delete state.reactionExprs[localSeat];
      if (localSeat === 0) renderPlayerAvatarSlots();
      else if (state.players.length) renderTable();
    }
  }, 2850);
  reactionExprTimers.set(localSeat, tId);
}

function sendLocalReaction(reactionId) {
  const rx = getTableReactionById(reactionId);
  if (!rx) return;
  const now = Date.now();
  if (now - lastLocalReactionAt < LOCAL_REACTION_COOLDOWN_MS) return;
  lastLocalReactionAt = now;
  closeReactionTray();
  sfx.unlock();

  if (state.online && state.online.active) {
    const ok = sendTableReaction(rx.id);
    if (!ok) showToast('Reconnecting — reaction not sent');
  } else {
    triggerTableReactionVisual(0, rx, state.players[0]?.name || settings.names[0] || 'YOU', isFounderActive());
  }
}

function initTableReactionsUI() {
  const tray = $('react-tray');
  const stBar = $('standings-react-bar');
  const btnHtml = TABLE_REACTIONS.map(r => `
    <button type="button" class="react-chip" data-react-id="${r.id}" title="${escapeHtml(r.label)}">
      <span class="react-emoji" aria-hidden="true">${r.emoji}</span>
      <span class="react-label">${escapeHtml(r.label)}</span>
    </button>
  `).join('');

  if (tray) {
    tray.innerHTML = btnHtml;
    tray.querySelectorAll('[data-react-id]').forEach(b => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        sendLocalReaction(b.dataset.reactId);
      });
    });
  }
  if (stBar) {
    stBar.innerHTML = TABLE_REACTIONS.map(r => `
      <button type="button" class="react-chip mini" data-react-id="${r.id}" title="${escapeHtml(r.label)}">
        <span aria-hidden="true">${r.emoji}</span>
        <span>${escapeHtml(r.label)}</span>
      </button>
    `).join('');
    stBar.querySelectorAll('[data-react-id]').forEach(b => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        sendLocalReaction(b.dataset.reactId);
      });
    });
  }

  on('btn-react-toggle', 'click', (e) => {
    e.stopPropagation();
    sfx.unlock();
    sfx.click();
    toggleReactionTray();
  });

  document.addEventListener('click', (e) => {
    const t = $('react-tray');
    if (!t || !t.classList.contains('open')) return;
    if (t.contains(e.target) || e.target?.closest?.('#btn-react-toggle')) return;
    closeReactionTray();
  });
}

/* ==================== SAFE ISOLATED INITIALIZATION ==================== */
function initApp() {
  try {
    document.body.setAttribute('data-theme', settings.theme || 'emerald');
    document.body.setAttribute('data-felt', settings.felt || 'emerald');
    renderThemeUI();
    renderFeltUI();
    renderBGMUI();
    renderFrontUI();
    renderBackUI();
    syncRoundsUI();
    syncSeatsUI();
    syncHouseRulesUI();
    syncSpeedUI();
    syncSpecialArtUI();
    syncFourColorUI();
    syncSfxUI();
    syncMusicUI();
    syncNamesUI();
    syncFounderUI();
    renderXPUI();
    renderPlayerAvatarSlots();
    syncDifficultyUI();
    initTableReactionsUI();
    checkLiveState();
    navInit();
    setOptionsTab('character');
    setTitleView('home', { skipNav: true });
    renderHomeSummaries();
    renderOptionsPreview();
    renderCharacterStudioUI();
    const syncedAchs = evaluateAchievements(settings);
    if (syncedAchs.length > 0) {
      const bonus = syncedAchs.reduce((s, a) => s + a.xp, 0);
      settings.profile.xp = (settings.profile.xp || 0) + bonus;
      settings.profile.bestLevel = Math.max(settings.profile.bestLevel || 1, getLevelInfo(settings.profile.xp).level);
      persistSettings();
      renderXPUI();
      syncDifficultyUI();
      setTimeout(() => showToast(`★ ${syncedAchs.length} Achievement${syncedAchs.length > 1 ? 's' : ''} Unlocked (+${bonus} XP)!`, 2600), 400);
    }
  } catch (e) { console.error('UI render init error:', e); }

  try {
    const openFounderModal = () => {
      sfx.unlock();
      sfx.click();
      syncFounderUI();
      openModal('modal-founder');
    };
    const toggleFounderXpBoost = () => {
      sfx.unlock();
      sfx.click();
      if (!isFounderActive()) {
        openFounderModal();
        return;
      }
      settings.profile.founderXpBoost = settings.profile.founderXpBoost === false;
      persistSettings();
      syncFounderUI();
      showToast(isFounderXpBoostActive() ? '⚡ Founder 1.5× XP Boost ON (All Modes)' : 'Founder 1.5× XP Boost OFF (1.0× Standard XP)', 2000);
    };
    const refreshAfterFounderChange = () => {
      if (isFounderActive()) {
        if (!Array.isArray(settings.profile.achievements)) settings.profile.achievements = [];
        if (!settings.profile.achievements.includes('founder_sovereign')) {
          settings.profile.achievements.push('founder_sovereign');
        }
      } else {
        if (Array.isArray(settings.profile.achievements)) {
          settings.profile.achievements = settings.profile.achievements.filter(id => id !== 'founder_sovereign');
        }
        if (settings.profile.equippedBadge === 'founder_sovereign') {
          settings.profile.equippedBadge = null;
        }
        if (!isFeltUnlocked(settings.felt)) {
          settings.felt = 'emerald';
          document.body.setAttribute('data-felt', settings.felt);
        }
        if (!isBgmUnlocked(settings.bgm)) {
          settings.bgm = 'saloon';
          music.setTrack(settings.bgm);
        }
        if (!isCardBackUnlocked(settings.cardBack)) {
          settings.cardBack = 'bullion';
        }
      }
      getPlayerAvatar();
      syncStudioDraftUnlocks();
      persistSettings();
      syncFounderUI();
      renderFeltUI();
      renderBGMUI();
      renderBackUI();
      renderXPUI();
      renderCharacterStudioUI();
      renderPlayerAvatarSlots();
      renderOptionsPreview();
      if (state.players.length) renderTable();
      const lm = $('modal-ledger');
      if (lm && lm.classList.contains('open')) renderLedger('badges');
      syncOnlineProfile();
    };
    on('btn-title-founder', 'click', openFounderModal);
    on('btn-close-founder', 'click', () => closeModal('modal-founder'));
    on('btn-ok-founder', 'click', () => closeModal('modal-founder'));
    on('btn-title-founder-xp', 'click', toggleFounderXpBoost);
    on('btn-founder-modal-xp', 'click', toggleFounderXpBoost);
    on('btn-founder-equip-badge', 'click', () => {
      sfx.unlock();
      sfx.click();
      if (!isFounderActive()) return;
      if (!Array.isArray(settings.profile.achievements)) settings.profile.achievements = [];
      if (!settings.profile.achievements.includes('founder_sovereign')) {
        settings.profile.achievements.push('founder_sovereign');
      }
      settings.profile.equippedBadge = 'founder_sovereign';
      persistSettings();
      syncFounderUI();
      renderXPUI();
      if (state.players.length) renderTable();
      syncOnlineProfile();
      showToast('★ Equipped Prismatic Sovereign FOUNDER Badge!', 2200);
    });
    on('btn-dev-founder', 'click', () => {
      sfx.unlock();
      sfx.click();
      settings.profile.supporterPack = !settings.profile.supporterPack;
      if (settings.profile.supporterPack) {
        if (settings.profile.founderXpBoost === undefined) settings.profile.founderXpBoost = true;
        sfx.levelUp();
      }
      refreshAfterFounderChange();
      showToast(
        settings.profile.supporterPack
          ? '★ DEV: Founder Supporter Pack UNLOCKED!'
          : 'DEV: Founder Supporter Pack Locked (Standard Mode)',
        2400
      );
    });
  } catch (e) { console.error('Founder Pack init error:', e); }

  try {
    const openCharacterStudio = () => {
      sfx.unlock();
      sfx.click();
      initCharacterStudioDraft();
      setOptionsTab('character');
      setTitleView('options');
    };
    on('btn-nav-play', 'click', () => { sfx.unlock(); sfx.click(); setTitleView('play'); });
    on('btn-nav-character', 'click', openCharacterStudio);
    on('btn-nav-options', 'click', () => { sfx.unlock(); sfx.click(); setOptionsTab('cards'); setTitleView('options'); });
    on('btn-play-customize', 'click', openCharacterStudio);
    on('play-avatar-preview', 'click', openCharacterStudio);
    on('btn-play-back', 'click', () => { sfx.unlock(); sfx.click(); setTitleView('home'); });
    on('btn-play-back-foot', 'click', () => { sfx.unlock(); sfx.click(); setTitleView('home'); });
    on('btn-options-back', 'click', () => { sfx.unlock(); sfx.click(); setTitleView('home'); });
    document.querySelectorAll('.opt-tab').forEach(btn => btn.addEventListener('click', () => {
      sfx.unlock();
      sfx.click();
      setOptionsTab(btn.dataset.optTab);
    }));
    document.querySelectorAll('.char-cat-btn').forEach(btn => btn.addEventListener('click', () => {
      sfx.unlock();
      sfx.click();
      setCharacterStudioCat(btn.dataset.charCat);
    }));
    on('btn-char-save', 'click', () => {
      sfx.unlock();
      sfx.click();
      saveCharacterStudioDraft();
      syncOnlineProfile();
    });
    on('btn-char-revert', 'click', () => {
      sfx.unlock();
      sfx.click();
      revertCharacterStudioDraft();
    });
    on('btn-char-rand', 'click', () => {
      sfx.unlock();
      sfx.click();
      randomizeCharacterStudioDraft(true);
    });
    on('btn-char-rand-all', 'click', () => {
      sfx.unlock();
      sfx.click();
      randomizeCharacterStudioDraft(false);
    });
    on('btn-dev-avatar', 'click', () => {
      sfx.unlock();
      sfx.click();
      settings.profile.devAvatarUnlocked = !settings.profile.devAvatarUnlocked;
      getPlayerAvatar();
      syncStudioDraftUnlocks();
      persistSettings();
      renderCharacterStudioUI();
      renderPlayerAvatarSlots();
      renderOptionsPreview();
      if (state.players.length) renderTable();
      showToast(settings.profile.devAvatarUnlocked ? 'DEV: All Cast & Premium Frames Unlocked!' : 'DEV: Cast & Frames Reset to Progress', 2000);
    });
    on('char-name-input', 'input', (e) => {
      setCharacterStudioNameDraft(e.target.value);
    });
    on('char-name-input', 'keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sfx.unlock();
        sfx.click();
        saveCharacterStudioDraft();
        syncOnlineProfile();
      }
    });
    window.addEventListener('popstate', (e) => {
      if (navConsumeSuppressedPop()) return;
      navSyncDepthFromState(e.state);
      const sharkOv = $('secret-shark-overlay');
      if (sharkOv && sharkOv.classList.contains('show')) {
        sharkOv.classList.remove('show');
        return;
      }
      const openDismissible = getOpenDismissibleModals();
      if (openDismissible.length > 0) {
        const topId = openDismissible[openDismissible.length - 1];
        if (topId === 'modal-private-room' && state.online?.active && state.phase === 'title') {
          leavePrivateRoom();
          resetOnlineState();
          showPrivateRoomEntryView();
        }
        closeModal(topId, { fromPop: true });
        return;
      }
      if (state.phase !== 'title') {
        const stModal = $('modal-standings');
        if (stModal && stModal.classList.contains('open')) {
          stopMoneyFountain();
          closeModal('modal-standings', { fromPop: true });
          goToTitle({ fromPop: true });
          return;
        }
        if (state.tutorialMode) {
          exitTutorial({ openHub: false, fromPop: true });
          return;
        }
        if (state.online?.active) {
          goToTitle({ fromPop: true });
          showToast('Left private room');
          return;
        }
        saveLiveState();
        goToTitle({ fromPop: true });
        showToast('Match saved — tap Resume anytime');
        return;
      }
      const ts = $('title-screen');
      if (ts && ts.getAttribute('data-title-view') !== 'home') {
        setTitleView('home', { fromPop: true });
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const rTray = $('react-tray');
      if (rTray && rTray.classList.contains('open')) {
        closeReactionTray();
        return;
      }
      const openDismissible = getOpenDismissibleModals();
      if (openDismissible.length > 0) {
        const topId = openDismissible[openDismissible.length - 1];
        if (topId === 'modal-private-room' && state.online?.active && state.phase === 'title') {
          leavePrivateRoom();
          resetOnlineState();
          showPrivateRoomEntryView();
        }
        closeModal(topId);
        return;
      }
      if (state.phase !== 'title') return;
      const ts = $('title-screen');
      if (ts && ts.getAttribute('data-title-view') !== 'home') setTitleView('home');
    });
  } catch (e) { console.error('Navigation init error:', e); }

  try {
    document.querySelectorAll('.diff-btn').forEach(b => b.addEventListener('click', () => {
      sfx.unlock();
      sfx.click();
      if (b.dataset.diff === 'expert' && !isExpertUnlocked()) {
        showToast('Reach Level 10 to unlock Expert AI (or use DEV Unlock)');
        return;
      }
      state.difficulty = b.dataset.diff;
      syncDifficultyUI();
    }));
    on('btn-dev-expert', 'click', () => {
      sfx.unlock();
      sfx.click();
      settings.profile.devExpertUnlocked = !settings.profile.devExpertUnlocked;
      persistSettings();
      syncDifficultyUI();
      showToast(settings.profile.devExpertUnlocked ? 'DEV: Expert AI Unlocked!' : 'DEV: Expert AI Locked');
    });
    on('btn-dev-backs', 'click', () => {
      sfx.unlock();
      sfx.click();
      settings.profile.devBacksUnlocked = !settings.profile.devBacksUnlocked;
      if (!settings.profile.devBacksUnlocked && !isCardBackUnlocked(settings.cardBack)) {
        settings.cardBack = 'bullion';
      }
      persistSettings();
      renderBackUI();
      if (state.players.length) renderTable();
      showToast(settings.profile.devBacksUnlocked ? 'DEV: All 11 Special Backs Unlocked!' : 'DEV: Special Backs Reset to Progress', 2000);
    });
  } catch (e) { console.error('Difficulty init error:', e); }

  try {
    const doRandNames = () => {
      sfx.unlock();
      sfx.click();
      const p = pickNPuns(5);
      for (let i = 0; i < 5; i++) settings.names[i + 1] = p[i];
      persistSettings();
      syncNamesUI();
    };
    on('btn-rand-names', 'click', doRandNames);
    on('btn-m-rand-names', 'click', doRandNames);
    document.querySelectorAll('.seats-btn').forEach(b => b.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      settings.playerCount = normalizePlayerCount(b.dataset.seats);
      persistSettings();
      syncSeatsUI();
    }));
    on('btn-hr-reset', 'click', () => {
      sfx.unlock(); sfx.click();
      settings.houseRules = { ...DEFAULT_HOUSE_RULES };
      persistSettings();
      syncHouseRulesUI();
      showToast('House Rules cleared (Classic Rules)');
    });
    document.querySelectorAll('.rnd-btn').forEach(b => b.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      settings.totalRounds = Number(b.dataset.rounds);
      persistSettings();
      syncRoundsUI();
    }));
    document.querySelectorAll('.spd-btn').forEach(b => b.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      settings.speed = b.dataset.spd;
      persistSettings();
      syncSpeedUI();
    }));
    const togSp = () => {
      sfx.unlock(); sfx.click();
      settings.specialArt = !(settings.specialArt !== false);
      persistSettings();
      syncSpecialArtUI();
      if (state.players.length) renderTable();
    };
    on('btn-title-special', 'click', togSp);
    on('btn-modal-special', 'click', togSp);
    const tog4c = () => {
      sfx.unlock(); sfx.click();
      settings.fourColor = !settings.fourColor;
      persistSettings();
      syncFourColorUI();
      renderFrontUI();
      if (state.players.length) renderTable();
    };
    on('btn-title-fourcolor', 'click', tog4c);
    on('btn-modal-fourcolor', 'click', tog4c);
    const togSfx = () => {
      sfx.muted = !sfx.muted;
      settings.sfxMuted = sfx.muted;
      persistSettings();
      syncSfxUI();
    };
    on('btn-title-sfx', 'click', togSfx);
    on('btn-game-sfx', 'click', togSfx);
    on('music-toggle-btn', 'click', () => {
      music.setEnabled(!music.enabled);
      settings.musicOn = music.enabled;
      persistSettings();
      syncMusicUI();
    });
    const onVolInput = (e) => {
      const v = Math.max(0, Math.min(1, Number(e.target.value) / 100));
      settings.musicVol = v;
      music.setVolume(v);
      syncVolumeUI();
      persistSettings();
    };
    on('title-bgm-vol', 'input', onVolInput);
    on('modal-bgm-vol', 'input', onVolInput);
    const unlockOnce = () => {
      if (music.enabled && !music.running) music.start();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
  } catch (e) { console.error('Settings init error:', e); }

  try {
    on('btn-start-match', 'click', startMatch);
    on('btn-resume', 'click', resumeLiveState);
    on('hud-mods-chip', 'click', () => {
      sfx.click();
      openActiveHouseRulesInfo(state.houseRules);
    });
    const closeHrInfo = () => { sfx.click(); closeModal('modal-hr-info'); };
    on('btn-close-hr-info', 'click', closeHrInfo);
    on('btn-ok-hr-info', 'click', closeHrInfo);
    const hrInfoModal = $('modal-hr-info');
    if (hrInfoModal) {
      hrInfoModal.addEventListener('click', (e) => {
        if (e.target === hrInfoModal) closeModal('modal-hr-info');
      });
    }
    on('btn-exit-menu', 'click', () => {
      if (state.tutorialMode) {
        exitTutorial({ openHub: false });
        return;
      }
      if (state.online?.active) {
        goToTitle();
        showToast('Left private room');
        return;
      }
      saveLiveState();
      goToTitle();
    });
    on('btn-fast-fwd', 'click', () => {
      if (state.online?.active || state.tutorialMode) return;
      state.fastFwd = !state.fastFwd;
      renderTable();
    });
    on('btn-play', 'click', () => {
      const me = state.players[0];
      if (state.phase !== 'play' || state.turnIdx !== 0) return;
      if (state.online?.active && state.online.actionPending) return;
      const hr = state.houseRules || DEFAULT_HOUSE_RULES;
      const effectiveRev = !!(state.isRev !== !!state.is11Back);
      const c = analyzeCombo(me.hand.filter(x => state.selectedUids.has(x.uid)), {
        sequences: !!hr.sequences, tablePlay: state.tablePlay, rev: effectiveRev
      });
      if (c && (!(state.round === 1 && state.isFirstMoveOfRound) || c.cards.some(is3D)) && canBeat(c, state.tablePlay, effectiveRev, state.suitLock)) {
        if (state.tutorialMode) {
          handleTutorialPlay(c);
        } else if (state.online?.active) {
          state.online.actionPending = true;
          sendPlayCards(c.cards.map(x => x.uid));
          state.selectedUids.clear();
          state.hintUids.clear();
          updateButtons();
        } else {
          executePlay(0, c);
        }
      }
    });
    on('btn-pass', 'click', () => {
      if (state.phase === 'play' && state.turnIdx === 0 && state.tablePlay) {
        if (state.online?.active && state.online.actionPending) return;
        if (state.tutorialMode) {
          handleTutorialPass();
        } else if (state.online?.active) {
          state.online.actionPending = true;
          sendPassTurn();
          state.selectedUids.clear();
          state.hintUids.clear();
          updateButtons();
        } else {
          executePass(0);
        }
      }
    });
    on('btn-clear', 'click', () => { state.selectedUids.clear(); state.hintUids.clear(); renderPlayerHand(); updateButtons(); });
    on('btn-hint', 'click', () => {
      if (state.phase !== 'play' || state.turnIdx !== 0) return;
      if (state.tutorialMode) {
        handleTutorialHint();
        return;
      }
      const hintPlayers = state.online?.active
        ? state.players.map((pl, idx) => idx === 0 ? pl : { ...pl, hand: { length: pl.cardCount ?? pl.hand.length } })
        : state.players;
      const mv = aiPickMove(state.players[0], 'expert', {
        round: state.round, isFirstMoveOfRound: state.isFirstMoveOfRound,
        tablePlay: state.tablePlay, isRev: state.isRev, is11Back: !!state.is11Back,
        suitLock: state.suitLock, houseRules: state.houseRules || DEFAULT_HOUSE_RULES,
        players: hintPlayers, unseenJokers: unseenJokers(), playedCards: state.playedCards, prevRoles: state.prevRoles
      });
      state.hintUids.clear();
      state.selectedUids.clear();
      if (mv) mv.cards.forEach(c => { state.hintUids.add(c.uid); state.selectedUids.add(c.uid); });
      else showToast('PASS is your best move');
      renderPlayerHand();
      updateButtons();
    });
    on('btn-sort', 'click', () => {
      state.sortAsc = !state.sortAsc;
      const bs = $('btn-sort');
      if (bs) bs.textContent = state.sortAsc ? '↑' : '↓';
      renderPlayerHand();
    });
  } catch (e) { console.error('Gameplay controls init error:', e); }

  try {
    on('btn-title-ladder', 'click', () => { sfx.unlock(); sfx.click(); renderLadderModal(startLadderMatch); openModal('modal-ladder'); });
    on('btn-close-ladder', 'click', () => closeModal('modal-ladder'));
    on('btn-shark-accept', 'click', () => { const ov = $('secret-shark-overlay'); if (ov) ov.classList.remove('show'); startLadderMatch(11); });
    on('btn-shark-later', 'click', () => {
      const ov = $('secret-shark-overlay');
      if (ov) ov.classList.remove('show');
      renderLadderModal(startLadderMatch);
      openModal('modal-ladder');
    });
    on('btn-open-theme', 'click', () => openModal('modal-theme'));
    on('btn-close-theme', 'click', () => closeModal('modal-theme'));
    on('btn-open-back', 'click', () => openModal('modal-back'));
    on('btn-close-back', 'click', () => closeModal('modal-back'));
    initRulesAcademy({ goToTitle });
    on('btn-title-rules', 'click', () => { sfx.unlock(); sfx.click(); openRulesAcademy('guide'); openModal('modal-rules'); });
    on('btn-title-tutorials', 'click', () => { sfx.unlock(); sfx.click(); openRulesAcademy('tutorials'); openModal('modal-rules'); });
    on('btn-open-rules', 'click', () => { sfx.unlock(); sfx.click(); openRulesAcademy('quick'); openModal('modal-rules'); });
    on('btn-close-rules', 'click', () => closeModal('modal-rules'));
    on('btn-last-trick', 'click', () => {
      const el = $('last-trick-body');
      if (el) {
        el.innerHTML = !state.lastTrickRecord
          ? 'No trick has cleared yet this round.'
          : `<div style="margin-bottom:6px;color:var(--accent-alt);font-weight:700;">Ended by: ${escapeHtml(state.lastTrickRecord.reason)}</div>` +
            state.lastTrickRecord.plays.map(pl => `<div style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.1);"><strong>${escapeHtml(pl.name)}:</strong> ${escapeHtml(pl.label)}</div>`).join('');
      }
      openModal('modal-last');
    });
    on('btn-close-last', 'click', () => closeModal('modal-last'));
    const openLedger = (tab = 'stats') => {
      resetConfirmArmed = false;
      const rm = $('reset-confirm-msg');
      if (rm) rm.style.display = 'none';
      renderLedger(tab);
      openModal('modal-ledger');
    };
    on('btn-title-ledger', 'click', () => openLedger('stats'));
    on('btn-open-ledger', 'click', () => openLedger('stats'));
    on('title-xp-badge-btn', 'click', () => { sfx.unlock(); sfx.click(); openLedger('badges'); });
    on('btn-close-ledger', 'click', () => closeModal('modal-ledger'));
    on('btn-reset-ledger', 'click', () => {
      const rm = $('reset-confirm-msg');
      if (!resetConfirmArmed) {
        resetConfirmArmed = true;
        if (rm) rm.style.display = 'inline';
        return;
      }
      settings.ledger = defaultSettings().ledger;
      const keepFounder = !!settings.profile?.supporterPack;
      const keepBoost = settings.profile?.founderXpBoost !== false;
      settings.profile = {
        xp: 0,
        bestLevel: 1,
        supporterPack: keepFounder,
        founderXpBoost: keepBoost,
        devExpertUnlocked: settings.profile?.devExpertUnlocked || false,
        devBacksUnlocked: settings.profile?.devBacksUnlocked || false,
        devAvatarUnlocked: settings.profile?.devAvatarUnlocked || false,
        achievements: keepFounder ? ['founder_sovereign'] : [],
        equippedBadge: keepFounder && settings.profile?.equippedBadge === 'founder_sovereign' ? 'founder_sovereign' : null,
        tutorialsDone: settings.profile?.tutorialsDone || [],
        avatar: settings.profile?.avatar
      };
      getPlayerAvatar();
      initCharacterStudioDraft();
      persistSettings();
      resetConfirmArmed = false;
      if (rm) rm.style.display = 'none';
      syncFounderUI();
      renderXPUI();
      renderPlayerAvatarSlots();
      renderCharacterStudioUI();
      syncDifficultyUI();
      if (state.players.length) renderTable();
      renderLedger('stats');
    });
    on('btn-edit-names', 'click', () => { syncNamesUI(); openModal('modal-names'); });
    on('btn-close-names', 'click', () => closeModal('modal-names'));
    on('btn-m-save-names', 'click', () => {
      const cnt = state.players.length || normalizePlayerCount(settings.playerCount);
      const nextNames = [];
      for (let i = 0; i < cnt; i++) {
        const el = $(`m-name-${i}`);
        const check = validatePlayerName(el ? el.value : '', i === 0 ? 16 : 18);
        if (!check.ok) {
          showToast(`⚠ ${check.reason}`, 2400);
          if (el) el.focus();
          return;
        }
        nextNames.push(check.cleaned);
      }
      for (let i = 0; i < cnt; i++) {
        settings.names[i] = nextNames[i];
        if (state.players[i]) state.players[i].name = nextNames[i];
      }
      initCharacterStudioDraft();
      persistSettings();
      syncNamesUI();
      closeModal('modal-names');
      if (state.players.length) renderTable();
      showToast('✓ Names updated!');
    });
  } catch (e) { console.error('Modal init error:', e); }

  try {
    setMultiplayerHandlers({
      onRoomState: (snap) => applyOnlineRoomState(snap),
      onGameEvent: (ev) => handleOnlineGameEvent(ev),
      onJoined: (info) => {
        if (info?.reconnected) showToast(`Reconnected to Room ${info.roomCode}!`);
      },
      onStatusChange: (st, detail) => {
        state.online.status = st;
        if (st === 'connecting') setPrivateRoomBanner(detail || 'Connecting to room...', false);
        else if (st === 'reconnecting') setPrivateRoomBanner(detail || 'Reconnecting...', false);
        else if (st === 'connected') setPrivateRoomBanner('');
      },
      onError: (msg) => {
        if (state.online) state.online.actionPending = false;
        if (state.players.length) updateButtons();
        setPrivateRoomBanner(msg, true);
        showToast(msg, 2800);
        if (!state.online.active || state.online.lastSnapshot?.phase === 'lobby') {
          if (!state.online.active) showPrivateRoomEntryView();
        }
      }
    });

    const openPrivateRoomModal = (prefillCode = '') => {
      sfx.unlock();
      sfx.click();
      setPrivateRoomBanner('');
      if (state.online.active && state.online.lastSnapshot?.phase === 'lobby') {
        renderPrivateLobby(state.online.lastSnapshot);
      } else {
        showPrivateRoomEntryView();
        const codeInput = $('pr-code-input');
        if (codeInput && prefillCode) codeInput.value = cleanRoomCode(prefillCode);
      }
      openModal('modal-private-room');
    };

    on('btn-nav-private-room', 'click', () => openPrivateRoomModal());
    on('btn-close-private-room', 'click', () => {
      sfx.click();
      if (state.online?.active && state.phase === 'title') {
        leavePrivateRoom();
        resetOnlineState();
        showPrivateRoomEntryView();
      }
      closeModal('modal-private-room');
    });
    on('btn-pr-edit-char', 'click', () => {
      sfx.unlock();
      sfx.click();
      closeModal('modal-private-room');
      initCharacterStudioDraft();
      setOptionsTab('character');
      setTitleView('options');
    });

    const codeInp = $('pr-code-input');
    if (codeInp) {
      codeInp.addEventListener('input', () => {
        codeInp.value = cleanRoomCode(codeInp.value);
      });
      codeInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          $('btn-pr-join')?.click();
        }
      });
    }

    on('btn-pr-create', 'click', async () => {
      sfx.unlock();
      sfx.click();
      setPrivateRoomBanner('');
      const playerCount = normalizePlayerCount(settings.playerCount);
      const rounds = [1, 3, 5].includes(Number(settings.totalRounds)) ? Number(settings.totalRounds) : 3;
      const diff = ['easy', 'medium', 'hard', 'super', 'expert'].includes(state.difficulty) ? state.difficulty : 'medium';
      const houseRules = sanitizeHouseRules(settings.houseRules);
      await createPrivateRoom({ playerCount, totalRounds: rounds, botDiff: diff, turnTimerSec: 0, houseRules });
    });

    on('btn-pr-join', 'click', () => {
      sfx.unlock();
      sfx.click();
      setPrivateRoomBanner('');
      const raw = $('pr-code-input')?.value || '';
      const cleaned = cleanRoomCode(raw);
      if ($('pr-code-input')) $('pr-code-input').value = cleaned;
      if (!isValidRoomCode(cleaned)) {
        setPrivateRoomBanner('Enter a valid 6-character room code (letters & numbers, no 0/O/1/I/L).', true);
        $('pr-code-input')?.focus();
        return;
      }
      joinPrivateRoom(cleaned);
    });

    on('btn-pr-save-server', 'click', () => {
      sfx.unlock();
      sfx.click();
      const raw = $('pr-server-input')?.value || '';
      const saved = setCustomServerUrl(raw);
      renderPrivateServerConfigUI();
      if (saved) {
        setPrivateRoomBanner(`Server URL saved: ${saved}`, false);
        showToast('✓ Server URL saved!');
      } else {
        setPrivateRoomBanner('Please enter a valid https://...workers.dev URL.', true);
      }
    });

    on('btn-pr-clear-server', 'click', () => {
      sfx.unlock();
      sfx.click();
      setCustomServerUrl('');
      renderPrivateServerConfigUI();
      setPrivateRoomBanner('');
      showToast('Server URL reset to default');
    });

    const copyText = async (txt, okMsg) => {
      try {
        await navigator.clipboard.writeText(txt);
        showToast(okMsg);
      } catch {
        showToast(txt, 3200);
      }
    };
    on('btn-pr-copy-code', 'click', () => {
      sfx.click();
      if (state.online.roomCode) copyText(state.online.roomCode, `Copied Room Code: ${state.online.roomCode}`);
    });
    on('hud-room-chip', 'click', () => {
      sfx.click();
      if (state.online.roomCode) copyText(state.online.roomCode, `Copied Room Code: ${state.online.roomCode}`);
    });
    on('btn-pr-copy-link', 'click', () => {
      sfx.click();
      if (state.online.roomCode) copyText(buildInviteLink(state.online.roomCode), 'Copied Invite Link!');
    });

    document.querySelectorAll('[data-pr-seats]').forEach(btn => btn.addEventListener('click', () => {
      sfx.click();
      sendLobbySettings({ playerCount: normalizePlayerCount(btn.dataset.prSeats) });
    }));
    document.querySelectorAll('[data-pr-rounds]').forEach(btn => btn.addEventListener('click', () => {
      sfx.click();
      sendLobbySettings({ totalRounds: Number(btn.dataset.prRounds) });
    }));
    document.querySelectorAll('[data-pr-diff]').forEach(btn => btn.addEventListener('click', () => {
      sfx.click();
      sendLobbySettings({ botDiff: btn.dataset.prDiff });
    }));
    document.querySelectorAll('[data-pr-timer]').forEach(btn => btn.addEventListener('click', () => {
      sfx.click();
      sendLobbySettings({ turnTimerSec: Number(btn.dataset.prTimer) });
    }));

    on('btn-pr-ready', 'click', () => {
      sfx.unlock();
      sfx.click();
      sendToggleReady();
    });
    on('btn-pr-start', 'click', () => {
      sfx.unlock();
      sfx.click();
      sendStartOnlineMatch();
    });
    on('btn-pr-leave', 'click', () => {
      sfx.click();
      leavePrivateRoom();
      resetOnlineState();
      setPrivateRoomBanner('');
      showPrivateRoomEntryView();
      showToast('Left private room');
    });

    // Auto-open Private Room modal when opened via ?room=XXXXXX invite link
    try {
      const params = new URLSearchParams(window.location.search);
      const inviteCode = cleanRoomCode(params.get('room') || '');
      if (isValidRoomCode(inviteCode)) {
        openPrivateRoomModal(inviteCode);
        setPrivateRoomBanner(`Invite code ${inviteCode} ready — tap JOIN to enter the room!`, false);
      }
    } catch {}
  } catch (e) { console.error('Private Room init error:', e); }

  try {
    let lastWasDesktop = window.innerWidth >= 820;
    const handleViewportChange = () => {
      if (!state.players.length) return;
      const isDesktopNow = window.innerWidth >= 820;
      if (isDesktopNow !== lastWasDesktop) {
        lastWasDesktop = isDesktopNow;
        renderTable();
      } else {
        layoutPlayerHand();
      }
    };
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('orientationchange', () => setTimeout(handleViewportChange, 120));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { saveLiveState(); music.pauseForBackground(); }
      else { music.resumeFromBackground(); }
    });
    window.addEventListener('pagehide', () => { saveLiveState(); music.pauseForBackground(); });
    window.addEventListener('beforeunload', () => { saveLiveState(); music.pauseForBackground(); });
    window.addEventListener('freeze', () => { saveLiveState(); music.pauseForBackground(); });
    window.addEventListener('pageshow', () => { if (!document.hidden) music.resumeFromBackground(); });
    const hw = $('player-hand-wrap');
    if (hw) {
      const ro = new ResizeObserver(() => { if (state.players.length) layoutPlayerHand(); });
      ro.observe(hw);
    }
  } catch (e) { console.error('Lifecycle listeners init error:', e); }

  try {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      const hadController = !!navigator.serviceWorker.controller;
      let swReloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloaded) return;
        swReloaded = true;
        location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => { try { reg.update(); } catch {} })
        .catch(() => {});
    }
  } catch {}
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
