import { rankStr, cardStr, is3S, getLegalMoves, isFoulFinish, computeNextSuitLock } from './rules.js';

/* ==================== AI ENGINE (EXPERT + UPGRADED SUPER HARD) ==================== */
export function isBossPlay(move, hand, playedCards, isRev) {
  if (!move) return false;
  if (move.isEight || (move.isPureJoker && move.count === 2)) return true;
  if (move.isSequence) {
    return isRev ? move.seqLow === 0 : move.seqHigh === 12;
  }
  const seenRank = new Array(13).fill(0);
  let seenJokers = 0;
  let seen3S = false;
  const countCard = (c) => {
    if (c.isJoker) seenJokers++;
    else {
      seenRank[c.baseVal]++;
      if (is3S(c)) seen3S = true;
    }
  };
  (playedCards || []).forEach(countCard);
  (hand || []).forEach(countCard);
  const unseenJ = Math.max(0, 2 - seenJokers);
  if (move.isPureJoker && move.count === 1) return seen3S;
  if (move.count <= 2 && unseenJ >= move.count) return false;
  const myStr = rankStr(move.effectiveBaseVal, isRev);
  for (let bv = 0; bv < 13; bv++) {
    if (rankStr(bv, isRev) > myStr) {
      const rem = Math.max(0, 4 - seenRank[bv]);
      if (rem >= 1 && rem + unseenJ >= move.count) return false;
    }
  }
  return true;
}

export function evalHandStrength(cards, isRev) {
  if (!cards.length) return 100;
  const grp = new Map();
  let score = 0;
  for (const c of cards) {
    if (c.isJoker) score += 16;
    else {
      score += rankStr(c.baseVal, isRev) * 1.4;
      grp.set(c.baseVal, (grp.get(c.baseVal) || 0) + 1);
    }
  }
  for (const [, cnt] of grp.entries()) {
    if (cnt === 2) score += 6;
    else if (cnt === 3) score += 13;
    else if (cnt === 4) score += 20;
  }
  return score;
}

export function isLikelyLeadKeeper(move, tp, isRev, playedCards) {
  if (!move) return false;
  if (move.isEight || (move.isPureJoker && move.count === 2)) return true;
  if (move.isSingle3S && tp && tp.isPureJoker && tp.count === 1) return true;
  if (move.isPureJoker && move.count === 1) {
    return (playedCards || []).some(is3S);
  }
  if (move.isSequence) {
    return isRev ? move.seqLow === 0 : move.seqHigh === 12;
  }
  const str = rankStr(move.effectiveBaseVal, isRev);
  return str === 12;
}

export function findWinningChain(hand, tp, rev, must3D, playedCards, depth = 3, exactCounting = true, opts = {}) {
  const hr = opts.houseRules || {};
  const suitLock = opts.suitLock || null;
  const moves = getLegalMoves(hand, tp, rev, must3D, { houseRules: hr, suitLock });
  if (!moves.length) return null;
  const immediate = moves.find(m => m.count === hand.length && !isFoulFinish(m, rev, hr));
  if (immediate) return immediate;
  if (depth <= 1) return null;
  for (const m of moves) {
    if (m.count === hand.length) continue;
    const baseRev = opts.baseRev !== undefined ? opts.baseRev : rev;
    const nextBaseRev = m.isQuad ? !baseRev : baseRev;
    const nextEffRev = (hr.elevenBack && m.isJack && !m.isQuad) ? !nextBaseRev : nextBaseRev;
    const keepsLead = exactCounting
      ? (m.isEight || (m.isPureJoker && m.count === 2) ||
        (m.isSingle3S && tp && tp.isPureJoker && tp.count === 1) ||
        isBossPlay(m, hand, playedCards, nextEffRev))
      : isLikelyLeadKeeper(m, tp, nextEffRev, playedCards);
    if (!keepsLead) continue;
    const used = new Set(m.cards.map(c => c.uid));
    const remHand = hand.filter(c => !used.has(c.uid));
    const nextPlayed = playedCards ? playedCards.concat(m.cards) : m.cards;
    // After keeping lead, pile clears so 11-Back and Suit Lock both reset
    if (findWinningChain(remHand, null, nextBaseRev, false, nextPlayed, depth - 1, exactCounting, { houseRules: hr, suitLock: null, baseRev: nextBaseRev })) return m;
  }
  return null;
}

export function popSmartWorst(p, n, style = 'balanced') {
  const out = [];
  for (let k = 0; k < n && p.hand.length > 0; k++) {
    const grp = new Map();
    let jokers = 0;
    for (const c of p.hand) {
      if (c.isJoker) jokers++;
      else grp.set(c.baseVal, (grp.get(c.baseVal) || 0) + 1);
    }
    const hasRevPotential = style === 'revolution' && (
      Array.from(grp.values()).some(cnt => cnt >= 4 || (cnt >= 3 && jokers >= 1))
    );
    let bestIdx = 0;
    let lowestVal = Infinity;
    p.hand.forEach((c, idx) => {
      let val = cardStr(c, false) * 10;
      if (c.isJoker) val += 500;
      if (is3S(c)) val += (style === 'hunter' ? 210 : 140);
      if (!c.isJoker && c.baseVal === 5) val += (style === 'blitz' || style === 'control' ? 165 : 120);
      if (!c.isJoker && (grp.get(c.baseVal) || 1) > 1) {
        const mult = (style === 'blitz' || style === 'revolution') ? 70 : 45;
        val += (grp.get(c.baseVal) - 1) * mult;
      }
      if (style === 'control' && !c.isJoker && c.baseVal >= 11) val += 55;
      if (hasRevPotential && !c.isJoker && c.baseVal <= 2) val += 130;
      if (val < lowestVal) {
        lowestVal = val;
        bestIdx = idx;
      }
    });
    out.push(p.hand.splice(bestIdx, 1)[0]);
  }
  return out;
}

function hasQuadPotential(hand, grp) {
  let jokers = 0;
  for (const c of hand) if (c.isJoker) jokers++;
  for (const cnt of grp.values()) {
    if (cnt >= 4 || (cnt >= 3 && jokers >= 1) || (cnt >= 2 && jokers >= 2)) return true;
  }
  return false;
}

function applyStyleDelta(style, ctx) {
  if (!style || style === 'balanced') return 0;
  const { m, str, handLen, remHand, grp, nonJ, isLead, isRev, boss, danger, critical,
    minOppCards, oppDefTycoonActive, unseenJokers, tablePlay, revPotential } = ctx;
  let d = 0;

  if (style === 'blitz') {
    if (m.count === 2) d += 11;
    else if (m.count === 3) d += 18;
    else if (m.count >= 4) d += 14;
    if (isLead && m.count >= 2) d += 8;
    if (m.cards.some(c => c.isJoker) && !m.isPureJoker && m.count >= 2) d += 16;
    if (m.isEight && handLen > 4) d += 14;
    if (!isLead && str >= 10 && handLen <= 9) d += 6;
  } else if (style === 'control') {
    const early = handLen > 6 && !critical && !danger;
    if (early) {
      if (str >= 11 && !m.isEight) d -= 16;
      if (m.isPureJoker) d -= 22;
      if (m.isEight) d -= 14;
      if (m.isSingle3S && unseenJokers > 0) d -= 16;
      if (!m.isPureJoker && grp.get(m.effectiveBaseVal) > nonJ) d -= 14;
      if (isLead && str <= 5) d += 8;
    } else {
      if (boss || m.isEight) d += 16;
      if (m.isPureJoker && (critical || handLen <= 5)) d += 14;
    }
  } else if (style === 'revolution') {
    if (m.isQuad) {
      const diffStr = evalHandStrength(remHand, !isRev) - evalHandStrength(remHand, isRev);
      if (!isRev && diffStr > -5) d += 34;
      else if (isRev && diffStr > 6) d += 28;
      else d += 10;
    } else if (revPotential) {
      if (!m.isPureJoker && grp.get(m.effectiveBaseVal) >= 3 && m.count < 4) d -= 32;
      if (m.cards.some(c => c.isJoker)) d -= 26;
      if (!isRev && !m.isPureJoker && m.effectiveBaseVal <= 2 && handLen > 5) d -= 18;
    } else if (!isRev && !m.isPureJoker && grp.get(m.effectiveBaseVal) >= 3 && nonJ < 3) {
      d -= 20;
    }
    if (isRev && (boss || m.count >= 2)) d += 10;
  } else if (style === 'hunter') {
    const hDanger = minOppCards <= 4;
    const hCritical = minOppCards <= 3;
    const hBankrupt = oppDefTycoonActive && handLen <= 9;
    if (m.isSingle3S && tablePlay?.isPureJoker && tablePlay?.count === 1) d += 40;
    else if (m.isSingle3S && unseenJokers > 0) d -= 28;
    if (hBankrupt) {
      d += m.count * 6;
      if (boss || m.isEight) d += 14;
    }
    if (!isLead && hCritical && (boss || m.isEight || str >= 10)) d += 18;
    else if (!isLead && hDanger && (boss || m.isEight)) d += 10;
  }
  return d;
}

function evalHouseRuleMoveBonus(m, remHand, effectiveRev, st, hr, activeOppCount, danger, critical) {
  let b = 0;
  // 1. Foul Finish: avoid trapping yourself with a single foul finisher card left
  if (hr.foulFinish && remHand.length === 1) {
    const last = remHand[0];
    const nextEffRev = m.isQuad ? !effectiveRev : ((hr.elevenBack && m.isJack) ? !effectiveRev : effectiveRev);
    const topBv = nextEffRev ? 0 : 12;
    if (last.isJoker || last.baseVal === 5 || last.baseVal === topBv) {
      b -= 48;
    }
  }
  // 2. Sequences: reward shedding 3+ card runs cleanly
  if (m.isSequence) {
    b += 10 + m.count * 3;
  }
  // 3. 11-Back: evaluate temporary polarity flip for remaining hand
  if (hr.elevenBack && m.isJack && !m.isQuad && !m.isEight) {
    const flipGain = evalHandStrength(remHand, !effectiveRev) - evalHandStrength(remHand, effectiveRev);
    b += Math.max(-14, Math.min(20, flipGain * 0.45));
  }
  // 4. 5-Skip: reward skipping opponents (especially clearing pile or disrupting danger)
  if (hr.fiveSkip && m.isFive && !m.isEight) {
    const skips = m.fiveCount || 1;
    b += skips * 8;
    if (activeOppCount > 0 && skips >= activeOppCount) b += 22; // skips everyone -> clears pile!
    else if (danger || critical) b += 10;
  }
  // 5. Suit Lock: reward locking into a suit the AI holds multiples of
  if (hr.suitLock && !st.suitLock && st.tablePlay) {
    const nextLock = computeNextSuitLock(m, st.tablePlay, null);
    if (nextLock && nextLock.length) {
      const lockSet = new Set(nextLock);
      const matchingRem = remHand.filter(c => !c.isJoker && lockSet.has(c.suit)).length;
      b += matchingRem >= 2 ? 12 : (matchingRem === 1 ? 4 : -5);
    }
  }
  return b;
}

export function aiPickMove(p, diff, st) {
  const style = st.aiStyle || p.aiStyle || 'balanced';
  const hr = st.houseRules || {};
  const suitLock = st.suitLock || null;
  const effectiveRev = !!(st.isRev !== !!st.is11Back);
  const must3D = st.round === 1 && st.isFirstMoveOfRound;
  const allMoves = getLegalMoves(p.hand, st.tablePlay, effectiveRev, must3D, { houseRules: hr, suitLock });
  if (!allMoves.length) return null;

  // Prefer immediate clean (non-foul) win
  const cleanWin = allMoves.find(m => m.count === p.hand.length && !isFoulFinish(m, effectiveRev, hr));
  if (cleanWin) return cleanWin;

  const isLead = !st.tablePlay;
  // Filter out Foul Finish moves unless forced on a lead with no other legal move
  let moves = hr.foulFinish
    ? allMoves.filter(m => m.count < p.hand.length || !isFoulFinish(m, effectiveRev, hr))
    : allMoves;
  if (!moves.length) {
    return isLead ? allMoves[0] : null;
  }

  const grp = new Map();
  for (const c of p.hand) if (!c.isJoker) grp.set(c.baseVal, (grp.get(c.baseVal) || 0) + 1);
  const activeOpps = (st.players || []).filter(pl => pl.id !== p.id && !pl.finished && !pl.bankrupt);
  const minOppCards = activeOpps.length ? Math.min(...activeOpps.map(pl => pl.hand.length)) : 13;
  const danger = minOppCards <= (style === 'hunter' ? 4 : 3);
  const critical = minOppCards <= (style === 'hunter' ? 3 : 2);
  const prevRoles = st.prevRoles || [];
  const isDefTycoon = st.round > 1 && prevRoles[p.id] === 'tycoon';
  const oppDefTycoonActive = st.round > 1 && activeOpps.some(pl => prevRoles[pl.id] === 'tycoon');
  const revPotential = style === 'revolution' && hasQuadPotential(p.hand, grp);

  if (diff === 'expert') {
    const played = st.playedCards || [];
    if (p.hand.length <= 6) {
      const chain = findWinningChain(
        p.hand, st.tablePlay, effectiveRev, must3D, played,
        p.hand.length <= 4 ? 3 : 2, true,
        { houseRules: hr, suitLock, baseRev: !!st.isRev }
      );
      if (chain) return chain;
    }
    const huntBankrupt = oppDefTycoonActive && p.hand.length <= (style === 'hunter' ? 9 : 6);

    const scored = moves.map(m => {
      const str = rankStr(m.effectiveBaseVal, effectiveRev);
      const used = new Set(m.cards.map(c => c.uid));
      const remHand = p.hand.filter(c => !used.has(c.uid));
      const nextRev = m.isQuad ? !effectiveRev : effectiveRev;
      const boss = isBossPlay(m, p.hand, played, nextRev);
      const nonJ = m.cards.filter(c => !c.isJoker).length;
      let s = -str * 4.8 + m.count * 8.5;

      if (!m.isPureJoker && !m.isSequence && grp.get(m.effectiveBaseVal) > nonJ) s -= (critical ? 12 : 30);
      if (m.cards.some(c => c.isJoker) && !m.isPureJoker) s -= (critical ? 10 : 32);
      if (m.isPureJoker) s -= (isLead && p.hand.length > 4 ? 34 : (critical ? 4 : 22));

      if (boss && !m.isEight) s += (p.hand.length <= 5 || critical || huntBankrupt) ? 28 : (isLead ? -8 : 10);
      if (m.isEight) s += (p.hand.length <= 5 || critical || isDefTycoon) ? 32 : (danger ? 22 : 10);

      if (m.isSingle3S && st.tablePlay?.isPureJoker && st.tablePlay?.count === 1) s += 80;
      else if (m.isSingle3S && st.unseenJokers > 0) s -= 48;

      if (m.isQuad) {
        const curStr = evalHandStrength(remHand, effectiveRev);
        const flipStr = evalHandStrength(remHand, !effectiveRev);
        const diffStr = flipStr - curStr;
        if (m.isEight) s += 26 + Math.max(-10, diffStr * 0.5);
        else if (diffStr > 6) s += 24 + diffStr * 0.8;
        else if (diffStr < -6) s -= 34 - diffStr * 0.5;
        else s += 4;
      }

      if (critical && !isLead) {
        if (boss || m.isEight || str >= 11) s += 26;
      } else if (danger && !isLead) {
        if (boss || m.isEight) s += 14;
      }
      if (isDefTycoon && danger) s += (boss || m.isEight ? 16 : 6);
      if (huntBankrupt && (boss || m.isEight || m.count >= 2)) s += 16;

      s += evalHouseRuleMoveBonus(m, remHand, effectiveRev, st, hr, activeOpps.length, danger, critical);
      s += applyStyleDelta(style, {
        m, str, handLen: p.hand.length, remHand, grp, nonJ, isLead, isRev: effectiveRev, boss,
        danger, critical, minOppCards, oppDefTycoonActive, unseenJokers: st.unseenJokers,
        tablePlay: st.tablePlay, revPotential
      });

      return { m, s, boss };
    });

    scored.sort((a, b) => b.s - a.s);
    const best = scored[0];
    if (!isLead && !critical && !huntBankrupt) {
      let normCut = -28, dangerCut = -48;
      if (style === 'blitz') { normCut -= 18; dangerCut -= 16; }
      else if (style === 'control' && p.hand.length > 6) { normCut += 15; dangerCut += 10; }
      else if (style === 'revolution' && effectiveRev) { normCut -= 10; }
      else if (style === 'hunter') { normCut -= 8; }
      if (!danger && best.s < normCut) return null;
      if (danger && best.s < dangerCut) return null;
    }
    return best.m;
  }

  if (diff === 'super') {
    const played = st.playedCards || [];
    if (p.hand.length <= 5) {
      const chain = findWinningChain(
        p.hand, st.tablePlay, effectiveRev, must3D, played, 2, false,
        { houseRules: hr, suitLock, baseRev: !!st.isRev }
      );
      if (chain) return chain;
    }
    const huntBankrupt = oppDefTycoonActive && p.hand.length <= (style === 'hunter' ? 8 : 5);

    const scored = moves.map(m => {
      const str = rankStr(m.effectiveBaseVal, effectiveRev);
      const used = new Set(m.cards.map(c => c.uid));
      const remHand = p.hand.filter(c => !used.has(c.uid));
      const nonJ = m.cards.filter(c => !c.isJoker).length;
      const leadKeep = isLikelyLeadKeeper(m, st.tablePlay, m.isQuad ? !effectiveRev : effectiveRev, played);
      let s = -str * 4.5 + m.count * 7.2;

      if (!m.isPureJoker && !m.isSequence && grp.get(m.effectiveBaseVal) > nonJ) s -= (critical ? 14 : 26);
      if (m.cards.some(c => c.isJoker) && !m.isPureJoker) s -= (critical ? 12 : 28);
      if (m.isPureJoker) s -= (isLead && p.hand.length > 3 ? 28 : (critical ? 6 : 18));

      if (m.isEight) s += (p.hand.length <= 4 || critical || isDefTycoon) ? 28 : 14;
      if (m.isSingle3S && st.tablePlay?.isPureJoker && st.tablePlay?.count === 1) s += 70;
      else if (m.isSingle3S && st.unseenJokers > 0) s -= 42;

      if (m.isQuad) {
        const diffStr = evalHandStrength(remHand, !effectiveRev) - evalHandStrength(remHand, effectiveRev);
        if (m.isEight) s += 20 + Math.max(-8, diffStr * 0.4);
        else if (diffStr > 4) s += 18 + diffStr * 0.5;
        else if (diffStr < -8) s -= 24;
        else s += 6;
      }

      if (critical && !isLead && (leadKeep || str >= 11)) s += 20;
      if ((isDefTycoon && critical) || huntBankrupt) s += (leadKeep || m.count >= 2 ? 12 : 4);

      s += evalHouseRuleMoveBonus(m, remHand, effectiveRev, st, hr, activeOpps.length, danger, critical);
      s += applyStyleDelta(style, {
        m, str, handLen: p.hand.length, remHand, grp, nonJ, isLead, isRev: effectiveRev, boss: leadKeep,
        danger, critical, minOppCards, oppDefTycoonActive, unseenJokers: st.unseenJokers,
        tablePlay: st.tablePlay, revPotential
      });

      return { m, s };
    });

    scored.sort((a, b) => b.s - a.s);
    const best = scored[0];
    let cut = -36;
    if (style === 'blitz') cut -= 18;
    else if (style === 'control' && p.hand.length > 6) cut += 16;
    if (!isLead && !critical && !huntBankrupt && best.s < cut) return null;
    return best.m;
  }

  const played = st.playedCards || [];
  const scored = moves.map(m => {
    const str = rankStr(m.effectiveBaseVal, effectiveRev);
    if (diff === 'easy') return { m, s: -str * 3 + Math.random() * 14 + (m.count > 1 ? 2 : 0) };
    let s = -str * 4.5 + m.count * 6.5;
    const used = new Set(m.cards.map(c => c.uid));
    const remHand = p.hand.filter(c => !used.has(c.uid));
    const nonJ = m.cards.filter(c => !c.isJoker).length;
    if (!m.isPureJoker && !m.isSequence && grp.get(m.effectiveBaseVal) > nonJ) s -= (diff === 'medium' ? 14 : 26);
    if (m.cards.some(c => c.isJoker) && !m.isPureJoker) s -= (diff === 'medium' ? 16 : 30);
    if (m.isPureJoker) s -= (isLead && p.hand.length > 3 ? 28 : 20);
    if (m.isEight) s += (p.hand.length <= 4 ? 26 : 12);
    if (m.isSingle3S && st.tablePlay?.isPureJoker && st.tablePlay?.count === 1) s += 60;
    else if (m.isSingle3S && st.unseenJokers > 0) s -= 24;
    if (m.isQuad) s += 16;

    s += evalHouseRuleMoveBonus(m, remHand, effectiveRev, st, hr, activeOpps.length, danger, critical);
    if (style !== 'balanced') {
      const leadKeep = isLikelyLeadKeeper(m, st.tablePlay, m.isQuad ? !effectiveRev : effectiveRev, played);
      s += applyStyleDelta(style, {
        m, str, handLen: p.hand.length, remHand, grp, nonJ, isLead, isRev: effectiveRev, boss: leadKeep,
        danger, critical, minOppCards, oppDefTycoonActive, unseenJokers: st.unseenJokers,
        tablePlay: st.tablePlay, revPotential
      });
    }
    return { m, s };
  });
  scored.sort((a, b) => b.s - a.s);
  const best = scored[0];
  if (!isLead) {
    if (diff === 'easy' && Math.random() < 0.14) return null;
    let cut = diff === 'hard' ? -36 : -42;
    if (style === 'blitz') cut -= 18;
    else if (style === 'control' && p.hand.length > 6 && !critical) cut += 18;
    else if (style === 'hunter' && danger) cut -= 14;
    if (best.s < cut) return null;
  }
  return best.m;
}
