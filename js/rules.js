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

export function analyzeCombo(cards) {
  if (!cards || cards.length < 1 || cards.length > 4) return null;
  const nonJ = cards.filter(c => !c.isJoker);
  if (!nonJ.length) {
    return {
      cards: cards.slice(),
      count: cards.length,
      isPureJoker: true,
      effectiveBaseVal: 13,
      label: cards.length === 1 ? 'SINGLE JOKER' : 'DOUBLE JOKER'
    };
  }
  const bv = nonJ[0].baseVal;
  if (!nonJ.every(c => c.baseVal === bv)) return null;
  const sym = { S: '♠', H: '♥', D: '♦', C: '♣' };
  const words = ['', '', 'PAIR', 'TRIPLE', 'QUAD'];
  return {
    cards: cards.slice(),
    count: cards.length,
    isPureJoker: false,
    effectiveBaseVal: bv,
    isSingle3S: cards.length === 1 && is3S(cards[0]),
    isEight: bv === 5,
    isQuad: cards.length === 4,
    label: cards.length === 1 ? `${RANKS[bv]}${sym[cards[0].suit]}` : `${words[cards.length]} OF ${RANKS[bv]}s`
  };
}

export function canBeat(combo, tp, rev) {
  if (!combo) return false;
  if (!tp) return true;
  if (combo.count !== tp.count) return false;
  if (tp.isPureJoker && tp.count === 1) return !!combo.isSingle3S;
  if (tp.isPureJoker && tp.count === 2) return false;
  if (combo.isPureJoker) return true;
  return rankStr(combo.effectiveBaseVal, rev) > rankStr(tp.effectiveBaseVal, rev);
}

export function getLegalMoves(hand, tp, rev, must3D = false) {
  const moves = [];
  const jokers = hand.filter(c => c.isJoker);
  const byR = new Map();
  for (const c of hand) {
    if (!c.isJoker) {
      if (!byR.has(c.baseVal)) byR.set(c.baseVal, []);
      byR.get(c.baseVal).push(c);
    }
  }
  const tryP = (cs) => {
    if (must3D && !cs.some(is3D)) return;
    const cm = analyzeCombo(cs);
    if (cm && canBeat(cm, tp, rev)) moves.push(cm);
  };
  const counts = tp ? [tp.count] : [1, 2, 3, 4];
  for (const n of counts) {
    if (n <= jokers.length && n <= 2) tryP(jokers.slice(0, n));
    for (const [, list] of byR.entries()) {
      for (let ju = 0; ju <= Math.min(jokers.length, n - 1); ju++) {
        const rn = n - ju;
        if (rn >= 1 && list.length >= rn) {
          if (must3D && list.some(is3D)) {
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
  return moves;
}
