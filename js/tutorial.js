import { RANKS } from './config.js';
import { analyzeCombo, canBeat, is3S, is3D } from './rules.js';
import { sfx } from './audio.js';
import { settings, persistSettings } from './state.js';
import { $, renderCard, showToast } from './ui.js';

/* ==================== CARD FACTORY FOR FAKE GAMEPLAY & TUTORIALS ==================== */
let tutUid = 9000;
function mkCard(rank, suit = 'S') {
  if (rank === 'JK0' || rank === 'JK') return { uid: tutUid++, rank: 'JOKER', baseVal: 13, suit: 'JR', isJoker: true, jVar: 0 };
  if (rank === 'JK1') return { uid: tutUid++, rank: 'JOKER', baseVal: 13, suit: 'JB', isJoker: true, jVar: 1 };
  const bv = RANKS.indexOf(String(rank));
  return { uid: tutUid++, rank: String(rank), baseVal: bv >= 0 ? bv : 0, suit, isJoker: false };
}

function renderMiniHand(cards, opts = {}) {
  const overlap = opts.overlap ?? -18;
  return `<div class="tut-card-row">${cards.map((c, i) =>
    `<div class="tut-card-slot ${opts.crossed ? 'crossed' : ''}" style="margin-left:${i === 0 ? 0 : overlap}px;">${renderCard(c, { center: true, ...opts.cardOpts })}</div>`
  ).join('')}</div>`;
}

/* ==================== 7 BEGINNER VISUAL GUIDE SLIDES ==================== */
const GUIDE_SLIDES = [
  {
    kicker: 'SLIDE 1 OF 7 • THE GOAL',
    title: 'Empty Your Hand First',
    renderStage: () => {
      const ladder = [mkCard('3', 'D'), mkCard('7', 'H'), mkCard('J', 'C'), mkCard('A', 'S'), mkCard('2', 'H'), mkCard('JK0')];
      return `<div class="guide-stage">
        <div class="guide-stage-tag">CARD POWER ORDER (WEAKEST → STRONGEST)</div>
        <div class="guide-rank-strip">
          ${ladder.map((c, i) => `
            <div class="guide-rank-item ${i >= 4 ? 'power' : ''}">
              ${renderCard(c, { center: true })}
              <span class="guide-rank-cap">${i === 0 ? 'WEAKEST' : i === 3 ? 'HIGH' : i === 4 ? '2 BEATS A!' : i === 5 ? 'WILD TOP' : 'MID'}</span>
            </div>
            ${i < ladder.length - 1 ? '<span class="guide-arrow">›</span>' : ''}
          `).join('')}
        </div>
      </div>`;
    },
    points: [
      '4 players get 13–14 cards from a 54-card deck (52 cards + 2 wild Jokers).',
      '<strong>3 is the lowest</strong> card and <strong>2 is stronger than Ace</strong> — Jokers sit at the very top.',
      'Be the first to play all your cards to become <strong>♛ Tycoon (+30 pts)</strong>!'
    ]
  },
  {
    kicker: 'SLIDE 2 OF 7 • SETS & TURNS',
    title: 'Match the Count & Beat the Rank',
    renderStage: () => `
      <div class="guide-stage">
        <div class="guide-stage-tag">FAKE GAMEPLAY • BEATING A PAIR</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who west">WEST PLAYS</span>
            ${renderMiniHand([mkCard('7', 'S'), mkCard('7', 'H')], { overlap: -22 })}
            <span class="guide-note">Pair of 7s (2 cards)</span>
          </div>
          <div class="guide-vs">→</div>
          <div class="guide-actor">
            <span class="guide-who you">YOU BEAT IT ✓</span>
            ${renderMiniHand([mkCard('J', 'D'), mkCard('J', 'C')], { overlap: -22 })}
            <span class="guide-note ok">Pair of Jacks (2 cards)</span>
          </div>
          <div class="guide-actor dim">
            <span class="guide-who bad">ILLEGAL ✕</span>
            ${renderMiniHand([mkCard('K', 'S')], { crossed: true })}
            <span class="guide-note bad">1 card can't beat 2!</span>
          </div>
        </div>
      </div>`,
    points: [
      'Play <strong>1, 2, 3, or 4 of a kind</strong> (no straights or flushes). You must match the card count on the table.',
      'Round 1 always starts with whoever holds the <strong>3♦</strong> (they must include 3♦ in their first play).',
      'Can\'t beat it—or want to save your strong cards? Tap <strong>PASS</strong>. If everyone passes, the last player clears the pile and gets a <strong>Free Lead</strong>!'
    ]
  },
  {
    kicker: 'SLIDE 3 OF 7 • JOKERS & 3♠ SNIPE',
    title: 'Wild Jokers & the 3♠ Counter',
    renderStage: () => `
      <div class="guide-stage">
        <div class="guide-stage-tag">FAKE GAMEPLAY • 3♠ SNIPES A SINGLE JOKER</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who north">NORTH SLAMS</span>
            ${renderMiniHand([mkCard('JK0')])}
            <span class="guide-note">Single Joker</span>
          </div>
          <div class="guide-vs">⚡</div>
          <div class="guide-actor">
            <span class="guide-who you">YOU SNIPE!</span>
            ${renderMiniHand([mkCard('3', 'S')])}
            <span class="guide-callout cyan">3♠ REVERSAL! PILE CLEARS</span>
          </div>
          <div class="guide-actor">
            <span class="guide-who">WILD PAIR</span>
            ${renderMiniHand([mkCard('K', 'D'), mkCard('JK1')], { overlap: -22 })}
            <span class="guide-note">Counts as Pair of Ks</span>
          </div>
        </div>
      </div>`,
    points: [
      '<strong>Jokers are wild:</strong> pair a Joker with any card (e.g. <code>K♦ + Joker</code> = Pair of Kings), or play them solo.',
      '<strong>3♠ Snipe:</strong> Only the <strong>3 of Spades</strong> can beat a <strong>Single Joker</strong> — it immediately clears the pile and hands you the lead!',
      '<strong>Double Joker</strong> (both Jokers together) is completely unbeatable and clears the table.'
    ]
  },
  {
    kicker: 'SLIDE 4 OF 7 • 8-STOP',
    title: '8-Stop Clears the Table Instantly',
    renderStage: () => `
      <div class="guide-stage">
        <div class="guide-stage-tag">FAKE GAMEPLAY • INSTANT TEMPO RESET</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who east">EAST PLAYS</span>
            ${renderMiniHand([mkCard('6', 'C'), mkCard('6', 'H')], { overlap: -22 })}
            <span class="guide-note">Pair of 6s</span>
          </div>
          <div class="guide-vs">→</div>
          <div class="guide-actor">
            <span class="guide-who you">YOU DROP 8s</span>
            ${renderMiniHand([mkCard('8', 'S'), mkCard('8', 'D')], { overlap: -22 })}
            <span class="guide-callout red">8-STOP! YOU LEAD AGAIN</span>
          </div>
        </div>
      </div>`,
    points: [
      'Any legal play of effective rank <strong>8</strong> (single 8, pair of 8s, <code>8 + Joker</code>, etc.) triggers an <strong>8-Stop</strong>.',
      'The pile is <strong>wiped immediately</strong> — nobody gets a chance to beat it — and you immediately get a <strong>Free Lead</strong>!',
      'Great for dumping weak cards right after or chaining out to win the round.'
    ]
  },
  {
    kicker: 'SLIDE 5 OF 7 • REVOLUTION',
    title: '4-of-a-Kind Flips the Whole Deck',
    renderStage: () => `
      <div class="guide-stage rev">
        <div class="guide-stage-tag cyan">⚡ REVOLUTION ACTIVE — RANKS REVERSED!</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who you">QUAD PLAY</span>
            ${renderMiniHand([mkCard('4', 'S'), mkCard('4', 'H'), mkCard('4', 'D'), mkCard('4', 'C')], { overlap: -26 })}
            <span class="guide-callout cyan">⚡ REVOLUTION!</span>
          </div>
          <div class="guide-vs">⇄</div>
          <div class="guide-actor">
            <span class="guide-who">NEW ORDER</span>
            <div class="guide-rev-pills">
              <span class="guide-rev-weak">2 (Weakest)</span>
              <span>› A › K › ... › 4 ›</span>
              <span class="guide-rev-strong">3 (Strongest!)</span>
            </div>
            <span class="guide-note">Jokers stay on top!</span>
          </div>
        </div>
      </div>`,
    points: [
      'Playing any <strong>4-of-a-kind</strong> (including with Jokers!) triggers a <strong>Revolution</strong> for the rest of the round.',
      'Rank order flips upside down: <strong>3s become the strongest</strong> regular cards and <strong>2s become the weakest</strong>!',
      'A second 4-of-a-kind triggers a <strong>Counter-Revolution</strong> and restores normal order. Quad 8s trigger <em>both</em> Revolution and 8-Stop!'
    ]
  },
  {
    kicker: 'SLIDE 6 OF 7 • ROLES & BANKRUPTCY',
    title: 'Scoring, Card Exchange & Bankruptcy',
    renderStage: () => `
      <div class="guide-stage">
        <div class="guide-stage-tag">MULTI-ROUND SCORING &amp; ROUND 2+ EXCHANGE</div>
        <div class="guide-roles-grid">
          <div class="guide-role-box"><span class="role-badge role-tycoon">♛ TYCOON</span><strong>+30 pts</strong><span>Gets Beggar's 2 best</span></div>
          <div class="guide-role-box"><span class="role-badge role-rich">◆ RICH</span><strong>+20 pts</strong><span>Gets Poor's 1 best</span></div>
          <div class="guide-role-box"><span class="role-badge role-poor">◉ POOR</span><strong>+10 pts</strong><span>Gives 1 best to Rich</span></div>
          <div class="guide-role-box"><span class="role-badge role-beggar">▽ BEGGAR</span><strong>0 pts</strong><span>Leads next round!</span></div>
        </div>
        <div class="guide-bankrupt-bar">
          <span class="role-badge role-bankrupt">✕ BANKRUPTCY</span>
          <span>In Round 2+, if <strong>anyone</strong> finishes before the defending Tycoon, the Tycoon drops straight to <strong>Beggar (0 pts)</strong>!</span>
        </div>
      </div>`,
    points: [
      'After Round 1, roles carry into the next round with a <strong>Card Exchange</strong>: Tycoon &amp; Rich receive top cards and choose any cards to return.',
      '<strong>Defend the Crown:</strong> If you\'re Tycoon in Round 2+, finish 1st again or suffer <strong>Bankruptcy (0 pts)</strong>!',
      'Highest <strong>Total Score</strong> across all rounds wins the match.'
    ]
  },
  {
    kicker: 'SLIDE 7 OF 7 • HANDS-ON PRACTICE',
    title: 'Try It Yourself on the Felt!',
    renderStage: () => `
      <div class="guide-stage ready">
        <div class="guide-ready-icon" aria-hidden="true">♠ ♥ ♣ ♦</div>
        <div class="guide-ready-title font-display">Learn by Playing</div>
        <p class="guide-ready-sub">Walk through 5 quick <strong>Basics</strong> drills or sharpen your edge with 4 optional <strong>Strategy</strong> puzzles — your live matches stay untouched.</p>
        <div class="guide-ready-actions">
          <button type="button" class="lux-btn gold" data-launch-tut="basics_1">▶ Start Basics Tutorial</button>
          <button type="button" class="lux-btn cyan" data-launch-tut="strat_1">♟ Try Strategy Puzzles</button>
        </div>
      </div>`,
    points: [
      '<strong>Basics (5 short drills):</strong> 3♦ Lead, Matching Sets &amp; Wild Jokers, 8-Stop, 3♠ Snipe, and Revolution.',
      '<strong>Strategy (4 optional puzzles):</strong> Smart Passing, 8-Stop Win-Chains, Bankruptcy Hunting, and Pro Tycoon Exchanges.',
      'Need a quick reminder mid-match? Use the <strong>Quick Ref</strong> tab anytime.'
    ]
  }
];

/* ==================== PLAYABLE INTERACTIVE TUTORIALS ==================== */
const TUTORIAL_LESSONS = [
  /* ----- BASICS TRACK (5 LESSONS) ----- */
  {
    id: 'basics_1',
    track: 'basics',
    num: 1,
    title: '3♦ Lead & Beating a Card',
    summary: 'Open Round 1 with 3♦, then beat an opponent\'s single card.',
    steps: [
      {
        badge: 'STEP 1/2 • ROUND 1 LEAD',
        coach: 'Round 1 always starts with the <strong>3♦</strong>. Tap <strong>3♦</strong> in your hand, then tap <strong>PLAY</strong>.',
        hand: () => [mkCard('3', 'D'), mkCard('5', 'C'), mkCard('9', 'H'), mkCard('Q', 'S')],
        table: null,
        tableBy: null,
        isRev: false,
        must3D: true,
        allowPass: false,
        hintLabel: 'Select 3♦ and tap PLAY.',
        validatePlay(combo) {
          if (combo.cards.some(is3D)) {
            return { ok: true, msg: 'Nice! 3♦ kicks off Round 1 cleanly.' };
          }
          return { ok: false, msg: 'In Round 1, the opening play must include 3♦! Tap 3♦.' };
        }
      },
      {
        badge: 'STEP 2/2 • BEATING A SINGLE',
        coach: 'West answered with <strong>9♣</strong>. You must play a single card stronger than 9. Play your <strong>Q♠</strong>!',
        hand: () => [mkCard('5', 'C'), mkCard('9', 'H'), mkCard('Q', 'S')],
        table: () => [mkCard('9', 'C')],
        tableBy: 'West AI',
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Select Q♠ (beats 9♣) and tap PLAY.',
        validatePlay(combo) {
          if (combo.count === 1 && combo.effectiveBaseVal === RANKS.indexOf('Q')) {
            return { ok: true, msg: 'Boom! Q♠ beats 9♣ and takes control of the trick!' };
          }
          return { ok: false, msg: 'Select Q♠ to beat West\'s 9♣.' };
        }
      }
    ]
  },
  {
    id: 'basics_2',
    track: 'basics',
    num: 2,
    title: 'Matching Pairs & Wild Jokers',
    summary: 'Match a 2-card pair, then pair a wild Joker with an Ace.',
    steps: [
      {
        badge: 'STEP 1/2 • MATCHING PAIRS',
        coach: 'North played a <strong>Pair of 6s</strong>. Select BOTH <strong>10s</strong> to beat it (your lone 2♥ can\'t beat a pair!).',
        hand: () => [mkCard('5', 'H'), mkCard('10', 'S'), mkCard('10', 'C'), mkCard('A', 'C'), mkCard('JK0'), mkCard('2', 'H')],
        table: () => [mkCard('6', 'S'), mkCard('6', 'D')],
        tableBy: 'North AI',
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Tap 10♠ and 10♣ together, then tap PLAY.',
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('10') && !combo.cards.some(c => c.isJoker)) {
            return { ok: true, msg: 'Great! Pair of 10s beats Pair of 6s — and you saved your Joker!' };
          }
          if (combo.cards.some(c => c.isJoker)) {
            return { ok: false, msg: 'Save your Joker for the next turn! Use your natural Pair of 10s (10♠ + 10♣) here.' };
          }
          return { ok: false, msg: 'Tap both 10♠ and 10♣ to play a Pair of 10s.' };
        }
      },
      {
        badge: 'STEP 2/2 • WILD JOKER PAIR',
        coach: 'East countered with a <strong>Pair of Queens</strong>! Combine your <strong>A♣ + JOKER</strong> to make a wild <strong>Pair of Aces</strong>.',
        hand: () => [mkCard('5', 'H'), mkCard('A', 'C'), mkCard('JK0'), mkCard('2', 'H')],
        table: () => [mkCard('Q', 'H'), mkCard('Q', 'C')],
        tableBy: 'East AI',
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Select A♣ and JOKER together to form a Pair of Aces.',
        validatePlay(combo) {
          if (combo.count === 2 && combo.cards.some(c => c.isJoker) && combo.effectiveBaseVal === RANKS.indexOf('A')) {
            return { ok: true, msg: 'Wild Pair of Aces crushes the Queens — and you still kept your 2♥!' };
          }
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('2')) {
            return { ok: false, msg: '2♥ + Joker works too, but try A♣ + Joker here so you keep your mighty 2♥!' };
          }
          return { ok: false, msg: 'Select A♣ and JOKER together, then tap PLAY.' };
        }
      }
    ]
  },
  {
    id: 'basics_3',
    track: 'basics',
    num: 3,
    title: 'Clearing the Pile with 8-Stop',
    summary: 'Drop an 8 to wipe the table instantly and take a Free Lead.',
    steps: [
      {
        badge: 'STEP 1/2 • TRIGGER 8-STOP',
        coach: 'West played <strong>7♠</strong>. Drop your <strong>8♥</strong> to trigger an <strong>8-STOP</strong> and clear the pile immediately!',
        hand: () => [mkCard('4', 'D'), mkCard('8', 'H'), mkCard('K', 'C'), mkCard('2', 'S')],
        table: () => [mkCard('7', 'S')],
        tableBy: 'West AI',
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Tap 8♥ and hit PLAY to trigger 8-Stop.',
        validatePlay(combo) {
          if (combo.isEight) {
            return { ok: true, msg: '8-STOP! The pile vanishes instantly — you keep the lead!', sfxName: 'stop8' };
          }
          return { ok: false, msg: 'Play your 8♥ instead of spending a higher card — 8 clears the table right away!' };
        }
      },
      {
        badge: 'STEP 2/2 • FREE LEAD',
        coach: 'The table is clear and it\'s your <strong>Free Lead</strong>! Dump your weakest card (<strong>4♦</strong>) safely.',
        hand: () => [mkCard('4', 'D'), mkCard('K', 'C'), mkCard('2', 'S')],
        table: null,
        tableBy: null,
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Select 4♦ to shed your weakest card on a Free Lead.',
        validatePlay(combo) {
          if (combo.count === 1 && combo.effectiveBaseVal === RANKS.indexOf('4')) {
            return { ok: true, msg: 'Smart! Using 8-Stop to shed weak cards is a core Tycoon skill.' };
          }
          return { ok: false, msg: 'On a Free Lead, shed your weakest card (4♦) while holding onto your K and 2!' };
        }
      }
    ]
  },
  {
    id: 'basics_4',
    track: 'basics',
    num: 4,
    title: 'Sniping a Joker with 3♠',
    summary: 'Turn the weakest card in the deck into a Joker killer.',
    steps: [
      {
        badge: 'STEP 1/1 • 3♠ REVERSAL',
        coach: 'North just slammed a <strong>Single Joker</strong>! Even your 2♣ can\'t touch it — tap <strong>3♠</strong> to pull off a <strong>3♠ SNIPE!</strong>',
        hand: () => [mkCard('3', 'S'), mkCard('7', 'D'), mkCard('A', 'H'), mkCard('2', 'C')],
        table: () => [mkCard('JK0')],
        tableBy: 'North AI',
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Select 3♠ and tap PLAY to snipe the Single Joker!',
        validatePlay(combo) {
          if (combo.isSingle3S) {
            return { ok: true, msg: '3♠ SNIPE! You crushed the Joker, cleared the table, and stole the lead!', sfxName: 'snipe' };
          }
          return { ok: false, msg: 'Only 3♠ can beat a Single Joker! Tap 3♠.' };
        }
      }
    ]
  },
  {
    id: 'basics_5',
    track: 'basics',
    num: 5,
    title: 'Triggering a Revolution',
    summary: 'Play 4-of-a-kind to flip card order and make 3s unstoppable.',
    steps: [
      {
        badge: 'STEP 1/2 • QUAD REVOLUTION',
        coach: 'Your hand is full of low cards — turn the tables! Select all <strong>four 5s</strong> and slam them down for a <strong>REVOLUTION!</strong>',
        hand: () => [mkCard('3', 'C'), mkCard('3', 'H'), mkCard('5', 'S'), mkCard('5', 'H'), mkCard('5', 'D'), mkCard('5', 'C')],
        table: null,
        tableBy: null,
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Select all four 5s (5♠ 5♥ 5♦ 5♣) and tap PLAY.',
        validatePlay(combo) {
          if (combo.isQuad) {
            return { ok: true, msg: '⚡ REVOLUTION! Ranks just flipped — now 3s beat Aces and 2s!', sfxName: 'rev' };
          }
          return { ok: false, msg: 'Select all 4 fives together to trigger a Revolution!' };
        }
      },
      {
        badge: 'STEP 2/2 • DOMINATE WITH 3s',
        coach: '⚡ <strong>REVOLUTION ACTIVE!</strong> East played a <strong>Pair of 6s</strong>. In Revolution, <strong>3s are the strongest regular cards</strong> — play your <strong>Pair of 3s</strong> to go out!',
        hand: () => [mkCard('3', 'C'), mkCard('3', 'H')],
        table: () => [mkCard('6', 'D'), mkCard('6', 'S')],
        tableBy: 'East AI',
        isRev: true,
        must3D: false,
        allowPass: false,
        hintLabel: 'Select both 3s (3♣ + 3♥) — they beat Pair of 6s during Revolution!',
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('3')) {
            return { ok: true, msg: 'OUT! You flipped a weak hand into a Revolution victory!', sfxName: 'win' };
          }
          return { ok: false, msg: 'Select both 3♣ and 3♥ and tap PLAY!' };
        }
      }
    ]
  },

  /* ----- OPTIONAL STRATEGY TRACK (4 PUZZLES) ----- */
  {
    id: 'strat_1',
    track: 'strategy',
    num: 1,
    title: 'Patience: Passing Smart',
    summary: 'Know when to pass instead of burning your 2 too early.',
    steps: [
      {
        badge: 'PUZZLE 1/2 • HOLD YOUR FIRE',
        coach: 'West plays <strong>K♠</strong>. You have two pairs (<strong>4s</strong> &amp; <strong>7s</strong>) plus a lone <strong>2♦</strong>. Should you burn 2♦ now or <strong>PASS</strong> to protect your pairs?',
        hand: () => [mkCard('4', 'C'), mkCard('4', 'D'), mkCard('7', 'H'), mkCard('7', 'S'), mkCard('2', 'D')],
        table: () => [mkCard('K', 'S')],
        tableBy: 'West AI',
        isRev: false,
        must3D: false,
        allowPass: true,
        hintLabel: 'Tap PASS! Burning 2♦ on a King wastes your only control card.',
        validatePlay() {
          return { ok: false, msg: 'Careful! Spending 2♦ on a lone King leaves you with no stopper later — and opponents may still hold Jokers. Try tapping PASS!' };
        },
        validatePass() {
          return { ok: true, msg: 'Smart pass! Opponents fight over singles and burn their high cards for you.' };
        }
      },
      {
        badge: 'PUZZLE 2/2 • STRIKE ON PAIRS',
        coach: 'Your patience paid off — West now leads a <strong>Pair of 5s</strong>! Play your <strong>Pair of 7s</strong> to dump cards while keeping <strong>2♦</strong> in reserve.',
        hand: () => [mkCard('4', 'C'), mkCard('4', 'D'), mkCard('7', 'H'), mkCard('7', 'S'), mkCard('2', 'D')],
        table: () => [mkCard('5', 'C'), mkCard('5', 'D')],
        tableBy: 'West AI',
        isRev: false,
        must3D: false,
        allowPass: true,
        hintLabel: 'Select 7♥ and 7♠ to beat the Pair of 5s.',
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('7')) {
            return { ok: true, msg: 'Textbook tempo! You shed your 7s cleanly and still own 2♦ for the endgame.' };
          }
          return { ok: false, msg: 'Select both 7♥ and 7♠ to beat the Pair of 5s.' };
        },
        validatePass() {
          return { ok: false, msg: 'Don\'t pass up a free Pair window — beat the 5s with your Pair of 7s!' };
        }
      }
    ]
  },
  {
    id: 'strat_2',
    track: 'strategy',
    num: 2,
    title: 'The 8-Stop Win-Chain',
    summary: 'Spot a guaranteed unblockable finish using 8-Stop as a bridge.',
    steps: [
      {
        badge: 'PUZZLE 1/2 • SPOT THE GUARANTEED WIN',
        coach: 'You have 3 cards left (<strong>8♦, 5♠, 5♥</strong>) plus <strong>K♠</strong>, and North plays <strong>7♣</strong>. Playing K♠ risks getting beaten by an Ace/2! Find the <strong>unblockable</strong> play.',
        hand: () => [mkCard('5', 'S'), mkCard('5', 'H'), mkCard('8', 'D'), mkCard('K', 'S')],
        table: () => [mkCard('7', 'C')],
        tableBy: 'North AI',
        isRev: false,
        must3D: false,
        allowPass: true,
        hintLabel: 'Play 8♦! It clears the pile immediately with zero counterplay.',
        validatePlay(combo) {
          if (combo.isEight) {
            return { ok: true, msg: 'Brilliant! 8-STOP guarantees the lead right back — nobody can interrupt you!', sfxName: 'stop8' };
          }
          return { ok: false, msg: 'K♠ can be beaten by an Ace, 2, or Joker — trapping your Pair of 5s! Play 8♦ to wipe the pile unblockably.' };
        },
        validatePass() {
          return { ok: false, msg: 'Never pass when you have a guaranteed 8-Stop bridge! Play 8♦.' };
        }
      },
      {
        badge: 'PUZZLE 2/2 • UNLOAD THE PAIR FIRST',
        coach: 'Free Lead with <strong>5♠, 5♥, K♠</strong>! Dump your <strong>Pair of 5s</strong> now (harder to get rid of later) and keep <strong>K♠</strong> as your closer.',
        hand: () => [mkCard('5', 'S'), mkCard('5', 'H'), mkCard('K', 'S')],
        table: null,
        tableBy: null,
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Select 5♠ and 5♥ together to clear your weakest pair on a Free Lead.',
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('5')) {
            return { ok: true, msg: 'Pro finish! Always clear low pairs on Free Leads so you never get stuck with them.' };
          }
          return { ok: false, msg: 'Leading K♠ leaves you stuck with low 5s! Clear Pair of 5s on your Free Lead instead.' };
        }
      }
    ]
  },
  {
    id: 'strat_3',
    track: 'strategy',
    num: 3,
    title: 'Hunting Bankruptcy (R2+)',
    summary: 'Deny the defending Tycoon to drop them straight to 0 points.',
    steps: [
      {
        badge: 'PUZZLE 1/2 • DENY THE TYCOON',
        coach: 'Round 2! North is the defending <strong>♛ TYCOON</strong> (only 2 cards left!). West plays <strong>Pair of 9s</strong>. If you play Jacks, North will crush them and escape. Slam your <strong>Pair of 2s</strong> to lock everyone out!',
        hand: () => [mkCard('J', 'S'), mkCard('J', 'H'), mkCard('2', 'C'), mkCard('2', 'D')],
        table: () => [mkCard('9', 'C'), mkCard('9', 'D')],
        tableBy: 'West AI',
        isRev: false,
        must3D: false,
        allowPass: true,
        hintLabel: 'Play 2♣ + 2♦ immediately to freeze out the Tycoon!',
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('2')) {
            return { ok: true, msg: 'Ruthless! Pair of 2s freezes the whole table — everyone passes!' };
          }
          return { ok: false, msg: 'Pair of Jacks is too risky — the defending Tycoon holds high cards! Slam 2♣ + 2♦ to lock down the lead.' };
        },
        validatePass() {
          return { ok: false, msg: 'Passing hands the round to the defending Tycoon! Slam 2♣ + 2♦!' };
        }
      },
      {
        badge: 'PUZZLE 2/2 • TRIGGER BANKRUPTCY!',
        coach: 'Everyone passed! Finish your hand with <strong>Pair of Jacks</strong> to go out BEFORE the Tycoon and trigger <strong>BANKRUPTCY</strong>!',
        hand: () => [mkCard('J', 'S'), mkCard('J', 'H')],
        table: null,
        tableBy: null,
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Play J♠ + J♥ to go out first and Bankrupt the Tycoon!',
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('J')) {
            return { ok: true, msg: '✕ BANKRUPTCY! You stole Tycoon (+30) and knocked North down to 0 pts!', sfxName: 'win' };
          }
          return { ok: false, msg: 'Play both Jacks (J♠ + J♥) together to finish the round!' };
        }
      }
    ]
  },
  {
    id: 'strat_4',
    track: 'strategy',
    num: 4,
    title: 'Pro Card Exchange (Tycoon)',
    summary: 'Choose the right 2 cards to return without giving away 3♠ or breaking sets.',
    steps: [
      {
        badge: 'EXCHANGE PUZZLE • RETURN 2 CARDS',
        coach: 'You\'re <strong>♛ TYCOON</strong> in Round 2 and must send <strong>2 cards</strong> back to the Beggar. Keep your <strong>3♠</strong> (Joker sniper!) and your <strong>Triple 5s</strong> — send back your 2 weakest orphan singles!',
        mode: 'exchange',
        needCount: 2,
        hand: () => [
          mkCard('3', 'S'), mkCard('4', 'D'), mkCard('5', 'C'), mkCard('5', 'H'),
          mkCard('5', 'D'), mkCard('6', 'C'), mkCard('J', 'S'), mkCard('A', 'H'), mkCard('2', 'D')
        ],
        table: null,
        tableBy: null,
        isRev: false,
        must3D: false,
        allowPass: false,
        hintLabel: 'Select 4♦ and 6♣ — never return 3♠ or break your Triple 5s!',
        validateExchange(chosen) {
          if (chosen.length !== 2) return { ok: false, msg: 'Pick exactly 2 cards to return to the Beggar.' };
          if (chosen.some(is3S)) {
            return { ok: false, msg: 'Never give away 3♠! It\'s your secret weapon against a Single Joker — keep it!' };
          }
          if (chosen.some(c => c.baseVal === RANKS.indexOf('5'))) {
            return { ok: false, msg: 'Don\'t break your Triple 5s! Multi-card sets are gold — return isolated singles instead.' };
          }
          if (chosen.some(c => c.baseVal >= RANKS.indexOf('J'))) {
            return { ok: false, msg: 'Don\'t hand the Beggar high cards (J/A/2)! Send your weakest isolated singles (4♦ and 6♣).' };
          }
          const ranks = chosen.map(c => c.rank).sort().join(',');
          if (ranks === '4,6') {
            return { ok: true, msg: 'Masterful exchange! You kept 3♠, preserved Triple 5s, and shed 4♦ + 6♣!' };
          }
          return { ok: false, msg: 'Pick 4♦ and 6♣ to return.' };
        }
      }
    ]
  }
];

/* ==================== INTERNAL CONTROLLER STATE ==================== */
let activeTab = 'guide'; // 'guide' | 'tutorials' | 'quick'
let slideIdx = 0;
let activeLesson = null;
let activeStepIdx = 0;
let curHand = [];
let curTable = null;
let curTableBy = null;
let selectedUids = new Set();
let feedback = null; // { kind: 'ok'|'err'|'hint', text }
let stepCleared = false;
let lessonCompleted = false;

function getCompletedIds() {
  if (!settings.profile) settings.profile = {};
  if (!Array.isArray(settings.profile.tutorialsDone)) settings.profile.tutorialsDone = [];
  return settings.profile.tutorialsDone;
}

function markLessonComplete(id) {
  const list = getCompletedIds();
  if (!list.includes(id)) {
    list.push(id);
    persistSettings();
  }
}

/* ==================== RENDERING: TABS & VISUAL GUIDE ==================== */
export function setRulesTab(tab) {
  activeTab = (tab === 'tutorials' || tab === 'quick') ? tab : 'guide';
  document.querySelectorAll('.rules-tab').forEach(btn => {
    const isAct = btn.dataset.rulesTab === activeTab;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
  });
  ['guide', 'tutorials', 'quick'].forEach(t => {
    const pane = $(`rules-pane-${t}`);
    if (pane) pane.classList.toggle('active', t === activeTab);
  });
  if (activeTab === 'guide') renderGuideSlide();
  else if (activeTab === 'tutorials') renderTutorialsPane();
}

export function renderGuideSlide() {
  const wrap = $('rules-guide-stage');
  if (!wrap) return;
  const s = GUIDE_SLIDES[slideIdx] || GUIDE_SLIDES[0];
  const dots = GUIDE_SLIDES.map((_, i) =>
    `<button type="button" class="guide-dot ${i === slideIdx ? 'active' : ''}" data-guide-dot="${i}" aria-label="Slide ${i + 1}"></button>`
  ).join('');

  wrap.innerHTML = `
    <div class="guide-slide-head">
      <div class="guide-kicker">${s.kicker}</div>
      <h4 class="guide-title font-display">${s.title}</h4>
    </div>
    ${s.renderStage()}
    <ul class="guide-bullets">
      ${s.points.map(p => `<li>${p}</li>`).join('')}
    </ul>
    <div class="guide-nav">
      <button type="button" id="btn-guide-prev" class="lux-btn" ${slideIdx === 0 ? 'disabled' : ''}>‹ Prev</button>
      <div class="guide-dots">${dots}</div>
      ${slideIdx < GUIDE_SLIDES.length - 1
        ? `<button type="button" id="btn-guide-next" class="lux-btn gold">Next ›</button>`
        : `<button type="button" id="btn-guide-try" class="lux-btn gold">Try Tutorial ▶</button>`}
    </div>
  `;

  const prev = $('btn-guide-prev');
  const next = $('btn-guide-next');
  const tryBtn = $('btn-guide-try');
  if (prev) prev.onclick = () => { sfx.unlock(); sfx.click(); if (slideIdx > 0) { slideIdx--; renderGuideSlide(); } };
  if (next) next.onclick = () => { sfx.unlock(); sfx.click(); if (slideIdx < GUIDE_SLIDES.length - 1) { slideIdx++; renderGuideSlide(); } };
  if (tryBtn) tryBtn.onclick = () => { sfx.unlock(); sfx.click(); launchTutorial('basics_1'); };
  wrap.querySelectorAll('[data-guide-dot]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      slideIdx = Number(btn.dataset.guideDot) || 0;
      renderGuideSlide();
    });
  });
  wrap.querySelectorAll('[data-launch-tut]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      launchTutorial(btn.dataset.launchTut);
    });
  });
}

/* ==================== RENDERING: TUTORIAL HUB & PLAYABLE BOARD ==================== */
export function launchTutorial(lessonId) {
  const found = TUTORIAL_LESSONS.find(l => l.id === lessonId);
  if (!found) return;
  activeTab = 'tutorials';
  activeLesson = found;
  activeStepIdx = 0;
  loadCurrentStep();
  setRulesTab('tutorials');
}

function loadCurrentStep() {
  if (!activeLesson) return;
  const st = activeLesson.steps[activeStepIdx];
  curHand = st.hand();
  curTable = st.table ? analyzeCombo(st.table()) : null;
  curTableBy = st.tableBy || null;
  selectedUids = new Set();
  feedback = null;
  stepCleared = false;
  lessonCompleted = false;
}

function renderTutorialHub(container) {
  const done = getCompletedIds();
  const basics = TUTORIAL_LESSONS.filter(l => l.track === 'basics');
  const strats = TUTORIAL_LESSONS.filter(l => l.track === 'strategy');
  const bDone = basics.filter(l => done.includes(l.id)).length;
  const sDone = strats.filter(l => done.includes(l.id)).length;

  const renderCardItem = (l) => {
    const isDone = done.includes(l.id);
    return `<button type="button" class="tut-lesson-card ${isDone ? 'done' : ''} ${l.track}" data-tut-open="${l.id}">
      <span class="tut-lesson-num">${isDone ? '✓' : l.num}</span>
      <span class="tut-lesson-body">
        <span class="tut-lesson-title">${l.title}</span>
        <span class="tut-lesson-sub">${l.summary}</span>
      </span>
      <span class="tut-lesson-go">${isDone ? 'REPLAY' : 'START ▶'}</span>
    </button>`;
  };

  container.innerHTML = `
    <div class="tut-track">
      <div class="tut-track-head">
        <div>
          <span class="section-label">Basics Tutorial</span>
          <span class="tut-track-desc">Step-by-step hands-on drills for new players</span>
        </div>
        <span class="tut-prog-pill">${bDone}/${basics.length} DONE</span>
      </div>
      <div class="tut-list">${basics.map(renderCardItem).join('')}</div>
    </div>

    <div class="tut-track">
      <div class="tut-track-head">
        <div>
          <span class="section-label" style="color:#7dd3fc;">Strategy Tutorials <em class="tut-opt-badge">OPTIONAL</em></span>
          <span class="tut-track-desc">Tactical puzzles for Hard AI &amp; Throne Run</span>
        </div>
        <span class="tut-prog-pill cyan">${sDone}/${strats.length} DONE</span>
      </div>
      <div class="tut-list">${strats.map(renderCardItem).join('')}</div>
    </div>
  `;

  container.querySelectorAll('[data-tut-open]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      launchTutorial(btn.dataset.tutOpen);
    });
  });
}

function renderTutorialBoard(container) {
  const lesson = activeLesson;
  const st = lesson.steps[activeStepIdx];
  const isExchange = st.mode === 'exchange';
  const selCards = curHand.filter(c => selectedUids.has(c.uid));
  const selCombo = !isExchange ? analyzeCombo(selCards) : null;
  const legalNow = isExchange
    ? selCards.length === (st.needCount || 2)
    : !!(selCombo && (!st.must3D || selCombo.cards.some(is3D)) && canBeat(selCombo, curTable, st.isRev));

  const nextLessonIdx = TUTORIAL_LESSONS.findIndex(l => l.id === lesson.id) + 1;
  const nextLesson = nextLessonIdx > 0 && nextLessonIdx < TUTORIAL_LESSONS.length ? TUTORIAL_LESSONS[nextLessonIdx] : null;

  const tableHTML = curTable
    ? `<div class="tut-pile-box">
         <span class="tut-pile-who">${curTableBy || 'OPPONENT'} PLAYED</span>
         ${renderMiniHand(curTable.cards, { overlap: -22 })}
         <span class="tut-pile-lbl">${curTable.label}</span>
       </div>`
    : `<div class="tut-pile-empty">
         <span>${isExchange ? 'EXCHANGE: SELECT 2 CARDS TO RETURN' : (st.must3D ? 'ROUND 1 LEAD (INCLUDE 3♦)' : 'TABLE CLEAR — FREE LEAD')}</span>
       </div>`;

  const fbHTML = feedback
    ? `<div class="tut-feedback ${feedback.kind}">${feedback.text}</div>`
    : '';

  const actionsHTML = stepCleared
    ? (lessonCompleted
      ? `<div class="tut-actions-row">
           <button type="button" id="btn-tut-hub2" class="lux-btn">← All Lessons</button>
           ${nextLesson ? `<button type="button" id="btn-tut-next-lesson" class="lux-btn gold">Next: ${nextLesson.title} ▶</button>` : `<button type="button" id="btn-tut-done-close" class="lux-btn gold">Done! Play Now ▶</button>`}
         </div>`
      : `<div class="tut-actions-row">
           <button type="button" id="btn-tut-next-step" class="lux-btn gold" style="padding:9px 22px;">Next Step ▶</button>
         </div>`)
    : `<div class="tut-actions-row">
         <button type="button" id="btn-tut-play" class="lux-btn gold" ${legalNow ? '' : 'disabled'}>
           ${isExchange ? `SEND ${selCards.length}/${st.needCount || 2}` : (legalNow && selCombo ? `PLAY ${selCombo.label}` : 'PLAY')}
         </button>
         ${st.allowPass ? `<button type="button" id="btn-tut-pass" class="lux-btn danger">PASS</button>` : ''}
         <button type="button" id="btn-tut-hint" class="lux-btn cyan">HINT</button>
         <button type="button" id="btn-tut-clear" class="lux-btn" ${selectedUids.size ? '' : 'disabled'}>✕</button>
       </div>`;

  container.innerHTML = `
    <div class="tut-board-top">
      <button type="button" id="btn-tut-back" class="lux-btn" style="padding:5px 10px;font-size:10px;">← All Lessons</button>
      <div class="tut-board-meta">
        <span class="tut-step-badge ${st.isRev ? 'rev' : ''}">${st.badge}</span>
        <strong>${lesson.title}</strong>
      </div>
    </div>

    <div class="tut-coach-box">
      <span class="tut-coach-icon" aria-hidden="true">${lesson.track === 'strategy' ? '♟' : '★'}</span>
      <div class="tut-coach-text">${st.coach}</div>
    </div>

    <div class="tut-felt-arena ${st.isRev ? 'rev' : ''}">
      ${st.isRev ? '<div class="tut-rev-ribbon">⚡ REVOLUTION ORDER: 3 IS STRONGEST • 2 IS WEAKEST</div>' : ''}
      ${tableHTML}
      ${fbHTML}
      <div class="tut-hand-label">YOUR HAND (TAP CARDS TO SELECT)</div>
      <div class="tut-hand-row" id="tut-hand-cards">
        ${curHand.map(c => renderCard(c, { selected: selectedUids.has(c.uid) })).join('')}
      </div>
    </div>

    ${actionsHTML}
  `;

  const backBtn = $('btn-tut-back');
  if (backBtn) backBtn.onclick = () => { sfx.unlock(); sfx.click(); activeLesson = null; renderTutorialsPane(); };

  const hub2 = $('btn-tut-hub2');
  if (hub2) hub2.onclick = () => { sfx.unlock(); sfx.click(); activeLesson = null; renderTutorialsPane(); };

  const nextLessonBtn = $('btn-tut-next-lesson');
  if (nextLessonBtn && nextLesson) nextLessonBtn.onclick = () => { sfx.unlock(); sfx.click(); launchTutorial(nextLesson.id); };

  const doneClose = $('btn-tut-done-close');
  if (doneClose) doneClose.onclick = () => {
    sfx.unlock(); sfx.click();
    activeLesson = null;
    const closeRules = $('btn-close-rules');
    if (closeRules) closeRules.click();
  };

  const nextStepBtn = $('btn-tut-next-step');
  if (nextStepBtn) nextStepBtn.onclick = () => {
    sfx.unlock(); sfx.click();
    activeStepIdx++;
    loadCurrentStep();
    renderTutorialsPane();
  };

  const handEl = $('tut-hand-cards');
  if (handEl && !stepCleared) {
    handEl.querySelectorAll('.p-card').forEach(el => {
      el.addEventListener('click', () => {
        const uid = Number(el.dataset.uid);
        const card = curHand.find(c => c.uid === uid);
        if (!card) return;
        sfx.unlock(); sfx.click();
        if (selectedUids.has(uid)) {
          selectedUids.delete(uid);
        } else if (isExchange) {
          if (selectedUids.size < (st.needCount || 2)) selectedUids.add(uid);
        } else {
          const sc = curHand.filter(c => selectedUids.has(c.uid));
          const nonJ = sc.find(c => !c.isJoker);
          if (sc.length > 0 && !card.isJoker && nonJ && nonJ.baseVal !== card.baseVal) selectedUids.clear();
          selectedUids.add(uid);
        }
        renderTutorialsPane();
      });
    });
  }

  const playBtn = $('btn-tut-play');
  if (playBtn) playBtn.onclick = () => {
    sfx.unlock();
    const chosen = curHand.filter(c => selectedUids.has(c.uid));
    if (isExchange) {
      const res = st.validateExchange(chosen);
      handleStepResult(res, chosen);
    } else {
      const combo = analyzeCombo(chosen);
      if (!combo) return;
      const res = st.validatePlay(combo);
      handleStepResult(res, chosen);
    }
  };

  const passBtn = $('btn-tut-pass');
  if (passBtn) passBtn.onclick = () => {
    sfx.unlock();
    if (typeof st.validatePass === 'function') {
      const res = st.validatePass();
      handleStepResult(res, []);
    }
  };

  const hintBtn = $('btn-tut-hint');
  if (hintBtn) hintBtn.onclick = () => {
    sfx.unlock(); sfx.click();
    feedback = { kind: 'hint', text: `💡 Hint: ${st.hintLabel}` };
    renderTutorialsPane();
  };

  const clrBtn = $('btn-tut-clear');
  if (clrBtn) clrBtn.onclick = () => {
    sfx.unlock(); sfx.click();
    selectedUids.clear();
    renderTutorialsPane();
  };
}

function handleStepResult(res, playedCards) {
  if (!res) return;
  if (res.ok) {
    if (res.sfxName === 'stop8') sfx.stop8();
    else if (res.sfxName === 'snipe') sfx.snipe();
    else if (res.sfxName === 'rev') sfx.rev();
    else if (res.sfxName === 'win') sfx.levelUp();
    else sfx.card();

    const playedUids = new Set(playedCards.map(c => c.uid));
    curHand = curHand.filter(c => !playedUids.has(c.uid));
    selectedUids.clear();
    if (playedCards.length > 0 && activeLesson.steps[activeStepIdx].mode !== 'exchange') {
      curTable = analyzeCombo(playedCards);
      curTableBy = 'YOU';
    }
    stepCleared = true;
    feedback = { kind: 'ok', text: `✓ ${res.msg}` };
    if (activeStepIdx >= activeLesson.steps.length - 1) {
      lessonCompleted = true;
      markLessonComplete(activeLesson.id);
      showToast(`★ Tutorial Complete: ${activeLesson.title}!`, 1800);
    }
  } else {
    sfx.pass();
    selectedUids.clear();
    feedback = { kind: 'err', text: res.msg };
  }
  renderTutorialsPane();
}

export function renderTutorialsPane() {
  const wrap = $('rules-tutorials-stage');
  if (!wrap) return;
  if (activeLesson) renderTutorialBoard(wrap);
  else renderTutorialHub(wrap);
}

export function openRulesAcademy(initialTab = 'guide') {
  activeLesson = null;
  if (initialTab === 'guide') slideIdx = 0;
  setRulesTab(initialTab);
}

export function initRulesAcademy() {
  document.querySelectorAll('.rules-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      activeLesson = null;
      setRulesTab(btn.dataset.rulesTab);
    });
  });
  renderGuideSlide();
  renderTutorialsPane();
}
