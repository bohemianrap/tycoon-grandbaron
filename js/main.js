import {
  SEAT_COLORS, ROLE_META, XP_BASE_BY_PLACE, XP_DIFF_MULT, XP_ROUND_MULT, XP_PLAY_BONUS,
  SECRET_TIER_11, getLevelInfo, getLadderTierInfo, getTierCardBack, makePixelAvatar,
  pick3Puns, evaluateAchievements, getAchievementById
} from './config.js';
import { createDeck, shuffle, cardStr, is3D, analyzeCombo, canBeat } from './rules.js';
import { aiPickMove, popSmartWorst } from './ai.js';
import { sfx, music } from './audio.js';
import { renderPlayerAvatar } from './avatar.js';
import { validatePlayerName } from './nameFilter.js';
import {
  defaultSettings, settings, persistSettings, isExpertUnlocked, isCardBackUnlocked, getPlayerAvatar,
  emptyMatchBonuses, state, schedule, clearTimers, unseenJokers, nextActive,
  saveLiveState, clearLiveState, readLiveState
} from './state.js';
import {
  $, on, showToast, showRevolutionBanner, setRevolution, showSpeech,
  startMoneyFountain, stopMoneyFountain, openModal, closeModal, closeAllModals,
  navInit, navReplace, navPopIf, navConsumeSuppressedPop, navSyncDepthFromState, getOpenDismissibleModals,
  checkLiveState, setTitleView, setOptionsTab, renderHomeSummaries, renderOptionsPreview, renderPlayerAvatarSlots,
  initCharacterStudioDraft, setCharacterStudioNameDraft, syncStudioDraftUnlocks, saveCharacterStudioDraft,
  revertCharacterStudioDraft, randomizeCharacterStudioDraft, renderCharacterStudioUI, setCharacterStudioCat,
  renderCard, renderTable, layoutPlayerHand, renderPlayerHand,
  updateButtons, renderXPUI, syncDifficultyUI, renderThemeUI, renderFeltUI,
  renderBGMUI, syncVolumeUI, renderFrontUI, renderBackUI, showCardBackUnlockPopup, renderLadderModal, renderLedger,
  syncSpeedUI, syncRoundsUI, syncSpecialArtUI, syncSfxUI, syncMusicUI, syncNamesUI
} from './ui.js';

let resetConfirmArmed = false;

/* ==================== MATCH LIFECYCLE ==================== */
function goToTitle(opts = {}) {
  stopMoneyFountain();
  clearTimers();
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
  sfx.unlock();
  for (let i = 0; i < 4; i++) {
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
  persistSettings();
  state.round = 1;
  state.humanTycoonRounds = 0;
  state.matchBonuses = emptyMatchBonuses();
  state.totalRounds = [1, 3, 5].includes(Number(settings.totalRounds)) ? Number(settings.totalRounds) : 3;
  state.prevRoles = ['commoner', 'commoner', 'commoner', 'commoner'];
  state.players = [0, 1, 2, 3].map(id => ({
    id, name: settings.names[id], color: SEAT_COLORS[id], isHuman: id === 0,
    px: null, aiDiff: null, aiStyle: 'balanced',
    hand: [], score: 0, finished: false, bankrupt: false, roundRole: 'commoner'
  }));
  document.body.className = 'mode-game';
  closeAllModals();
  navReplace('game');
  startRound();
}

function startLadderMatch(tierNum) {
  sfx.unlock();
  if (music.enabled && !music.running) music.start();
  stopMoneyFountain();
  clearTimers();
  state.fastFwd = false;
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
    hand: [], score: 0, finished: false, bankrupt: false, roundRole: 'commoner'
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
    if (!Array.isArray(saved.players) || saved.players.length !== 4 ||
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

function startRound() {
  clearTimers();
  stopMoneyFountain();
  setRevolution(false);
  state.fastFwd = false;
  state.isFirstMoveOfRound = true;
  state.tablePlay = null;
  state.trickPlays = [null, null, null, null];
  state.lastTrickRecord = null;
  state.lastAnimatedId = null;
  state.lastPlayerId = null;
  state.passed = [false, false, false, false];
  state.finishOrder = [];
  state.playedCards = [];
  state.selectedUids.clear();
  state.hintUids.clear();
  state.roundBadges = [];
  state.players.forEach(p => { p.hand = []; p.finished = false; p.bankrupt = false; p.roundRole = 'commoner'; });
  const deck = shuffle(createDeck());
  let order = [0, 1, 2, 3];
  if (state.round > 1) {
    order = ['tycoon', 'rich', 'poor', 'beggar'].map(r => state.players.findIndex((_, i) => state.prevRoles[i] === r));
  }
  deck.forEach((c, i) => state.players[order[i % 4]].hand.push(c));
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
  const ty = state.players.findIndex((_, i) => state.prevRoles[i] === 'tycoon');
  const ri = state.players.findIndex((_, i) => state.prevRoles[i] === 'rich');
  const po = state.players.findIndex((_, i) => state.prevRoles[i] === 'poor');
  const be = state.players.findIndex((_, i) => state.prevRoles[i] === 'beggar');
  const popBest = (p, n) => { p.hand.sort((a, b) => cardStr(b, false) - cardStr(a, false)); return p.hand.splice(0, n); };
  const popWorst = (p, n) => {
    const botDiff = p.aiDiff || state.difficulty;
    const botStyle = p.aiStyle || 'balanced';
    if (botDiff === 'expert' || botDiff === 'super' || botStyle !== 'balanced') return popSmartWorst(p, n, botStyle);
    p.hand.sort((a, b) => cardStr(a, false) - cardStr(b, false));
    return p.hand.splice(0, n);
  };
  const beToTy = popBest(state.players[be], 2);
  const poToRi = popBest(state.players[po], 1);
  state.players[ty].hand.push(...beToTy);
  state.players[ri].hand.push(...poToRi);

  const desc = $('exchange-desc'), cardsEl = $('exchange-cards'), okBtn = $('btn-exchange-ok');
  const myRole = state.prevRoles[0];
  const done = (tyG, riG) => {
    if (tyG) state.players[be].hand.push(...tyG);
    if (riG) state.players[po].hand.push(...riG);
    closeModal('modal-exchange');
    state.turnIdx = be;
    state.phase = 'play';
    showToast(`${state.players[be].name} (Beggar) leads Round ${state.round}!`);
    renderTable();
    saveLiveState();
    if (!state.players[be].isHuman) schedule(runAI, 820);
  };

  if (myRole === 'tycoon' || myRole === 'rich') {
    const need = myRole === 'tycoon' ? 2 : 1;
    const rec = myRole === 'tycoon' ? beToTy : poToRi;
    if (desc) desc.innerHTML = `Received: <strong>${rec.map(c => c.isJoker ? 'JOKER' : c.rank).join(', ')}</strong>. Pick <strong>${need}</strong> card${need > 1 ? 's' : ''} to send back:`;
    const picked = new Set();
    if (okBtn) okBtn.disabled = true;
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
      if (myRole === 'tycoon') done(chosen, popWorst(state.players[ri], 1));
      else done(popWorst(state.players[ty], 2), chosen);
    };
  } else {
    const tyG = popWorst(state.players[ty], 2);
    const riG = popWorst(state.players[ri], 1);
    const lost = myRole === 'beggar' ? beToTy : poToRi;
    const got = myRole === 'beggar' ? tyG : riG;
    if (desc) desc.innerHTML = `As <strong>${myRole.toUpperCase()}</strong>, you gave <strong>${lost.map(c => c.isJoker ? 'JOKER' : c.rank).join(', ')}</strong> and received <strong>${got.map(c => c.isJoker ? 'JOKER' : c.rank).join(', ')}</strong>.`;
    if (cardsEl) cardsEl.innerHTML = got.map(c => renderCard(c)).join('');
    if (okBtn) { okBtn.disabled = false; okBtn.onclick = () => done(tyG, riG); }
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
  const p = state.players[pid];
  sfx.card();
  state.isFirstMoveOfRound = false;
  state.selectedUids.clear();
  state.hintUids.clear();
  const uids = new Set(combo.cards.map(c => c.uid));
  p.hand = p.hand.filter(c => !uids.has(c.uid));
  state.playedCards.push(...combo.cards);
  const wasSingleJ = state.tablePlay && state.tablePlay.isPureJoker && state.tablePlay.count === 1;
  state.tablePlay = combo;
  state.trickPlays[pid] = combo;
  state.lastAnimatedId = pid;
  state.lastPlayerId = pid;

  let clearPile = false, clearReason = '';
  if (!state.matchBonuses) state.matchBonuses = emptyMatchBonuses();
  if (combo.isPureJoker && combo.count === 2) { clearPile = true; clearReason = 'Double Joker'; sfx.stop8(); showSpeech(pid, 'DOUBLE JOKER!'); }
  if (combo.isSingle3S && wasSingleJ) { clearPile = true; clearReason = '3♠ Reversal'; sfx.snipe(); showSpeech(pid, '3♠ SNIPE!'); if (p.isHuman) { settings.ledger.snipes++; state.matchBonuses.snipes++; } }
  if (combo.isQuad) { const onRev = !state.isRev; setRevolution(onRev); sfx.rev(); showRevolutionBanner(onRev); if (p.isHuman) { settings.ledger.revolutions++; state.matchBonuses.revolutions++; } }
  if (combo.isEight) { clearPile = true; clearReason = combo.isQuad ? 'Quad 8-Stop + Rev' : '8-Stop'; sfx.stop8(); showSpeech(pid, '8-STOP!'); if (p.isHuman) { settings.ledger.stops8++; state.matchBonuses.stops8++; } }

  if (p.hand.length === 0) {
    p.finished = true;
    state.finishOrder.push(pid);
    showSpeech(pid, 'OUT!');
    if (state.finishOrder.length === 1) {
      p.roundRole = 'tycoon';
      if (state.round > 1) {
        const defTy = state.players.findIndex((_, i) => state.prevRoles[i] === 'tycoon');
        if (defTy >= 0 && defTy !== pid && !state.players[defTy].finished) {
          const dt = state.players[defTy];
          dt.bankrupt = true;
          dt.roundRole = 'beggar';
          state.playedCards.push(...dt.hand);
          dt.hand = [];
          sfx.bankrupt();
          showSpeech(defTy, 'BANKRUPT!');
          showToast(`${dt.name} is BANKRUPT!`);
          if (p.isHuman) { settings.ledger.bankruptCaused++; state.matchBonuses.bankrupts++; }
          if (dt.isHuman) settings.ledger.bankruptSuffered++;
        }
      }
    } else if (state.finishOrder.length === 2) p.roundRole = 'rich';
    else if (state.finishOrder.length === 3) p.roundRole = 'poor';
  }

  const active = state.players.filter(pl => !pl.finished && !pl.bankrupt);
  if (active.length <= 1) {
    if (active.length === 1) {
      active[0].roundRole = state.players.some(pl => pl.bankrupt) ? 'poor' : 'beggar';
      active[0].finished = true;
      state.finishOrder.push(active[0].id);
    }
    renderTable();
    schedule(finishRound, 680);
    return;
  }
  if (clearPile) {
    renderTable();
    schedule(() => {
      recordClearedTrick(clearReason);
      state.tablePlay = null;
      state.trickPlays = [null, null, null, null];
      state.passed = [false, false, false, false];
      state.turnIdx = (!p.finished && !p.bankrupt) ? pid : nextActive(pid);
      renderTable();
      saveLiveState();
      if (!state.players[state.turnIdx].isHuman) schedule(runAI, 620);
    }, 600);
    return;
  }
  state.turnIdx = nextActive(pid);
  renderTable();
  saveLiveState();
  if (!state.players[state.turnIdx].isHuman) schedule(runAI, 680);
}

function executePass(pid) {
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
      state.trickPlays = [null, null, null, null];
      state.passed = [false, false, false, false];
      const lp = state.players[state.lastPlayerId];
      state.turnIdx = (lp && !lp.finished && !lp.bankrupt) ? lp.id : nextActive(state.lastPlayerId ?? pid);
      renderTable();
      saveLiveState();
      if (!state.players[state.turnIdx].isHuman) schedule(runAI, 580);
    }, 450);
    return;
  }
  let nx = nextActive(pid), g = 0;
  while (state.passed[nx] && g < 4) { nx = nextActive(nx); g++; }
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
    tablePlay: state.tablePlay, isRev: state.isRev, players: state.players,
    unseenJokers: unseenJokers(), playedCards: state.playedCards, prevRoles: state.prevRoles,
    aiStyle: botStyle
  });
  if (mv) executePlay(p.id, mv);
  else executePass(p.id);
}

function finishRound() {
  state.phase = 'roundEnd';
  state.fastFwd = false;
  const isFinal = state.round >= state.totalRounds;
  const rOrder = { tycoon: 0, rich: 1, poor: 2, beggar: 3 };
  const prevMyRole = state.prevRoles[0];
  state.players.forEach((p, i) => {
    p.score += ROLE_META[p.roundRole]?.pts ?? 0;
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
    bankrupt: p.bankrupt, pts: ROLE_META[p.roundRole]?.pts ?? 0, total: p.score
  }));

  let xpSummary = null;
  let ladderOutcome = null;
  if (isFinal) {
    ranked.sort((a, b) => b.total !== a.total ? b.total - a.total : rOrder[a.role] - rOrder[b.role]);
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

    const baseXp = XP_BASE_BY_PLACE[myPlaceIdx] ?? 20;
    const dMult = XP_DIFF_MULT[state.difficulty] ?? 1.0;
    const rMult = XP_ROUND_MULT[state.totalRounds] ?? 1.0;
    const perfectMult = isPerfectGame ? 1.25 : 1.0;
    const placeXp = Math.round(baseXp * dMult * rMult * perfectMult);

    const mb = state.matchBonuses || emptyMatchBonuses();
    const bonusItems = [];
    if (mb.snipes > 0) bonusItems.push({ icon: '♠', label: mb.snipes > 1 ? `3♠ Snipe ×${mb.snipes}` : '3♠ Snipe', xp: mb.snipes * XP_PLAY_BONUS.snipe });
    if (mb.revolutions > 0) bonusItems.push({ icon: '⟲', label: mb.revolutions > 1 ? `Revolution ×${mb.revolutions}` : 'Revolution', xp: mb.revolutions * XP_PLAY_BONUS.revolution });
    if (mb.stops8 > 0) {
      const cnt = Math.min(mb.stops8, XP_PLAY_BONUS.stop8MaxCount);
      bonusItems.push({ icon: '✋', label: cnt > 1 ? `8-Stop ×${cnt}` : '8-Stop', xp: cnt * XP_PLAY_BONUS.stop8 });
    }
    if (mb.bankrupts > 0) bonusItems.push({ icon: '💥', label: mb.bankrupts > 1 ? `Bankruptcy ×${mb.bankrupts}` : 'Bankruptcy', xp: mb.bankrupts * XP_PLAY_BONUS.bankrupt });
    if (mb.comebacks > 0) bonusItems.push({ icon: '🦅', label: mb.comebacks > 1 ? `Beggar→Tycoon ×${mb.comebacks}` : 'Beggar→Tycoon', xp: mb.comebacks * XP_PLAY_BONUS.comeback });
    const skillBonusXp = bonusItems.reduce((sum, b) => sum + b.xp, 0);

    const newAchievements = evaluateAchievements(settings);
    const achBonusXp = newAchievements.reduce((sum, a) => sum + a.xp, 0);

    const deltaXp = placeXp + skillBonusXp + achBonusXp;
    const prevXp = settings.profile?.xp || 0;
    const before = getLevelInfo(prevXp);
    const nextXp = Math.max(0, prevXp + deltaXp);
    const after = getLevelInfo(nextXp);
    settings.profile.xp = nextXp;
    settings.profile.bestLevel = Math.max(settings.profile.bestLevel || 1, after.level);
    xpSummary = {
      myPlaceIdx, baseXp, dMult, rMult, perfectMult, isPerfectGame, streakProtected,
      placeXp, bonusItems, skillBonusXp, newAchievements, achBonusXp,
      deltaXp, before, after, actualDelta: nextXp - prevXp
    };

    clearLiveState();
    checkLiveState();
  } else {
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
  const medals = ['🏆', '🥈', '🥉', '4.'];
  if (sList) sList.innerHTML = ranked.map((r, i) => {
    const m = ROLE_META[r.bankrupt ? 'bankrupt' : r.role] || ROLE_META.commoner;
    const rowBorder = i === 0
      ? 'var(--accent-alt)'
      : (isFinal && i === 1 ? 'rgba(203,213,225,0.68)' : 'rgba(255,255,255,0.12)');
    const rowBg = (isFinal && i === 1 && r.isHuman)
      ? 'linear-gradient(135deg, rgba(148,163,184,0.18), rgba(0,0,0,0.46))'
      : 'rgba(0,0,0,0.42)';
    const pl = state.players[r.id];
    const avHtml = r.isHuman
      ? `<span class="standings-avatar-wrap">${renderPlayerAvatar(getPlayerAvatar(), 28, { role: r.bankrupt ? 'bankrupt' : r.role })}</span>`
      : (pl && pl.px ? `<span class="standings-avatar-wrap">${makePixelAvatar(pl.px, 28)}</span>` : '');
    return `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:9px;background:${rowBg};border:1.5px solid ${rowBorder};">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;">
        <span style="font-size:15px;font-weight:800;">${medals[i]}</span>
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

  if (sXp) {
    if (isFinal && xpSummary) {
      const places = ['1st', '2nd', '3rd', '4th'];
      const lvUp = xpSummary.after.level > xpSummary.before.level;
      const prestigeUp = xpSummary.after.prestige > xpSummary.before.prestige;
      const unlockedExpertNow = xpSummary.before.level < 10 && xpSummary.after.level >= 10 && !settings.profile?.devExpertUnlocked;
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
        <div class="diamond-sub-text">SWEPT TYCOON ALL ${state.totalRounds}/${state.totalRounds} ROUNDS</div>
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
            <span style="font-size:10.5px;color:var(--muted);">• ${places[xpSummary.myPlaceIdx]} • ${state.difficulty.toUpperCase()} (${xpSummary.dMult}x) • ${state.totalRounds}R (${xpSummary.rMult}x)${xpSummary.isPerfectGame ? ' • <span style="color:#7dd3fc;font-weight:700;">◆ 1.25x</span>' : ''}</span>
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
    } else {
      sXp.style.display = 'none';
      sXp.innerHTML = '';
    }
  }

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
    syncSpeedUI();
    syncSpecialArtUI();
    syncSfxUI();
    syncMusicUI();
    syncNamesUI();
    renderXPUI();
    renderPlayerAvatarSlots();
    syncDifficultyUI();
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
    on('btn-home-avatar', 'click', openCharacterStudio);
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
        closeModal(openDismissible[openDismissible.length - 1], { fromPop: true });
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
      const openDismissible = getOpenDismissibleModals();
      if (openDismissible.length > 0) {
        closeModal(openDismissible[openDismissible.length - 1]);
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
      const p = pick3Puns();
      settings.names[1] = p[0];
      settings.names[2] = p[1];
      settings.names[3] = p[2];
      persistSettings();
      syncNamesUI();
    };
    on('btn-rand-names', 'click', doRandNames);
    on('btn-m-rand-names', 'click', doRandNames);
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
    on('btn-exit-menu', 'click', () => { saveLiveState(); goToTitle(); });
    on('btn-fast-fwd', 'click', () => { state.fastFwd = !state.fastFwd; renderTable(); });
    on('btn-play', 'click', () => {
      const me = state.players[0];
      if (state.phase !== 'play' || state.turnIdx !== 0) return;
      const c = analyzeCombo(me.hand.filter(x => state.selectedUids.has(x.uid)));
      if (c && (!(state.round === 1 && state.isFirstMoveOfRound) || c.cards.some(is3D)) && canBeat(c, state.tablePlay, state.isRev)) {
        executePlay(0, c);
      }
    });
    on('btn-pass', 'click', () => { if (state.phase === 'play' && state.turnIdx === 0 && state.tablePlay) executePass(0); });
    on('btn-clear', 'click', () => { state.selectedUids.clear(); state.hintUids.clear(); renderPlayerHand(); updateButtons(); });
    on('btn-hint', 'click', () => {
      if (state.phase !== 'play' || state.turnIdx !== 0) return;
      const mv = aiPickMove(state.players[0], 'expert', {
        round: state.round, isFirstMoveOfRound: state.isFirstMoveOfRound,
        tablePlay: state.tablePlay, isRev: state.isRev, players: state.players,
        unseenJokers: unseenJokers(), playedCards: state.playedCards, prevRoles: state.prevRoles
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
    on('btn-title-rules', 'click', () => openModal('modal-rules'));
    on('btn-open-rules', 'click', () => openModal('modal-rules'));
    on('btn-close-rules', 'click', () => closeModal('modal-rules'));
    on('btn-last-trick', 'click', () => {
      const el = $('last-trick-body');
      if (el) {
        el.innerHTML = !state.lastTrickRecord
          ? 'No trick has cleared yet this round.'
          : `<div style="margin-bottom:6px;color:var(--accent-alt);font-weight:700;">Ended by: ${state.lastTrickRecord.reason}</div>` +
            state.lastTrickRecord.plays.map(pl => `<div style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.1);"><strong>${pl.name}:</strong> ${pl.label}</div>`).join('');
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
      settings.profile = {
        xp: 0,
        bestLevel: 1,
        devExpertUnlocked: settings.profile?.devExpertUnlocked || false,
        devBacksUnlocked: settings.profile?.devBacksUnlocked || false,
        devAvatarUnlocked: settings.profile?.devAvatarUnlocked || false,
        achievements: [],
        equippedBadge: null,
        avatar: settings.profile?.avatar
      };
      getPlayerAvatar();
      initCharacterStudioDraft();
      persistSettings();
      resetConfirmArmed = false;
      if (rm) rm.style.display = 'none';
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
      const nextNames = [];
      for (let i = 0; i < 4; i++) {
        const el = $(`m-name-${i}`);
        const check = validatePlayerName(el ? el.value : '', i === 0 ? 16 : 18);
        if (!check.ok) {
          showToast(`⚠ ${check.reason}`, 2400);
          if (el) el.focus();
          return;
        }
        nextNames.push(check.cleaned);
      }
      for (let i = 0; i < 4; i++) {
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
    window.addEventListener('resize', () => { if (state.players.length) layoutPlayerHand(); });
    window.addEventListener('orientationchange', () => setTimeout(() => { if (state.players.length) layoutPlayerHand(); }, 120));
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
