import { rankStr, cardStr, is3S, getLegalMoves } from './rules.js';

/* ==================== AI ENGINE (EXPERT + UPGRADED SUPER HARD) ==================== */
export function isBossPlay(move, hand, playedCards, isRev) {
  if (!move) return false;
  if (move.isEight || (move.isPureJoker && move.count === 2)) return true;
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
  const str = rankStr(move.effectiveBaseVal, isRev);
  return str === 12;
}

export function findWinningChain(hand, tp, rev, must3D, playedCards, depth = 3, exactCounting = true) {
  const moves = getLegalMoves(hand, tp, rev, must3D);
  if (!moves.length) return null;
  const immediate = moves.find(m => m.count === hand.length);
  if (immediate) return immediate;
  if (depth <= 1) return null;
  for (const m of moves) {
    const nextRev = m.isQuad ? !rev : rev;
    const keepsLead = exactCounting
      ? (m.isEight || (m.isPureJoker && m.count === 2) ||
        (m.isSingle3S && tp && tp.isPureJoker && tp.count === 1) ||
        isBossPlay(m, hand, playedCards, nextRev))
      : isLikelyLeadKeeper(m, tp, nextRev, playedCards);
    if (!keepsLead) continue;
    const used = new Set(m.cards.map(c => c.uid));
    const remHand = hand.filter(c => !used.has(c.uid));
    const nextPlayed = playedCards ? playedCards.concat(m.cards) : m.cards;
    if (findWinningChain(remHand, null, nextRev, false, nextPlayed, depth - 1, exactCounting)) return m;
  }
  return null;
}

export function popSmartWorst(p, n) {
  const out = [];
  for (let k = 0; k < n && p.hand.length > 0; k++) {
    const grp = new Map();
    for (const c of p.hand) if (!c.isJoker) grp.set(c.baseVal, (grp.get(c.baseVal) || 0) + 1);
    let bestIdx = 0;
    let lowestVal = Infinity;
    p.hand.forEach((c, idx) => {
      let val = cardStr(c, false) * 10;
      if (c.isJoker) val += 500;
      if (is3S(c)) val += 140;
      if (!c.isJoker && c.baseVal === 5) val += 120;
      if (!c.isJoker && (grp.get(c.baseVal) || 1) > 1) val += (grp.get(c.baseVal) - 1) * 45;
      if (val < lowestVal) {
        lowestVal = val;
        bestIdx = idx;
      }
    });
    out.push(p.hand.splice(bestIdx, 1)[0]);
  }
  return out;
}

export function aiPickMove(p, diff, st) {
  const must3D = st.round === 1 && st.isFirstMoveOfRound;
  const moves = getLegalMoves(p.hand, st.tablePlay, st.isRev, must3D);
  if (!moves.length) return null;
  const win = moves.find(m => m.count === p.hand.length);
  if (win) return win;

  if (diff === 'expert') {
    const played = st.playedCards || [];
    if (p.hand.length <= 6) {
      const chain = findWinningChain(p.hand, st.tablePlay, st.isRev, must3D, played, p.hand.length <= 4 ? 3 : 2, true);
      if (chain) return chain;
    }
    const isLead = !st.tablePlay;
    const grp = new Map();
    for (const c of p.hand) if (!c.isJoker) grp.set(c.baseVal, (grp.get(c.baseVal) || 0) + 1);
    const activeOpps = (st.players || []).filter(pl => pl.id !== p.id && !pl.finished && !pl.bankrupt);
    const minOppCards = activeOpps.length ? Math.min(...activeOpps.map(pl => pl.hand.length)) : 13;
    const danger = minOppCards <= 3;
    const critical = minOppCards <= 2;
    const prevRoles = st.prevRoles || [];
    const isDefTycoon = st.round > 1 && prevRoles[p.id] === 'tycoon';
    const oppDefTycoonActive = st.round > 1 && activeOpps.some(pl => prevRoles[pl.id] === 'tycoon');
    const huntBankrupt = oppDefTycoonActive && p.hand.length <= 6;

    const scored = moves.map(m => {
      const str = rankStr(m.effectiveBaseVal, st.isRev);
      const used = new Set(m.cards.map(c => c.uid));
      const remHand = p.hand.filter(c => !used.has(c.uid));
      const nextRev = m.isQuad ? !st.isRev : st.isRev;
      const boss = isBossPlay(m, p.hand, played, nextRev);
      const nonJ = m.cards.filter(c => !c.isJoker).length;
      let s = -str * 4.8 + m.count * 8.5;

      if (!m.isPureJoker && grp.get(m.effectiveBaseVal) > nonJ) s -= (critical ? 12 : 30);
      if (m.cards.some(c => c.isJoker) && !m.isPureJoker) s -= (critical ? 10 : 32);
      if (m.isPureJoker) s -= (isLead && p.hand.length > 4 ? 34 : (critical ? 4 : 22));

      if (boss && !m.isEight) s += (p.hand.length <= 5 || critical || huntBankrupt) ? 28 : (isLead ? -8 : 10);
      if (m.isEight) s += (p.hand.length <= 5 || critical || isDefTycoon) ? 32 : (danger ? 22 : 10);

      if (m.isSingle3S && st.tablePlay?.isPureJoker && st.tablePlay?.count === 1) s += 80;
      else if (m.isSingle3S && st.unseenJokers > 0) s -= 48;

      if (m.isQuad) {
        const curStr = evalHandStrength(remHand, st.isRev);
        const flipStr = evalHandStrength(remHand, !st.isRev);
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

      return { m, s, boss };
    });

    scored.sort((a, b) => b.s - a.s);
    const best = scored[0];
    if (!isLead && !critical && !huntBankrupt) {
      if (!danger && best.s < -28) return null;
      if (danger && best.s < -48) return null;
    }
    return best.m;
  }

  if (diff === 'super') {
    const played = st.playedCards || [];
    if (p.hand.length <= 5) {
      const chain = findWinningChain(p.hand, st.tablePlay, st.isRev, must3D, played, 2, false);
      if (chain) return chain;
    }
    const isLead = !st.tablePlay;
    const grp = new Map();
    for (const c of p.hand) if (!c.isJoker) grp.set(c.baseVal, (grp.get(c.baseVal) || 0) + 1);
    const activeOpps = (st.players || []).filter(pl => pl.id !== p.id && !pl.finished && !pl.bankrupt);
    const minOppCards = activeOpps.length ? Math.min(...activeOpps.map(pl => pl.hand.length)) : 13;
    const critical = minOppCards <= 2;
    const prevRoles = st.prevRoles || [];
    const isDefTycoon = st.round > 1 && prevRoles[p.id] === 'tycoon';
    const oppDefTycoonActive = st.round > 1 && activeOpps.some(pl => prevRoles[pl.id] === 'tycoon');
    const huntBankrupt = oppDefTycoonActive && p.hand.length <= 5;

    const scored = moves.map(m => {
      const str = rankStr(m.effectiveBaseVal, st.isRev);
      const used = new Set(m.cards.map(c => c.uid));
      const remHand = p.hand.filter(c => !used.has(c.uid));
      const nonJ = m.cards.filter(c => !c.isJoker).length;
      const leadKeep = isLikelyLeadKeeper(m, st.tablePlay, m.isQuad ? !st.isRev : st.isRev, played);
      let s = -str * 4.5 + m.count * 7.2;

      if (!m.isPureJoker && grp.get(m.effectiveBaseVal) > nonJ) s -= (critical ? 14 : 26);
      if (m.cards.some(c => c.isJoker) && !m.isPureJoker) s -= (critical ? 12 : 28);
      if (m.isPureJoker) s -= (isLead && p.hand.length > 3 ? 28 : (critical ? 6 : 18));

      if (m.isEight) s += (p.hand.length <= 4 || critical || isDefTycoon) ? 28 : 14;
      if (m.isSingle3S && st.tablePlay?.isPureJoker && st.tablePlay?.count === 1) s += 70;
      else if (m.isSingle3S && st.unseenJokers > 0) s -= 42;

      if (m.isQuad) {
        const diffStr = evalHandStrength(remHand, !st.isRev) - evalHandStrength(remHand, st.isRev);
        if (m.isEight) s += 20 + Math.max(-8, diffStr * 0.4);
        else if (diffStr > 4) s += 18 + diffStr * 0.5;
        else if (diffStr < -8) s -= 24;
        else s += 6;
      }

      if (critical && !isLead && (leadKeep || str >= 11)) s += 20;
      if ((isDefTycoon && critical) || huntBankrupt) s += (leadKeep || m.count >= 2 ? 12 : 4);

      return { m, s };
    });

    scored.sort((a, b) => b.s - a.s);
    const best = scored[0];
    if (!isLead && !critical && !huntBankrupt && best.s < -36) return null;
    return best.m;
  }

  const isLead = !st.tablePlay;
  const grp = new Map();
  for (const c of p.hand) if (!c.isJoker) grp.set(c.baseVal, (grp.get(c.baseVal) || 0) + 1);
  const scored = moves.map(m => {
    const str = rankStr(m.effectiveBaseVal, st.isRev);
    if (diff === 'easy') return { m, s: -str * 3 + Math.random() * 14 + (m.count > 1 ? 2 : 0) };
    let s = -str * 4.5 + m.count * 6.5;
    const nonJ = m.cards.filter(c => !c.isJoker).length;
    if (!m.isPureJoker && grp.get(m.effectiveBaseVal) > nonJ) s -= (diff === 'medium' ? 14 : 26);
    if (m.cards.some(c => c.isJoker) && !m.isPureJoker) s -= (diff === 'medium' ? 16 : 30);
    if (m.isPureJoker) s -= (isLead && p.hand.length > 3 ? 28 : 20);
    if (m.isEight) s += (p.hand.length <= 4 ? 26 : 12);
    if (m.isSingle3S && st.unseenJokers > 0) s -= 24;
    if (m.isQuad) s += 16;
    return { m, s };
  });
  scored.sort((a, b) => b.s - a.s);
  const best = scored[0];
  if (!isLead) {
    if (diff === 'easy' && Math.random() < 0.14) return null;
    if (diff === 'hard' && best.s < -36) return null;
    if (diff === 'medium' && best.s < -42) return null;
  }
  return best.m;
}
