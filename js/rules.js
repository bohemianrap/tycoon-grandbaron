import { RANKS, SUITS } from './config.js';

/* ==================== DECK & EXACT TYCOON RULES ==================== */
export function createDeck() {
  const d = [];
  let uid = 1;
  for (let r = 0; r < RANKS.length; r++) {
    for (const s of SUITS) {
      d.push({ uid: uid++, rank: RANKS[r], baseVal: r, suit: s.key, isJoker: false });
    }
  }
  d.push({ uid: uid++, rank: 'JOKER', baseVal: 13, suit: 'JR', isJoker: true, jVar: 0 });
  d.push({ uid: uid++, rank: 'JOKER', baseVal: 13, suit: 'JB', isJoker: true, jVar: 1 });
  return d;
}

export function shuffle(a) {
  const c = a.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

export function rankStr(bv, rev) {
  return bv === 13 ? 13 : (rev ? 12 - bv : bv);
}

export function cardStr(c, rev) {
  return c.isJoker ? 13 : rankStr(c.baseVal, rev);
}

export function is3S(c) {
  return !c.isJoker && c.baseVal === 0 && c.suit === 'S';
}

export function is3D(c) {
  return !c.isJoker && c.baseVal === 0 && c.suit === 'D';
}

export const SUIT_SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };

function analyzeSequence(cards, opts = {}) {
  const len = cards.length;
  if (len < 3) return null;
  const nonJ = cards.filter(c => !c.isJoker);
  const jokers = cards.filter(c => c.isJoker);
  if (!nonJ.length) return null;
  const seqSuit = nonJ[0].suit;
  if (!nonJ.every(c => c.suit === seqSuit)) return null;

  const sortedNonJ = nonJ.slice().sort((a, b) => a.baseVal - b.baseVal);
  for (let i = 1; i < sortedNonJ.length; i++) {
    if (sortedNonJ[i].baseVal === sortedNonJ[i - 1].baseVal) return null;
  }

  const minV = sortedNonJ[0].baseVal;
  const maxV = sortedNonJ[sortedNonJ.length - 1].baseVal;
  const span = maxV - minV + 1;
  const internalGaps = span - sortedNonJ.length;
  if (internalGaps > jokers.length) return null;
  const extraJ = jokers.length - internalGaps;

  const minLow = Math.max(0, minV - extraJ);
  const maxLow = Math.min(13 - len, minV);
  if (minLow > maxLow) return null;

  const tp = opts.tablePlay || null;
  const rev = !!opts.rev;
  let chosenLow = rev ? minLow : maxLow;

  if (tp && tp.isSequence && tp.count === len) {
    const winningLows = [];
    for (let low = minLow; low <= maxLow; low++) {
      if (rev ? (low < tp.seqLow) : (low > tp.seqLow)) winningLows.push(low);
    }
    if (winningLows.length > 0) {
      chosenLow = rev ? winningLows[winningLows.length - 1] : winningLows[0];
    }
  }

  const seqLow = chosenLow;
  const seqHigh = seqLow + len - 1;

  // Arrange cards in sequence order with Jokers placed in missing rank slots
  const byBv = new Map(sortedNonJ.map(c => [c.baseVal, c]));
  const ordered = [];
  let jIdx = 0;
  for (let bv = seqLow; bv <= seqHigh; bv++) {
    if (byBv.has(bv)) ordered.push(byBv.get(bv));
    else if (jIdx < jokers.length) ordered.push(jokers[jIdx++]);
  }

  const hasEight = seqLow <= 5 && seqHigh >= 5;
  const hasJack = seqLow <= 8 && seqHigh >= 8;
  const hasFive = seqLow <= 2 && seqHigh >= 2;

  return {
    cards: ordered,
    count: len,
    isPureJoker: false,
    isSequence: true,
    seqSuit,
    seqLow,
    seqHigh,
    effectiveBaseVal: seqLow,
    isSingle3S: false,
    isEight: hasEight,
    isJack: hasJack,
    isFive: hasFive,
    fiveCount: hasFive ? 1 : 0,
    isQuad: len >= 4,
    suits: [seqSuit],
    jokerCount: jokers.length,
    label: `${RANKS[seqLow]}–${RANKS[seqHigh]}${SUIT_SYM[seqSuit]} RUN`
  };
}

export function analyzeCombo(cards, opts = {}) {
  if (!cards || cards.length < 1) return null;
  const nonJ = cards.filter(c => !c.isJoker);
  const jokerCount = cards.length - nonJ.length;

  // 1. Standard 1–4 of a kind (or pure 1–2 Jokers)
  if (cards.length <= 4) {
    if (!nonJ.length) {
      return {
        cards: cards.slice(),
        count: cards.length,
        isPureJoker: true,
        isSequence: false,
        effectiveBaseVal: 13,
        isSingle3S: false,
        isEight: false,
        isJack: false,
        isFive: false,
        fiveCount: 0,
        isQuad: false,
        suits: [],
        jokerCount: cards.length,
        label: cards.length === 1 ? 'SINGLE JOKER' : 'DOUBLE JOKER'
      };
    }
    const bv = nonJ[0].baseVal;
    if (nonJ.every(c => c.baseVal === bv)) {
      const words = ['', '', 'PAIR', 'TRIPLE', 'QUAD'];
      return {
        cards: cards.slice(),
        count: cards.length,
        isPureJoker: false,
        isSequence: false,
        effectiveBaseVal: bv,
        isSingle3S: cards.length === 1 && is3S(cards[0]),
        isEight: bv === 5,
        isJack: bv === 8,
        isFive: bv === 2,
        fiveCount: bv === 2 ? cards.length : 0,
        isQuad: cards.length === 4,
        suits: nonJ.map(c => c.suit).sort(),
        jokerCount,
        label: cards.length === 1 ? `${RANKS[bv]}${SUIT_SYM[cards[0].suit]}` : `${words[cards.length]} OF ${RANKS[bv]}s`
      };
    }
  }

  // 2. Optional House Rule: Suited Sequences (Stairs / Kaidan) of 3+ consecutive cards
  if (opts && opts.sequences && cards.length >= 3) {
    return analyzeSequence(cards, opts);
  }

  return null;
}

export function comboMatchesSuitLock(combo, suitLock) {
  if (!suitLock || !suitLock.length) return true;
  if (!combo) return false;
  if (combo.isPureJoker) return true;
  if (combo.isSequence) {
    return suitLock.length === 1 && combo.seqSuit === suitLock[0];
  }
  const cSuits = Array.isArray(combo.suits)
    ? combo.suits
    : combo.cards.filter(c => !c.isJoker).map(c => c.suit).sort();
  const jokers = typeof combo.jokerCount === 'number'
    ? combo.jokerCount
    : combo.cards.filter(c => c.isJoker).length;
  if (cSuits.length + jokers !== suitLock.length) return false;
  // Every concrete suit in the play must be in the locked suit set (N-of-a-kind has distinct suits)
  const lockSet = new Set(suitLock);
  return cSuits.every(s => lockSet.has(s));
}

export function computeNextSuitLock(combo, prevTp, currentLock) {
  if (Array.isArray(currentLock) && currentLock.length > 0) return currentLock;
  if (!combo || !prevTp || combo.isPureJoker || prevTp.isPureJoker) return null;
  if (!!combo.isSequence !== !!prevTp.isSequence) return null;

  if (combo.isSequence) {
    return combo.seqSuit && combo.seqSuit === prevTp.seqSuit ? [combo.seqSuit] : null;
  }

  const j1 = typeof prevTp.jokerCount === 'number' ? prevTp.jokerCount : prevTp.cards.filter(c => c.isJoker).length;
  const j2 = typeof combo.jokerCount === 'number' ? combo.jokerCount : combo.cards.filter(c => c.isJoker).length;
  if (j1 > 0 || j2 > 0) return null;

  const s1 = Array.isArray(prevTp.suits) ? prevTp.suits : prevTp.cards.filter(c => !c.isJoker).map(c => c.suit).sort();
  const s2 = Array.isArray(combo.suits) ? combo.suits : combo.cards.filter(c => !c.isJoker).map(c => c.suit).sort();
  if (!s1.length || s1.length !== s2.length) return null;
  for (let i = 0; i < s1.length; i++) {
    if (s1[i] !== s2[i]) return null;
  }
  return s2.slice();
}

export function formatSuitLock(suitLock) {
  if (!Array.isArray(suitLock) || !suitLock.length) return '';
  return suitLock.map(k => SUIT_SYM[k] || k).join('');
}

export function isFoulFinish(combo, effectiveRev, houseRules) {
  if (!houseRules || !houseRules.foulFinish || !combo) return false;
  if (combo.isPureJoker || combo.cards.some(c => c.isJoker)) return true;
  if (combo.isEight) return true;
  const topBv = effectiveRev ? 0 : 12; // 3 during Rev/11-Back, 2 normally
  if (combo.isSequence) {
    return combo.seqLow <= topBv && combo.seqHigh >= topBv;
  }
  return combo.effectiveBaseVal === topBv;
}

export function canBeat(combo, tp, rev, suitLock = null) {
  if (!combo) return false;
  if (!tp) return true;
  if (combo.count !== tp.count) return false;
  if (tp.isPureJoker && tp.count === 1) return !!combo.isSingle3S;
  if (tp.isPureJoker && tp.count === 2) return false;
  if (combo.isPureJoker) return true;
  if (!!combo.isSequence !== !!tp.isSequence) return false;
  if (Array.isArray(suitLock) && suitLock.length > 0 && !comboMatchesSuitLock(combo, suitLock)) {
    return false;
  }
  if (combo.isSequence) {
    return rev ? combo.seqLow < tp.seqLow : combo.seqLow > tp.seqLow;
  }
  return rankStr(combo.effectiveBaseVal, rev) > rankStr(tp.effectiveBaseVal, rev);
}

function chooseK(arr, k) {
  if (k === 0) return [[]];
  if (k > arr.length) return [];
  if (k === arr.length) return [arr.slice()];
  const out = [];
  const rec = (start, cur) => {
    if (cur.length === k) {
      out.push(cur.slice());
      return;
    }
    for (let i = start; i <= arr.length - (k - cur.length); i++) {
      cur.push(arr[i]);
      rec(i + 1, cur);
      cur.pop();
    }
  };
  rec(0, []);
  return out;
}

export function getLegalMoves(hand, tp, rev, must3D = false, opts = {}) {
  const hr = opts.houseRules || {};
  const suitLock = opts.suitLock || null;
  const allowSeq = !!hr.sequences;
  const suitAware = !!hr.suitLock || (Array.isArray(suitLock) && suitLock.length > 0);
  const moves = [];
  const jokers = hand.filter(c => c.isJoker);
  const byR = new Map();
  for (const c of hand) {
    if (!c.isJoker) {
      if (!byR.has(c.baseVal)) byR.set(c.baseVal, []);
      byR.get(c.baseVal).push(c);
    }
  }
  const analyzeOpts = { sequences: allowSeq, tablePlay: tp, rev };
  const tryP = (cs) => {
    if (must3D && !cs.some(is3D)) return;
    const cm = analyzeCombo(cs, analyzeOpts);
    if (cm && canBeat(cm, tp, rev, suitLock)) moves.push(cm);
  };

  // 1. N-of-a-kind moves (1–4 cards)
  if (!tp || !tp.isSequence) {
    const counts = tp ? [tp.count] : [1, 2, 3, 4];
    for (const n of counts) {
      if (n <= jokers.length && n <= 2) tryP(jokers.slice(0, n));
      for (const [, list] of byR.entries()) {
        for (let ju = 0; ju <= Math.min(jokers.length, n - 1); ju++) {
          const rn = n - ju;
          if (rn >= 1 && list.length >= rn) {
            if (suitAware) {
              for (const sub of chooseK(list, rn)) {
                tryP([...sub, ...jokers.slice(0, ju)]);
              }
            } else if (must3D && list.some(is3D)) {
              const d3 = list.find(is3D);
              tryP([d3, ...list.filter(c => c.uid !== d3.uid).slice(0, rn - 1), ...jokers.slice(0, ju)]);
            } else if (rn === 1 && list.length > 1 && list.some(is3S)) {
              tryP([list.find(is3S), ...jokers.slice(0, ju)]);
              const o = list.find(c => !is3S(c));
              if (o) tryP([o, ...jokers.slice(0, ju)]);
            } else {
              tryP([...list.slice(0, rn), ...jokers.slice(0, ju)]);
            }
          }
        }
      }
    }
  }

  // 2. Suited Sequence (Stairs) moves when houseRules.sequences is enabled
  if (allowSeq && (!tp || tp.isSequence)) {
    const bySuit = new Map();
    for (const c of hand) {
      if (!c.isJoker) {
        if (!bySuit.has(c.suit)) bySuit.set(c.suit, new Map());
        bySuit.get(c.suit).set(c.baseVal, c);
      }
    }
    const seenKeys = new Set();
    const minLen = tp ? tp.count : 3;
    const maxLen = tp ? tp.count : Math.min(hand.length, 13);
    for (const [suitKey, bvMap] of bySuit.entries()) {
      if (Array.isArray(suitLock) && suitLock.length > 0 && (suitLock.length !== 1 || suitLock[0] !== suitKey)) {
        continue;
      }
      for (let len = minLen; len <= maxLen; len++) {
        for (let low = 0; low <= 13 - len; low++) {
          const picked = [];
          let missing = 0;
          for (let bv = low; bv < low + len; bv++) {
            if (bvMap.has(bv)) picked.push(bvMap.get(bv));
            else missing++;
          }
          if (picked.length === 0 || missing > jokers.length) continue;
          const cs = [...picked, ...jokers.slice(0, missing)];
          if (must3D && !cs.some(is3D)) continue;
          const key = `${suitKey}:${low}:${len}:${missing}`;
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);
          const cm = analyzeCombo(cs, analyzeOpts);
          if (cm && cm.isSequence && canBeat(cm, tp, rev, suitLock)) {
            moves.push(cm);
          }
        }
      }
    }
  }

  return moves;
}
