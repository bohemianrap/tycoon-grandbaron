import { RANKS, SEAT_COLORS, LADDER_TIERS } from './config.js';
import { analyzeCombo, canBeat, is3S, is3D, cardStr } from './rules.js';
import { sfx, music } from './audio.js';
import { settings, state, persistSettings, clearTimers } from './state.js';
import {
  $, renderCard, renderTable, renderPlayerHand, updateButtons,
  setAfterHandRender, setRevolution, showRevolutionBanner, showSpeech,
  showToast, openModal, closeModal, closeAllModals, stopMoneyFountain, navReplace
} from './ui.js';

/* ==================== CARD FACTORY FOR FAKE GAMEPLAY & LIVE TUTORIALS ==================== */
let tutUid = 9000;
function mkCard(rank, suit = 'S') {
  if (rank === 'JK0' || rank === 'JK') return { uid: tutUid++, rank: 'JOKER', baseVal: 13, suit: 'JR', isJoker: true, jVar: 0 };
  if (rank === 'JK1') return { uid: tutUid++, rank: 'JOKER', baseVal: 13, suit: 'JB', isJoker: true, jVar: 1 };
  const bv = RANKS.indexOf(String(rank));
  return { uid: tutUid++, rank: String(rank), baseVal: bv >= 0 ? bv : 0, suit, isJoker: false };
}

function mkFillerHand(n) {
  const ranks = ['4', '6', '7', '9', '10', 'J', 'Q', 'K'];
  const suits = ['S', 'H', 'D', 'C'];
  return Array.from({ length: n }, (_, i) => mkCard(ranks[i % ranks.length], suits[i % 4]));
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
      '<strong>3–6 players</strong> share a 54-card deck (52 cards + 2 wild Jokers). The 4-player TR Default deals 13–14 cards each.',
      '<strong>3 is the lowest</strong> card and <strong>2 is stronger than Ace</strong> — Jokers sit at the very top.',
      'Be the first to play all your cards to become <strong>♛ Tycoon (+30 pts)</strong>!'
    ]
  },
  {
    kicker: 'SLIDE 2 OF 7 • SETS & +1/-1 GRAB',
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
      'In Classic Rules, play <strong>1, 2, 3, or 4 of a kind</strong> and match the card count on the table (enable the optional <strong>Sequences</strong> House Rule for 3+ same-suit runs!).',
      '<strong>Fast Multi-Select:</strong> Tap a card, then tap its green <strong>+1</strong> top half to grab matching ranks (or <strong>-1</strong> bottom half to deselect).',
      'Round 1 starts with <strong>3♦</strong>. If everyone taps <strong>PASS</strong>, the last player clears the pile for a <strong>Free Lead</strong>!'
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
    kicker: 'SLIDE 7 OF 7 • LIVE PRACTICE & HOUSE RULES',
    title: 'Practice Live or Explore House Rules!',
    renderStage: () => `
      <div class="guide-stage ready">
        <div class="guide-ready-icon" aria-hidden="true">♠ ♥ ♣ ♦</div>
        <div class="guide-ready-title font-display">Learn by Playing</div>
        <p class="guide-ready-sub">Jump onto the real 4-player table with glowing highlights, <strong>+1/-1</strong> multi-card grab coaching, and animated opponents — or browse the <strong>5 Bonus House Rules</strong> visual guides.</p>
        <div class="guide-ready-actions">
          <button type="button" class="lux-btn gold" data-launch-tut="basics_1">▶ Basics Tutorial</button>
          <button type="button" class="lux-btn cyan" data-launch-tut="strat_1">♟ Strategy Puzzles</button>
          <button type="button" class="lux-btn" data-open-hr-slide="0">⚙ House Rules Slides</button>
        </div>
      </div>`,
    points: [
      '<strong>Basics (5 live drills):</strong> 3♦ Lead, Multi-Card <code>+1/-1</code> &amp; Wild Jokers, 8-Stop, 3♠ Snipe, and Revolution.',
      '<strong>Strategy (4 optional puzzles):</strong> Smart Passing, 8-Stop Win-Chains, Bankruptcy Hunting, and Pro Tycoon Exchanges.',
      '<strong>Optional House Rules (5 bonus slides):</strong> Toggle <em>11-Back, Suit Lock, Foul Finish, Sequences</em> &amp; <em>5-Skip</em> in Parlour Match or Private Room!'
    ]
  }
];

/* ==================== 5 BONUS HOUSE RULE VISUAL SLIDE TUTORIALS ==================== */
const HOUSE_RULE_SLIDES = [
  {
    id: 'hr_elevenBack',
    ruleId: 'elevenBack',
    num: '🔄',
    name: '11-Back',
    summary: 'Playing a Jack reverses rank order until the current trick clears.',
    kicker: 'BONUS HOUSE RULE 1 OF 5 • 🔄 11-BACK',
    title: 'Jacks Flip Card Strength for the Trick',
    renderStage: () => `
      <div class="guide-stage rev">
        <div class="guide-stage-tag cyan">🔄 11-BACK ACTIVE — TEMPORARY REVOLUTION!</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who west">WEST PLAYS</span>
            ${renderMiniHand([mkCard('J', 'S')])}
            <span class="guide-callout cyan">🔄 11-BACK ON!</span>
          </div>
          <div class="guide-vs">→</div>
          <div class="guide-actor">
            <span class="guide-who you">YOU BEAT IT ✓</span>
            ${renderMiniHand([mkCard('9', 'H')])}
            <span class="guide-note ok">9♥ beats J♠ now!</span>
          </div>
          <div class="guide-actor dim">
            <span class="guide-who bad">ILLEGAL ✕</span>
            ${renderMiniHand([mkCard('A', 'D')], { crossed: true })}
            <span class="guide-note bad">A♦ is weaker than J!</span>
          </div>
        </div>
      </div>`,
    points: [
      'Playing any <strong>Jack</strong> (single, pair, triple, or a Sequence containing a J) immediately reverses card order (<strong>3</strong> strongest, <strong>2</strong> weakest) for the <strong>rest of the current trick</strong>.',
      'As soon as the trick pile clears, rank order automatically snaps back to normal (or back to permanent Revolution if one is active).',
      '<strong>Pro tip:</strong> During a permanent Revolution, 11-Back temporarily flips the table <em>back to normal</em>! Quad Jacks trigger permanent Revolution without double-canceling.'
    ]
  },
  {
    id: 'hr_suitLock',
    ruleId: 'suitLock',
    num: '🔒',
    name: 'Suit Lock',
    summary: 'Matching the previous play\'s exact suit(s) locks the trick to those suits.',
    kicker: 'BONUS HOUSE RULE 2 OF 5 • 🔒 SUIT LOCK',
    title: 'Match Suits Back-to-Back to Lock the Pile',
    renderStage: () => `
      <div class="guide-stage">
        <div class="guide-stage-tag amber">🔒 SUIT LOCK ACTIVATED: HEARTS (♥) ONLY!</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who west">WEST LEADS</span>
            ${renderMiniHand([mkCard('5', 'H')])}
            <span class="guide-note">5 of Hearts</span>
          </div>
          <div class="guide-vs">→</div>
          <div class="guide-actor">
            <span class="guide-who north">NORTH MATCHES ♥</span>
            ${renderMiniHand([mkCard('9', 'H')])}
            <span class="guide-callout amber">🔒 LOCKED: ♥</span>
          </div>
          <div class="guide-vs">→</div>
          <div class="guide-actor">
            <span class="guide-who you">YOU PLAY ♥ ✓</span>
            ${renderMiniHand([mkCard('K', 'H')])}
            <span class="guide-note ok">Matches ♥ lock!</span>
          </div>
          <div class="guide-actor dim">
            <span class="guide-who bad">BLOCKED ✕</span>
            ${renderMiniHand([mkCard('A', 'S')], { crossed: true })}
            <span class="guide-note bad">Wrong suit (♠)</span>
          </div>
        </div>
      </div>`,
    points: [
      'When someone beats a play using the <strong>exact same suit(s)</strong> (e.g., <code>5♥ → 9♥</code>, or pair <code>6♠6♥ → 9♠9♥</code>), <strong>Suit Lock</strong> engages until the trick clears.',
      'Everyone else must play matching suit(s) — non-matching cards dim automatically in your hand so you can read legal plays at a glance.',
      '<strong>Wildcards &amp; Counters:</strong> Pure Jokers and <strong>3♠ Snipes</strong> on a Single Joker ignore Suit Lock, and wild Jokers inside pairs/triples fill any missing locked suit.'
    ]
  },
  {
    id: 'hr_foulFinish',
    ruleId: 'foulFinish',
    num: '🚫',
    name: 'Foul Finish',
    summary: 'Finishing your hand on a Joker, 8, or strongest rank drops you to Beggar!',
    kicker: 'BONUS HOUSE RULE 3 OF 5 • 🚫 FOUL FINISH',
    title: 'Never Go Out on a Power Finisher Card',
    renderStage: () => `
      <div class="guide-stage">
        <div class="guide-stage-tag red">🚫 BANNED FINISHERS: JOKER • 8 • 2 (OR 3 IN REV)</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who you">SMART FINISH ✓</span>
            ${renderMiniHand([mkCard('2', 'H'), mkCard('9', 'S')], { overlap: -10 })}
            <span class="guide-callout cyan">PLAY 2♥ FIRST → WIN ON 9♠</span>
          </div>
          <div class="guide-vs">vs</div>
          <div class="guide-actor dim">
            <span class="guide-who bad">FOUL OUT ✕</span>
            ${renderMiniHand([mkCard('8', 'C'), mkCard('JK0')], { overlap: -10, crossed: true })}
            <span class="guide-callout red">✕ DROPS TO BEGGAR!</span>
          </div>
        </div>
      </div>`,
    points: [
      'You <strong>cannot end your hand</strong> by playing a <strong>Joker</strong>, an <strong>8</strong>, or the strongest regular rank (<strong>2</strong> normally, or <strong>3</strong> during Revolution / 11-Back) as your final card(s).',
      'If your last play contains a banned finisher, you immediately <strong>Foul Out</strong> and drop straight to the lowest open rank (Beggar, 0 pts)!',
      '<strong>Safety guard:</strong> The Play button turns red and warns <code>⚠ FOUL FINISH</code> whenever your selected cards would cause a foul, so you won\'t trigger it by mistake.'
    ]
  },
  {
    id: 'hr_sequences',
    ruleId: 'sequences',
    num: '📶',
    name: 'Sequences (Stairs)',
    summary: 'Play 3+ consecutive same-suit cards (Jokers wild). 4+ triggers Revolution!',
    kicker: 'BONUS HOUSE RULE 4 OF 5 • 📶 SEQUENCES (STAIRS)',
    title: 'Suited Runs of 3+ Cards — & 4-Card Revolutions',
    renderStage: () => `
      <div class="guide-stage">
        <div class="guide-stage-tag purple">📶 SAME-SUIT RUNS • MATCH LENGTH TO BEAT</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who west">WEST LEADS (3)</span>
            ${renderMiniHand([mkCard('4', 'H'), mkCard('5', 'H'), mkCard('6', 'H')], { overlap: -24 })}
            <span class="guide-note">4♥–5♥–6♥</span>
          </div>
          <div class="guide-vs">→</div>
          <div class="guide-actor">
            <span class="guide-who you">YOU BEAT IT ✓</span>
            ${renderMiniHand([mkCard('8', 'C'), mkCard('9', 'C'), mkCard('10', 'C')], { overlap: -24 })}
            <span class="guide-callout red">CONTAINS 8 → 8-STOP!</span>
          </div>
          <div class="guide-actor">
            <span class="guide-who">WILD GAP</span>
            ${renderMiniHand([mkCard('4', 'D'), mkCard('JK0'), mkCard('6', 'D')], { overlap: -24 })}
            <span class="guide-note ok">Joker fills 5♦!</span>
          </div>
        </div>
      </div>`,
    points: [
      'Lead or beat with <strong>3 or more consecutive cards of the same suit</strong>. Beat an active Sequence with a <strong>same-length</strong> suited run of higher rank (or lower during Revolution / 11-Back).',
      '<strong>Wild Jokers</strong> can fill interior gaps (<code>4♦ + Joker + 6♦</code>) or extend either end of a run.',
      '<strong>Bonus triggers:</strong> Any Sequence of <strong>4+ cards triggers Revolution!</strong> Runs containing an <strong>8</strong> trigger 8-Stop, <strong>J</strong> triggers 11-Back (if ON), and <strong>5</strong> triggers 5-Skip (if ON).'
    ]
  },
  {
    id: 'hr_fiveSkip',
    ruleId: 'fiveSkip',
    num: '⏭',
    name: '5-Skip',
    summary: 'Every 5 played skips one active opponent — skipping everyone clears the pile!',
    kicker: 'BONUS HOUSE RULE 5 OF 5 • ⏭ 5-SKIP',
    title: 'Skip Seats & Steal Free Leads with 5s',
    renderStage: () => `
      <div class="guide-stage">
        <div class="guide-stage-tag purple">⏭ 1 SKIP PER 5 PLAYED • SKIP ALL = FREE LEAD!</div>
        <div class="guide-duel">
          <div class="guide-actor">
            <span class="guide-who you">YOU PLAY PAIR OF 5s</span>
            ${renderMiniHand([mkCard('5', 'S'), mkCard('5', 'D')], { overlap: -22 })}
            <span class="guide-callout purple">⏭ SKIP 2 SEATS!</span>
          </div>
          <div class="guide-vs">→</div>
          <div class="guide-actor dim">
            <span class="guide-who bad">WEST &amp; NORTH</span>
            <div class="guide-skip-pill">⏭ SKIPPED</div>
            <span class="guide-note bad">Lose this turn</span>
          </div>
          <div class="guide-vs">→</div>
          <div class="guide-actor">
            <span class="guide-who east">EAST'S TURN</span>
            <span class="guide-note ok">Next active seat</span>
            <span class="guide-note">Or pile clears if all skipped!</span>
          </div>
        </div>
      </div>`,
    points: [
      'Playing a <strong>5</strong> immediately skips the next active seat. Playing multiple 5s skips <strong>1 seat per 5</strong> (a Pair of 5s skips 2 players; a Triple skips 3!).',
      'If your skip jumps past <strong>every remaining active opponent</strong> (e.g., playing a single 5 in a 1v1 endgame), the pile <strong>clears immediately</strong> and you keep the lead!',
      'Skipped seats are <em>not</em> permanently passed — if the trick loops back around, they can still play. A Sequence containing a 5 skips 1 seat.'
    ]
  }
];

/* ==================== LIVE FULL-TABLE INTERACTIVE TUTORIAL LESSONS ==================== */
const TUTORIAL_LESSONS = [
  /* ----- BASICS TRACK (5 LESSONS) ----- */
  {
    id: 'basics_1',
    track: 'basics',
    num: 1,
    title: '3♦ Lead & Beating a Card',
    summary: 'Open Round 1 with 3♦ on the live table, then beat West\'s play.',
    steps: [
      {
        badge: 'STEP 1/2 • ROUND 1 LEAD',
        round: 1,
        must3D: true,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('3', 'D'), mkCard('5', 'C'), mkCard('9', 'H'), mkCard('Q', 'S')],
        oppCounts: [7, 8, 7],
        tablePlay: null,
        tablePid: null,
        hintLabel: 'Tap 3♦ in your hand, then tap PLAY.',
        getGuidance(sel) {
          if (sel.some(is3D)) {
            return { text: '<strong>3♦</strong> is selected! Now tap the glowing <strong>PLAY</strong> button to lead Round 1.', glowBtn: 'btn-play' };
          }
          return {
            text: 'Welcome to the table! Round 1 always opens with <strong>3♦</strong>. Tap the highlighted <strong>3♦</strong> in your hand.',
            glowFn: c => is3D(c)
          };
        },
        validatePlay(combo) {
          if (combo.cards.some(is3D)) {
            return { ok: true, msg: 'Nice! 3♦ kicks off Round 1 and lands in the center arena.' };
          }
          return { ok: false, msg: 'In Round 1, your opening play must include 3♦! Tap 3♦.' };
        }
      },
      {
        badge: 'STEP 2/2 • BEATING A SINGLE',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('5', 'C'), mkCard('9', 'H'), mkCard('Q', 'S')],
        oppCounts: [6, 8, 7],
        tablePlay: () => [mkCard('9', 'C')],
        tablePid: 1,
        tableSpeech: '9♣!',
        hintLabel: 'Tap Q♠ (stronger than 9♣), then tap PLAY.',
        getGuidance(sel) {
          if (sel.length === 1 && sel[0].baseVal === RANKS.indexOf('Q')) {
            return { text: '<strong>Q♠</strong> beats 9♣! Tap <strong>PLAY Q♠</strong> to take control of the trick.', glowBtn: 'btn-play' };
          }
          return {
            text: 'West just played <strong>9♣</strong> (marked <em>TO BEAT</em>). Lower cards are dimmed — tap your glowing <strong>Q♠</strong> to beat it!',
            glowFn: c => c.baseVal === RANKS.indexOf('Q')
          };
        },
        validatePlay(combo) {
          if (combo.count === 1 && combo.effectiveBaseVal === RANKS.indexOf('Q')) {
            return { ok: true, msg: 'Boom! Q♠ beats 9♣ and puts you in the lead!' };
          }
          return { ok: false, msg: 'Tap Q♠ to beat West\'s 9♣.' };
        }
      }
    ]
  },
  {
    id: 'basics_2',
    track: 'basics',
    num: 2,
    title: 'Multi-Card +1/-1 Grab & Wild Jokers',
    summary: 'Master the +1/-1 split selector for pairs, then pair a wild Joker.',
    steps: [
      {
        badge: 'STEP 1/2 • +1 / -1 MULTI-CARD GRAB',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('5', 'H'), mkCard('10', 'S'), mkCard('10', 'C'), mkCard('A', 'C'), mkCard('JK0'), mkCard('2', 'H')],
        oppCounts: [6, 5, 7],
        tablePlay: () => [mkCard('6', 'S'), mkCard('6', 'D')],
        tablePid: 2,
        tableSpeech: 'PAIR OF 6s!',
        hintLabel: 'Tap a 10, then tap the green +1 top half on that 10 to grab both 10s, then PLAY!',
        getGuidance(sel) {
          const tens = sel.filter(c => !c.isJoker && c.baseVal === RANKS.indexOf('10'));
          if (tens.length === 2 && sel.length === 2) {
            return { text: 'Both <strong>10s</strong> grabbed! Tap <strong>PLAY PAIR OF 10s</strong> to crush North\'s 6s.', glowBtn: 'btn-play' };
          }
          if (tens.length === 1 && sel.length === 1) {
            return {
              text: 'See the <strong>+1 / -1</strong> split on your 10? Tap the glowing <strong>+1</strong> (top half) to grab your second 10 — or <strong>-1</strong> (bottom half) to deselect!',
              glowAdd: true
            };
          }
          return {
            text: 'North played a <strong>Pair of 6s</strong> — you must match 2 cards! Tap either glowing <strong>10</strong> first.',
            glowFn: c => !c.isJoker && c.baseVal === RANKS.indexOf('10')
          };
        },
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('10') && !combo.cards.some(c => c.isJoker)) {
            return { ok: true, msg: 'Slick! You used +1 to grab Pair of 10s and saved your wild Joker!' };
          }
          if (combo.cards.some(c => c.isJoker)) {
            return { ok: false, msg: 'Save your Joker for Step 2! Tap a 10 and use +1 to grab your natural Pair of 10s.' };
          }
          return { ok: false, msg: 'Tap a 10, then tap +1 on its top half to select both 10s!' };
        }
      },
      {
        badge: 'STEP 2/2 • WILD JOKER PAIR',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('5', 'H'), mkCard('A', 'C'), mkCard('JK0'), mkCard('2', 'H')],
        oppCounts: [6, 5, 5],
        tablePlay: () => [mkCard('Q', 'H'), mkCard('Q', 'C')],
        tablePid: 3,
        tableSpeech: 'PAIR OF Qs!',
        hintLabel: 'Tap A♣ and JOKER together to make a wild Pair of Aces.',
        getGuidance(sel) {
          const hasA = sel.some(c => !c.isJoker && c.baseVal === RANKS.indexOf('A'));
          const hasJ = sel.some(c => c.isJoker);
          if (sel.length === 2 && hasA && hasJ) {
            return { text: 'Wild <strong>Pair of Aces</strong> ready! Tap <strong>PLAY PAIR OF As</strong>!', glowBtn: 'btn-play' };
          }
          if (hasA && !hasJ) {
            return { text: 'Now tap your glowing <strong>JOKER</strong> to pair it with A♣ as a wild Ace!', glowFn: c => c.isJoker };
          }
          if (hasJ && !hasA) {
            return { text: 'Now tap <strong>A♣</strong> so your Joker becomes a second Ace!', glowFn: c => !c.isJoker && c.baseVal === RANKS.indexOf('A') };
          }
          return {
            text: 'East dropped a <strong>Pair of Queens</strong>! No natural pair? Combine <strong>A♣ + JOKER</strong> to forge a wild Pair of Aces.',
            glowFn: c => c.isJoker || c.baseVal === RANKS.indexOf('A')
          };
        },
        validatePlay(combo) {
          if (combo.count === 2 && combo.cards.some(c => c.isJoker) && combo.effectiveBaseVal === RANKS.indexOf('A')) {
            return { ok: true, msg: 'Wild Pair of Aces crushes the Queens — and you still kept your 2♥!' };
          }
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('2')) {
            return { ok: false, msg: 'Try pairing A♣ + JOKER instead so you hang onto your mighty 2♥!' };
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
    summary: 'Drop an 8 to wipe the center arena instantly and earn a Free Lead.',
    steps: [
      {
        badge: 'STEP 1/2 • TRIGGER 8-STOP',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('4', 'D'), mkCard('8', 'H'), mkCard('K', 'C'), mkCard('2', 'S')],
        oppCounts: [5, 6, 5],
        tablePlay: () => [mkCard('7', 'S')],
        tablePid: 1,
        tableSpeech: '7♠!',
        hintLabel: 'Tap 8♥ and hit 8-STOP! to wipe the table instantly.',
        getGuidance(sel) {
          if (sel.length === 1 && sel[0].baseVal === RANKS.indexOf('8')) {
            return { text: 'Notice the Play button changed to <strong>8-STOP!</strong> — tap it to clear the pile immediately!', glowBtn: 'btn-play' };
          }
          return {
            text: 'West played <strong>7♠</strong>. Tap your <strong>8♥</strong> (with the red STOP badge) to wipe the table right away!',
            glowFn: c => c.baseVal === RANKS.indexOf('8')
          };
        },
        validatePlay(combo) {
          if (combo.isEight) {
            return { ok: true, msg: '8-STOP! The pile wipes instantly and you keep the lead!', effect: 'stop8' };
          }
          return { ok: false, msg: 'Play 8♥ instead of spending a higher card — 8 clears the table immediately!' };
        }
      },
      {
        badge: 'STEP 2/2 • FREE LEAD',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('4', 'D'), mkCard('K', 'C'), mkCard('2', 'S')],
        oppCounts: [5, 6, 5],
        tablePlay: null,
        tablePid: null,
        hintLabel: 'Select 4♦ and tap PLAY to shed your weakest card on a Free Lead.',
        getGuidance(sel) {
          if (sel.length === 1 && sel[0].baseVal === RANKS.indexOf('4')) {
            return { text: 'Tap <strong>PLAY 4♦</strong> to dump your weak card safely!', glowBtn: 'btn-play' };
          }
          return {
            text: 'The arena cleared — it\'s your <strong>FREE LEAD</strong>! Dump your weakest card (<strong>4♦</strong>) while saving K♣ and 2♠.',
            glowFn: c => c.baseVal === RANKS.indexOf('4')
          };
        },
        validatePlay(combo) {
          if (combo.count === 1 && combo.effectiveBaseVal === RANKS.indexOf('4')) {
            return { ok: true, msg: 'Smart! Using 8-Stop to dump weak cards is a cornerstone Tycoon move.' };
          }
          return { ok: false, msg: 'On a Free Lead, shed your weakest card (4♦) while keeping K♣ and 2♠!' };
        }
      }
    ]
  },
  {
    id: 'basics_4',
    track: 'basics',
    num: 4,
    title: 'Sniping a Joker with 3♠',
    summary: 'Turn the lowest card in the deck into an instant Joker killer.',
    steps: [
      {
        badge: 'STEP 1/1 • 3♠ REVERSAL',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('3', 'S'), mkCard('7', 'D'), mkCard('A', 'H'), mkCard('2', 'C')],
        oppCounts: [4, 3, 5],
        tablePlay: () => [mkCard('JK0')],
        tablePid: 2,
        tableSpeech: 'JOKER!',
        hintLabel: 'Tap the glowing 3♠ and hit 3♠ REVERSAL!',
        getGuidance(sel) {
          if (sel.length === 1 && is3S(sel[0])) {
            return { text: 'Hit <strong>3♠ REVERSAL!</strong> to crush North\'s Single Joker and clear the table!', glowBtn: 'btn-play' };
          }
          return {
            text: 'North slammed a <strong>Single Joker</strong>! Even your 2♣ is dimmed — ONLY <strong>3♠</strong> glows cyan. Tap <strong>3♠</strong>!',
            glowFn: c => is3S(c)
          };
        },
        validatePlay(combo) {
          if (combo.isSingle3S) {
            return { ok: true, msg: '3♠ SNIPE! You crushed the Joker, wiped the arena, and stole the lead!', effect: 'snipe' };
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
    title: 'Triggering a Revolution (+1 Quad)',
    summary: 'Grab 4-of-a-kind with +1 to flip rank order and dominate with 3s.',
    steps: [
      {
        badge: 'STEP 1/2 • QUAD +1 GRAB',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('3', 'C'), mkCard('3', 'H'), mkCard('5', 'S'), mkCard('5', 'H'), mkCard('5', 'D'), mkCard('5', 'C')],
        oppCounts: [4, 5, 4],
        tablePlay: null,
        tablePid: null,
        hintLabel: 'Tap a 5, then tap +1 three times to select all four 5s, and hit REVOLUTION!',
        getGuidance(sel) {
          const fives = sel.filter(c => !c.isJoker && c.baseVal === RANKS.indexOf('5'));
          if (fives.length === 4) {
            return { text: 'All 4 fives locked in! Slam <strong>REVOLUTION!</strong> to flip the entire deck!', glowBtn: 'btn-play' };
          }
          if (fives.length >= 1 && fives.length < 4 && sel.length === fives.length) {
            const left = 4 - fives.length;
            return {
              text: `${fives.length}/4 fives selected — tap the glowing <strong>+1</strong> top half ${left === 1 ? '1 more time' : `${left} more times`} to grab all four 5s!`,
              glowAdd: true
            };
          }
          return {
            text: 'Your hand is full of low cards — flip the game! Tap any <strong>5</strong>, then use <strong>+1</strong> to grab all four 5s.',
            glowFn: c => !c.isJoker && c.baseVal === RANKS.indexOf('5')
          };
        },
        validatePlay(combo) {
          if (combo.isQuad) {
            return { ok: true, msg: '⚡ REVOLUTION! Notice the glowing cyan border — now 3s beat Aces and 2s!', effect: 'rev' };
          }
          return { ok: false, msg: 'Select all four 5s together (tap a 5, then tap +1 until all 4 are lifted) to trigger Revolution!' };
        }
      },
      {
        badge: 'STEP 2/2 • DOMINATE IN REVOLUTION',
        round: 1,
        must3D: false,
        isRev: true,
        allowPass: false,
        hand: () => [mkCard('3', 'C'), mkCard('3', 'H')],
        oppCounts: [4, 5, 2],
        tablePlay: () => [mkCard('6', 'D'), mkCard('6', 'S')],
        tablePid: 3,
        tableSpeech: 'PAIR OF 6s!',
        hintLabel: 'Tap a 3, tap +1 to grab both 3s, and PLAY to finish your hand!',
        getGuidance(sel) {
          if (sel.length === 2) {
            return { text: 'Pair of 3s is unstoppable in Revolution! Tap <strong>PLAY PAIR OF 3s</strong> to go OUT!', glowBtn: 'btn-play' };
          }
          if (sel.length === 1) {
            return { text: 'Tap <strong>+1</strong> on your 3 to grab the second 3!', glowAdd: true };
          }
          return {
            text: '⚡ <strong>REVOLUTION ACTIVE!</strong> East played Pair of 6s — tap a <strong>3</strong> and use <strong>+1</strong> to dominate with Pair of 3s!',
            glowFn: c => c.baseVal === RANKS.indexOf('3')
          };
        },
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('3')) {
            return { ok: true, msg: 'OUT! You turned a low hand into a Revolution victory!', effect: 'win' };
          }
          return { ok: false, msg: 'Grab both 3s with +1 and tap PLAY!' };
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
    summary: 'Know when to PASS instead of burning your 2 too early.',
    steps: [
      {
        badge: 'STRATEGY 1/2 • HOLD YOUR FIRE',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: true,
        hand: () => [mkCard('4', 'C'), mkCard('4', 'D'), mkCard('7', 'H'), mkCard('7', 'S'), mkCard('2', 'D')],
        oppCounts: [5, 6, 5],
        tablePlay: () => [mkCard('K', 'S')],
        tablePid: 1,
        tableSpeech: 'K♠!',
        hintLabel: 'Tap PASS! Burning 2♦ on a single King wastes your only stopper.',
        getGuidance(_sel, hintShown) {
          return {
            text: 'West plays <strong>K♠</strong>. You have two pairs (<strong>4s</strong> &amp; <strong>7s</strong>) plus one <strong>2♦</strong>. Should you burn 2♦ now or <strong>PASS</strong> to keep control for later?',
            glowBtn: hintShown ? 'btn-pass' : null
          };
        },
        validatePlay() {
          return { ok: false, msg: 'Careful! Burning 2♦ on a lone King leaves you helpless later (and Jokers may still be out). Tap PASS instead!', nudgeBtn: 'btn-pass' };
        },
        validatePass() {
          return { ok: true, msg: 'Smart pass! Let opponents burn their Aces & 2s fighting over singles.' };
        }
      },
      {
        badge: 'STRATEGY 2/2 • STRIKE ON PAIRS',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: true,
        hand: () => [mkCard('4', 'C'), mkCard('4', 'D'), mkCard('7', 'H'), mkCard('7', 'S'), mkCard('2', 'D')],
        oppCounts: [3, 5, 4],
        tablePlay: () => [mkCard('5', 'C'), mkCard('5', 'D')],
        tablePid: 1,
        tableSpeech: 'PAIR OF 5s!',
        hintLabel: 'Tap a 7, tap +1 to grab both 7s, and PLAY Pair of 7s!',
        getGuidance(sel) {
          const sevens = sel.filter(c => c.baseVal === RANKS.indexOf('7'));
          if (sevens.length === 2) {
            return { text: 'Tap <strong>PLAY PAIR OF 7s</strong> to shed your pair while keeping 2♦ safe!', glowBtn: 'btn-play' };
          }
          if (sevens.length === 1) {
            return { text: 'Tap <strong>+1</strong> on your 7 to grab the pair!', glowAdd: true };
          }
          return {
            text: 'Patience paid off — West leads a <strong>Pair of 5s</strong>! Grab both <strong>7s</strong> (with <strong>+1</strong>) and beat it cleanly.',
            glowFn: c => c.baseVal === RANKS.indexOf('7')
          };
        },
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('7')) {
            return { ok: true, msg: 'Textbook tempo! You cleared your 7s and still hold 2♦ for the endgame.' };
          }
          return { ok: false, msg: 'Select both 7♥ and 7♠ (tap a 7 then +1) to beat Pair of 5s!' };
        },
        validatePass() {
          return { ok: false, msg: 'Don\'t pass up a clean Pair window — beat the 5s with your Pair of 7s!' };
        }
      }
    ]
  },
  {
    id: 'strat_2',
    track: 'strategy',
    num: 2,
    title: 'The 8-Stop Win-Chain',
    summary: 'Spot an unblockable 8-Stop bridge instead of risking a high single.',
    steps: [
      {
        badge: 'STRATEGY 1/2 • UNBLOCKABLE BRIDGE',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: true,
        hand: () => [mkCard('5', 'S'), mkCard('5', 'H'), mkCard('8', 'D'), mkCard('K', 'S')],
        oppCounts: [3, 2, 3],
        tablePlay: () => [mkCard('7', 'C')],
        tablePid: 2,
        tableSpeech: '7♣!',
        hintLabel: 'Play 8♦! Unlike K♠, nobody can beat an 8-Stop.',
        getGuidance(sel, hintShown) {
          if (sel.length === 1 && sel[0].baseVal === RANKS.indexOf('8')) {
            return { text: 'Hit <strong>8-STOP!</strong> to wipe the arena with zero counterplay!', glowBtn: 'btn-play' };
          }
          return {
            text: 'North plays <strong>7♣</strong>. Playing K♠ risks getting crushed by an Ace or 2! Find the <strong>unblockable</strong> play that guarantees your Free Lead.',
            glowFn: hintShown ? (c => c.baseVal === RANKS.indexOf('8')) : null
          };
        },
        validatePlay(combo) {
          if (combo.isEight) {
            return { ok: true, msg: 'Brilliant! 8-STOP clears the table immediately — nobody can interrupt you!', effect: 'stop8' };
          }
          return { ok: false, msg: 'K♠ can be beaten by an Ace, 2, or Joker — trapping your Pair of 5s! Play 8♦ to wipe the pile unblockably.' };
        },
        validatePass() {
          return { ok: false, msg: 'Never pass when you have a guaranteed 8-Stop bridge! Play 8♦.' };
        }
      },
      {
        badge: 'STRATEGY 2/2 • CLEAR LOW PAIR FIRST',
        round: 1,
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('5', 'S'), mkCard('5', 'H'), mkCard('K', 'S')],
        oppCounts: [3, 2, 3],
        tablePlay: null,
        tablePid: null,
        hintLabel: 'Grab both 5s with +1 and dump them on your Free Lead!',
        getGuidance(sel, hintShown) {
          const fives = sel.filter(c => c.baseVal === RANKS.indexOf('5'));
          if (fives.length === 2) {
            return { text: 'Tap <strong>PLAY PAIR OF 5s</strong> to unload the low pair first!', glowBtn: 'btn-play' };
          }
          if (fives.length === 1) {
            return { text: 'Tap <strong>+1</strong> on your 5 to grab both 5s!', glowAdd: true };
          }
          return {
            text: 'Free Lead with <strong>5♠, 5♥, K♠</strong>! Unload your harder-to-shed <strong>Pair of 5s</strong> first and keep K♠ as your closer.',
            glowFn: hintShown ? (c => c.baseVal === RANKS.indexOf('5')) : null
          };
        },
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('5')) {
            return { ok: true, msg: 'Pro finish! Always unload low pairs on Free Leads so you never get stuck with them.' };
          }
          return { ok: false, msg: 'Leading K♠ leaves you trapped with low 5s! Clear Pair of 5s on your Free Lead instead.' };
        }
      }
    ]
  },
  {
    id: 'strat_3',
    track: 'strategy',
    num: 3,
    title: 'Hunting Bankruptcy (Round 2+)',
    summary: 'Deny the defending Tycoon to drop them straight to 0 points.',
    steps: [
      {
        badge: 'STRATEGY 1/2 • DENY THE TYCOON',
        round: 2,
        prevRoles: ['poor', 'beggar', 'tycoon', 'rich'],
        must3D: false,
        isRev: false,
        allowPass: true,
        hand: () => [mkCard('J', 'S'), mkCard('J', 'H'), mkCard('2', 'C'), mkCard('2', 'D')],
        oppCounts: [4, 2, 5],
        tablePlay: () => [mkCard('9', 'C'), mkCard('9', 'D')],
        tablePid: 1,
        tableSpeech: 'PAIR OF 9s!',
        hintLabel: 'Grab both 2s (tap a 2, then +1) and slam Pair of 2s to freeze out North!',
        getGuidance(sel, hintShown) {
          const twos = sel.filter(c => c.baseVal === RANKS.indexOf('2'));
          if (twos.length === 2) {
            return { text: 'Slam <strong>PLAY PAIR OF 2s</strong> to lock out the defending Tycoon!', glowBtn: 'btn-play' };
          }
          if (twos.length === 1) {
            return { text: 'Tap <strong>+1</strong> on your 2 to grab the Pair of 2s!', glowAdd: true };
          }
          return {
            text: 'Round 2! North is defending <strong>♛ TYCOON</strong> with only <strong>2 cards left</strong>! West played Pair of 9s — slam your unbeatable pair so North can\'t escape!',
            glowFn: hintShown ? (c => c.baseVal === RANKS.indexOf('2')) : null
          };
        },
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('2')) {
            return { ok: true, msg: 'Ruthless! Pair of 2s freezes the whole table — everyone passes!', effect: 'allPass' };
          }
          return { ok: false, msg: 'Pair of Jacks is too risky — the defending Tycoon holds high pairs! Slam 2♣ + 2♦ to lock down the lead.' };
        },
        validatePass() {
          return { ok: false, msg: 'Passing hands the round to the defending Tycoon! Slam 2♣ + 2♦!' };
        }
      },
      {
        badge: 'STRATEGY 2/2 • TRIGGER BANKRUPTCY!',
        round: 2,
        prevRoles: ['poor', 'beggar', 'tycoon', 'rich'],
        must3D: false,
        isRev: false,
        allowPass: false,
        hand: () => [mkCard('J', 'S'), mkCard('J', 'H')],
        oppCounts: [4, 2, 5],
        tablePlay: null,
        tablePid: null,
        hintLabel: 'Grab both Jacks with +1 and PLAY to finish first and Bankrupt North!',
        getGuidance(sel) {
          if (sel.length === 2) {
            return { text: 'Tap <strong>PLAY PAIR OF Js</strong> to go out first and BANKRUPT North!', glowBtn: 'btn-play' };
          }
          if (sel.length === 1) {
            return { text: 'Tap <strong>+1</strong> to grab both Jacks!', glowAdd: true };
          }
          return {
            text: 'Everyone passed! Finish with your <strong>Pair of Jacks</strong> to go out BEFORE the Tycoon and trigger <strong>BANKRUPTCY</strong>!',
            glowFn: c => c.baseVal === RANKS.indexOf('J')
          };
        },
        validatePlay(combo) {
          if (combo.count === 2 && combo.effectiveBaseVal === RANKS.indexOf('J')) {
            return { ok: true, msg: '✕ BANKRUPTCY! You claimed Tycoon (+30) and dropped North straight to 0 pts!', effect: 'bankruptNorth' };
          }
          return { ok: false, msg: 'Grab both Jacks with +1 and tap PLAY to finish the round!' };
        }
      }
    ]
  },
  {
    id: 'strat_4',
    track: 'strategy',
    num: 4,
    title: 'Pro Card Exchange (Tycoon)',
    summary: 'Practice the real Round 2 Exchange modal — keep 3♠ and your sets!',
    steps: [
      {
        badge: 'EXCHANGE PUZZLE • RETURN 2 CARDS',
        mode: 'exchange',
        needCount: 2,
        round: 2,
        prevRoles: ['tycoon', 'rich', 'poor', 'beggar'],
        hand: () => [
          mkCard('3', 'S'), mkCard('4', 'D'), mkCard('5', 'C'), mkCard('5', 'H'),
          mkCard('5', 'D'), mkCard('6', 'C'), mkCard('J', 'S'), mkCard('A', 'H'), mkCard('2', 'D')
        ],
        oppCounts: [13, 13, 13],
        coach: 'You\'re <strong>♛ TYCOON</strong> in Round 2 and must return <strong>2 cards</strong> to the Beggar. Keep your <strong>3♠</strong> (Joker sniper!) and your <strong>Triple 5s</strong> — send back your 2 weakest orphan singles!',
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
let activeBonusSlideIdx = null; // null = Tutorial Hub list, 0..4 = viewing Bonus House Rule slide
let activeLesson = null;
let activeStepIdx = 0;
let stepCleared = false;
let lessonCompleted = false;
let hintShown = false;
let hudFeedback = null; // { kind: 'ok'|'err'|'hint', text }
let nudgeBtnId = null;
let goToTitleCb = null;
let exchangePicked = new Set();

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

/* ==================== RULES MODAL: TABS, VISUAL GUIDE & TUTORIAL PICKER ==================== */
export function setRulesTab(tab, opts = {}) {
  activeTab = (tab === 'tutorials' || tab === 'quick') ? tab : 'guide';
  if (activeTab === 'tutorials' && typeof opts.bonusSlideIdx === 'number') {
    activeBonusSlideIdx = Math.max(0, Math.min(HOUSE_RULE_SLIDES.length - 1, opts.bonusSlideIdx));
  } else if (!opts.keepBonusSlide) {
    activeBonusSlideIdx = null;
  }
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
  else if (activeTab === 'tutorials') renderTutorialHub();
}

export function openBonusHouseRuleSlide(idx = 0) {
  const clamped = Math.max(0, Math.min(HOUSE_RULE_SLIDES.length - 1, Number(idx) || 0));
  setRulesTab('tutorials', { bonusSlideIdx: clamped });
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
        : `<button type="button" id="btn-guide-try" class="lux-btn gold">Try Live Tutorial ▶</button>`}
    </div>
  `;

  const prev = $('btn-guide-prev');
  const next = $('btn-guide-next');
  const tryBtn = $('btn-guide-try');
  if (prev) prev.onclick = () => { sfx.unlock(); sfx.click(); if (slideIdx > 0) { slideIdx--; renderGuideSlide(); } };
  if (next) next.onclick = () => { sfx.unlock(); sfx.click(); if (slideIdx < GUIDE_SLIDES.length - 1) { slideIdx++; renderGuideSlide(); } };
  if (tryBtn) tryBtn.onclick = () => { sfx.unlock(); sfx.click(); launchLiveTutorial('basics_1'); };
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
      launchLiveTutorial(btn.dataset.launchTut);
    });
  });
  wrap.querySelectorAll('[data-open-hr-slide]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      openBonusHouseRuleSlide(Number(btn.dataset.openHrSlide) || 0);
    });
  });
}

function renderBonusHouseRuleSlide(container, idx) {
  const s = HOUSE_RULE_SLIDES[idx] || HOUSE_RULE_SLIDES[0];
  markLessonComplete(s.id);
  const dots = HOUSE_RULE_SLIDES.map((item, i) =>
    `<button type="button" class="guide-dot bonus ${i === idx ? 'active' : ''}" data-hr-dot="${i}" aria-label="${item.name}"></button>`
  ).join('');

  container.innerHTML = `
    <div class="tut-bonus-topbar">
      <button type="button" id="btn-hr-slide-back" class="lux-btn" style="padding:5px 10px;font-size:10.5px;">← All Tutorials</button>
      <span class="tut-prog-pill purple">BONUS SLIDE ${idx + 1}/${HOUSE_RULE_SLIDES.length}</span>
    </div>
    <div class="guide-slide-head">
      <div class="guide-kicker bonus">${s.kicker}</div>
      <h4 class="guide-title font-display">${s.title}</h4>
    </div>
    ${s.renderStage()}
    <ul class="guide-bullets">
      ${s.points.map(p => `<li>${p}</li>`).join('')}
    </ul>
    <div class="guide-nav">
      <button type="button" id="btn-hr-prev" class="lux-btn" ${idx === 0 ? 'disabled' : ''}>‹ Prev</button>
      <div class="guide-dots">${dots}</div>
      ${idx < HOUSE_RULE_SLIDES.length - 1
        ? `<button type="button" id="btn-hr-next" class="lux-btn gold">Next ›</button>`
        : `<button type="button" id="btn-hr-done" class="lux-btn cyan">✓ Back to Tutorials</button>`}
    </div>
  `;

  const backBtn = $('btn-hr-slide-back');
  const prev = $('btn-hr-prev');
  const next = $('btn-hr-next');
  const doneBtn = $('btn-hr-done');
  if (backBtn) backBtn.onclick = () => { sfx.unlock(); sfx.click(); activeBonusSlideIdx = null; renderTutorialHub(); };
  if (prev) prev.onclick = () => { sfx.unlock(); sfx.click(); if (idx > 0) { activeBonusSlideIdx = idx - 1; renderTutorialHub(); } };
  if (next) next.onclick = () => { sfx.unlock(); sfx.click(); if (idx < HOUSE_RULE_SLIDES.length - 1) { activeBonusSlideIdx = idx + 1; renderTutorialHub(); } };
  if (doneBtn) doneBtn.onclick = () => { sfx.unlock(); sfx.click(); activeBonusSlideIdx = null; renderTutorialHub(); };
  container.querySelectorAll('[data-hr-dot]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      activeBonusSlideIdx = Number(btn.dataset.hrDot) || 0;
      renderTutorialHub();
    });
  });
}

export function renderTutorialHub() {
  const container = $('rules-tutorials-stage');
  if (!container) return;
  if (typeof activeBonusSlideIdx === 'number' && HOUSE_RULE_SLIDES[activeBonusSlideIdx]) {
    renderBonusHouseRuleSlide(container, activeBonusSlideIdx);
    return;
  }
  const done = getCompletedIds();
  const basics = TUTORIAL_LESSONS.filter(l => l.track === 'basics');
  const strats = TUTORIAL_LESSONS.filter(l => l.track === 'strategy');
  const bDone = basics.filter(l => done.includes(l.id)).length;
  const sDone = strats.filter(l => done.includes(l.id)).length;
  const hrDone = HOUSE_RULE_SLIDES.filter(s => done.includes(s.id)).length;

  const renderCardItem = (l) => {
    const isDone = done.includes(l.id);
    return `<button type="button" class="tut-lesson-card ${isDone ? 'done' : ''} ${l.track}" data-tut-open="${l.id}">
      <span class="tut-lesson-num">${isDone ? '✓' : l.num}</span>
      <span class="tut-lesson-body">
        <span class="tut-lesson-title">${l.title}</span>
        <span class="tut-lesson-sub">${l.summary}</span>
      </span>
      <span class="tut-lesson-go">${isDone ? 'REPLAY' : 'PLAY ▶'}</span>
    </button>`;
  };

  const renderHouseRuleItem = (s, idx) => {
    const isDone = done.includes(s.id);
    return `<button type="button" class="tut-lesson-card ${isDone ? 'done' : ''} bonus" data-hr-open="${idx}">
      <span class="tut-lesson-num">${isDone ? '✓' : s.num}</span>
      <span class="tut-lesson-body">
        <span class="tut-lesson-title">${s.name}</span>
        <span class="tut-lesson-sub">${s.summary}</span>
      </span>
      <span class="tut-lesson-go">${isDone ? 'VIEW AGAIN' : 'SLIDE ›'}</span>
    </button>`;
  };

  container.innerHTML = `
    <div class="tut-live-note">
      <span>★</span>
      <span>Live tutorials run on the <strong>full game table</strong> with glowing highlights and <strong>+1 / -1</strong> guidance (never affecting saved matches or stats). Below them, explore <strong>Bonus Visual Slides</strong> for all 5 optional House Rules.</span>
    </div>

    <div class="tut-track">
      <div class="tut-track-head">
        <div>
          <span class="section-label">Basics Tutorial</span>
          <span class="tut-track-desc">5 live table drills covering every core rule</span>
        </div>
        <span class="tut-prog-pill">${bDone}/${basics.length} DONE</span>
      </div>
      <div class="tut-list">${basics.map(renderCardItem).join('')}</div>
    </div>

    <div class="tut-track">
      <div class="tut-track-head">
        <div>
          <span class="section-label" style="color:#7dd3fc;">Strategy Tutorials <em class="tut-opt-badge">OPTIONAL</em></span>
          <span class="tut-track-desc">4 tactical puzzles for Hard AI &amp; Throne Run</span>
        </div>
        <span class="tut-prog-pill cyan">${sDone}/${strats.length} DONE</span>
      </div>
      <div class="tut-list">${strats.map(renderCardItem).join('')}</div>
    </div>

    <div class="tut-track">
      <div class="tut-track-head">
        <div>
          <span class="section-label" style="color:#c4b5fd;">House Rules Slides <em class="tut-opt-badge bonus">BONUS</em></span>
          <span class="tut-track-desc">5 visual guides for optional Parlour &amp; Private Room mods (OFF by default)</span>
        </div>
        <span class="tut-prog-pill purple">${hrDone}/${HOUSE_RULE_SLIDES.length} VIEWED</span>
      </div>
      <div class="tut-list">${HOUSE_RULE_SLIDES.map(renderHouseRuleItem).join('')}</div>
    </div>
  `;

  container.querySelectorAll('[data-tut-open]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      launchLiveTutorial(btn.dataset.tutOpen);
    });
  });
  container.querySelectorAll('[data-hr-open]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      activeBonusSlideIdx = Number(btn.dataset.hrOpen) || 0;
      renderTutorialHub();
    });
  });
}

/* ==================== LIVE FULL-TABLE TUTORIAL ENGINE ==================== */
function clearTutorialSpotlights() {
  document.querySelectorAll('.tut-glow-card, .tut-glow-add, .tut-glow-btn').forEach(el => {
    el.classList.remove('tut-glow-card', 'tut-glow-add', 'tut-glow-btn');
  });
}

function buildTutorialPlayers(step) {
  const tier1 = LADDER_TIERS[0];
  const oppNames = ['Coach Sam', 'Tutor Nancy', 'Dealer Queenie'];
  const counts = step.oppCounts || [6, 6, 6];
  const roles = step.prevRoles || ['commoner', 'commoner', 'commoner', 'commoner'];
  const scores = step.round > 1
    ? roles.map(r => r === 'tycoon' ? 30 : r === 'rich' ? 20 : r === 'poor' ? 10 : 0)
    : [0, 0, 0, 0];

  return [0, 1, 2, 3].map(id => ({
    id,
    name: id === 0 ? (settings.names[0] || 'YOU') : oppNames[id - 1],
    color: SEAT_COLORS[id],
    isHuman: id === 0,
    px: id === 0 ? null : (tier1?.px?.[id - 1] || null),
    aiDiff: null,
    aiStyle: 'balanced',
    hand: id === 0 ? step.hand() : mkFillerHand(counts[id - 1]),
    score: scores[id],
    finished: false,
    bankrupt: false,
    roundRole: 'commoner'
  }));
}

export function launchLiveTutorial(lessonId) {
  const found = TUTORIAL_LESSONS.find(l => l.id === lessonId);
  if (!found) return;
  sfx.unlock();
  if (music.enabled && !music.running) music.start();
  stopMoneyFountain();
  clearTimers();
  closeAllModals();

  activeLesson = found;
  activeStepIdx = 0;
  state.tutorialMode = true;
  state.tutorialLabel = `${found.track === 'strategy' ? 'STRATEGY' : 'BASICS'} ${found.num}/${found.track === 'strategy' ? 4 : 5}`;
  state.ladderTier = null;
  state.fastFwd = false;
  if (state.online) state.online.active = false;

  document.body.className = 'mode-game tutorial-active';
  navReplace('game');
  setAfterHandRender(syncLiveTutorialGuidance);
  loadLiveStep();
}

function loadLiveStep() {
  if (!activeLesson) return;
  const st = activeLesson.steps[activeStepIdx];
  clearTimers();
  clearTutorialSpotlights();
  closeModal('modal-exchange', { skipNav: true });

  stepCleared = false;
  lessonCompleted = false;
  hintShown = false;
  hudFeedback = null;
  nudgeBtnId = null;
  exchangePicked = new Set();

  state.round = st.round || 1;
  state.totalRounds = st.round > 1 ? 3 : 1;
  state.isFirstMoveOfRound = !!st.must3D;
  state.prevRoles = st.prevRoles ? st.prevRoles.slice() : ['commoner', 'commoner', 'commoner', 'commoner'];
  state.players = buildTutorialPlayers(st);
  state.turnIdx = 0;
  state.passed = [false, false, false, false];
  state.finishOrder = [];
  state.playedCards = [];
  state.selectedUids.clear();
  state.hintUids.clear();
  state.trickPlays = [null, null, null, null];
  state.lastTrickRecord = null;
  state.lastAnimatedId = null;
  state.lastPlayerId = null;
  setRevolution(!!st.isRev);

  if (st.mode === 'exchange') {
    state.phase = 'exchange';
    state.tablePlay = null;
    renderTable();
    renderTutorialHUD();
    openTutorialExchangeModal(st);
    return;
  }

  state.phase = 'play';
  if (st.tablePlay) {
    const tp = analyzeCombo(st.tablePlay());
    const pid = st.tablePid ?? 1;
    state.tablePlay = tp;
    state.trickPlays[pid] = tp;
    state.lastPlayerId = pid;
    state.lastAnimatedId = pid;
    if (st.tableSpeech) showSpeech(pid, st.tableSpeech);
  } else {
    state.tablePlay = null;
  }

  renderTable();
  syncLiveTutorialGuidance();
}

function syncLiveTutorialGuidance() {
  if (!state.tutorialMode || !activeLesson) return;
  const st = activeLesson.steps[activeStepIdx];
  if (!st || st.mode === 'exchange') return;

  clearTutorialSpotlights();
  const me = state.players[0];
  const sel = me ? me.hand.filter(c => state.selectedUids.has(c.uid)) : [];

  if (!stepCleared && typeof st.getGuidance === 'function') {
    const g = st.getGuidance(sel, hintShown) || {};
    renderTutorialHUD(g.text);

    // Highlight specific cards in #player-hand
    if (typeof g.glowFn === 'function') {
      const handEl = $('player-hand');
      if (handEl && me) {
        me.hand.forEach(c => {
          if (g.glowFn(c) && !state.selectedUids.has(c.uid)) {
            const cardEl = handEl.querySelector(`.p-card[data-uid="${c.uid}"]`);
            if (cardEl) cardEl.classList.add('tut-glow-card');
          }
        });
      }
    }

    // Highlight the +1 top-half button on currently selected card(s)
    if (g.glowAdd) {
      const addZone = document.querySelector('#player-hand .p-card.selected .sel-split-top[data-zone="add"]');
      if (addZone) addZone.classList.add('tut-glow-add');
    }

    // Highlight target action button (PLAY or PASS)
    const btnId = nudgeBtnId || g.glowBtn;
    if (btnId) {
      const b = $(btnId);
      if (b && !b.disabled) b.classList.add('tut-glow-btn');
    }
  } else {
    renderTutorialHUD();
  }
}

function renderTutorialHUD(overrideCoachText) {
  const hud = $('tutorial-hud');
  if (!hud) return;
  if (!state.tutorialMode || !activeLesson) {
    hud.style.display = 'none';
    hud.innerHTML = '';
    return;
  }

  const st = activeLesson.steps[activeStepIdx];
  const nextIdx = TUTORIAL_LESSONS.findIndex(l => l.id === activeLesson.id) + 1;
  const nextLesson = nextIdx > 0 && nextIdx < TUTORIAL_LESSONS.length ? TUTORIAL_LESSONS[nextIdx] : null;
  const coachText = overrideCoachText || st.coach || '';

  let footerHTML = '';
  if (hudFeedback) {
    footerHTML += `<div class="tut-hud-fb ${hudFeedback.kind}">${hudFeedback.text}</div>`;
  }
  if (stepCleared) {
    if (lessonCompleted) {
      footerHTML += `<div class="tut-hud-cta">
        <button type="button" id="btn-hud-lessons" class="lux-btn" style="padding:6px 12px;font-size:11px;">← All Lessons</button>
        ${nextLesson
          ? `<button type="button" id="btn-hud-next-lesson" class="lux-btn gold" style="padding:6px 14px;font-size:11px;">Next: ${nextLesson.title} ▶</button>`
          : `<button type="button" id="btn-hud-finish" class="lux-btn gold" style="padding:6px 14px;font-size:11px;">Done! Back to Menu ▶</button>`}
      </div>`;
    } else {
      footerHTML += `<div class="tut-hud-cta">
        <button type="button" id="btn-hud-next-step" class="lux-btn gold" style="padding:7px 18px;font-size:12px;">Next Step ▶</button>
      </div>`;
    }
  }

  hud.style.display = 'flex';
  hud.innerHTML = `
    <div class="tut-hud-top">
      <div class="tut-hud-title-row">
        <span class="tut-step-badge ${st.isRev ? 'rev' : ''}">${st.badge}</span>
        <strong class="tut-hud-name">${activeLesson.title}</strong>
      </div>
      <div class="tut-hud-btns">
        ${!stepCleared && st.mode !== 'exchange' ? `<button type="button" id="btn-hud-hint" class="lux-btn cyan" style="padding:4px 9px;font-size:10px;">💡 HINT</button>` : ''}
        <button type="button" id="btn-hud-exit" class="lux-btn" style="padding:4px 9px;font-size:10px;">← LESSONS</button>
      </div>
    </div>
    ${coachText ? `<div class="tut-hud-coach">${coachText}</div>` : ''}
    ${footerHTML}
  `;

  const exitBtn = $('btn-hud-exit');
  if (exitBtn) exitBtn.onclick = () => { sfx.unlock(); sfx.click(); exitTutorial({ openHub: true }); };
  const lessonsBtn = $('btn-hud-lessons');
  if (lessonsBtn) lessonsBtn.onclick = () => { sfx.unlock(); sfx.click(); exitTutorial({ openHub: true }); };
  const hintBtn = $('btn-hud-hint');
  if (hintBtn) hintBtn.onclick = () => handleTutorialHint();
  const nextStepBtn = $('btn-hud-next-step');
  if (nextStepBtn) nextStepBtn.onclick = () => {
    sfx.unlock(); sfx.click();
    activeStepIdx++;
    loadLiveStep();
  };
  const nextLessonBtn = $('btn-hud-next-lesson');
  if (nextLessonBtn && nextLesson) nextLessonBtn.onclick = () => {
    sfx.unlock(); sfx.click();
    launchLiveTutorial(nextLesson.id);
  };
  const finishBtn = $('btn-hud-finish');
  if (finishBtn) finishBtn.onclick = () => {
    sfx.unlock(); sfx.click();
    exitTutorial({ openHub: false });
  };
}

function openTutorialExchangeModal(st) {
  const desc = $('exchange-desc');
  const cardsEl = $('exchange-cards');
  const okBtn = $('btn-exchange-ok');
  const need = st.needCount || 2;
  const myHand = state.players[0].hand.slice().sort((a, b) => cardStr(a, false) - cardStr(b, false));

  const renderExchangeBody = () => {
    const fb = hudFeedback
      ? `<div class="tut-hud-fb ${hudFeedback.kind}" style="margin-top:8px;">${hudFeedback.text}</div>`
      : '';
    if (desc) {
      desc.innerHTML = `
        <div class="tut-ex-head">
          <span class="tut-step-badge">${st.badge}</span>
          <div style="display:flex;gap:6px;">
            <button type="button" id="btn-ex-hint" class="lux-btn cyan" style="padding:3px 8px;font-size:10px;">💡 HINT</button>
            <button type="button" id="btn-ex-back" class="lux-btn" style="padding:3px 8px;font-size:10px;">← LESSONS</button>
          </div>
        </div>
        <div style="margin-top:6px;">${st.coach}</div>
        ${fb}
      `;
      const exHint = $('btn-ex-hint');
      if (exHint) exHint.onclick = () => {
        sfx.unlock(); sfx.click();
        hudFeedback = { kind: 'hint', text: `💡 Hint: ${st.hintLabel}` };
        renderExchangeBody();
      };
      const exBack = $('btn-ex-back');
      if (exBack) exBack.onclick = () => {
        sfx.unlock(); sfx.click();
        exitTutorial({ openHub: true });
      };
    }

    if (cardsEl) {
      cardsEl.innerHTML = myHand.map(c => renderCard(c, { selected: exchangePicked.has(c.uid) })).join('');
      cardsEl.querySelectorAll('.p-card').forEach(el => {
        el.addEventListener('click', () => {
          if (stepCleared) return;
          sfx.unlock(); sfx.click();
          const uid = Number(el.dataset.uid);
          if (exchangePicked.has(uid)) exchangePicked.delete(uid);
          else if (exchangePicked.size < need) exchangePicked.add(uid);
          renderExchangeBody();
        });
      });
    }

    if (okBtn) {
      if (stepCleared) {
        okBtn.disabled = false;
        okBtn.textContent = 'DONE! BACK TO LESSONS ▶';
        okBtn.classList.add('tut-glow-btn');
        okBtn.onclick = () => {
          sfx.unlock(); sfx.click();
          exitTutorial({ openHub: true });
        };
      } else {
        okBtn.disabled = exchangePicked.size !== need;
        okBtn.textContent = `CONFIRM (${exchangePicked.size}/${need})`;
        okBtn.classList.toggle('tut-glow-btn', exchangePicked.size === need);
        okBtn.onclick = () => {
          sfx.unlock();
          const chosen = myHand.filter(c => exchangePicked.has(c.uid));
          const res = st.validateExchange(chosen);
          if (res.ok) {
            sfx.levelUp();
            stepCleared = true;
            lessonCompleted = true;
            markLessonComplete(activeLesson.id);
            hudFeedback = { kind: 'ok', text: `✓ ${res.msg}` };
            showToast(`★ Tutorial Complete: ${activeLesson.title}!`, 1800);
          } else {
            sfx.pass();
            exchangePicked.clear();
            hudFeedback = { kind: 'err', text: res.msg };
          }
          renderExchangeBody();
        };
      }
    }
  };

  renderExchangeBody();
  openModal('modal-exchange', { skipNav: true });
}

/* ==================== GAMEPLAY HOOKS CALLED FROM MAIN.JS ==================== */
export function handleTutorialPlay(combo) {
  if (!state.tutorialMode || !activeLesson || stepCleared) return;
  const st = activeLesson.steps[activeStepIdx];
  if (!st || typeof st.validatePlay !== 'function') return;

  const res = st.validatePlay(combo);
  if (!res.ok) {
    sfx.pass();
    state.selectedUids.clear();
    hudFeedback = { kind: 'err', text: res.msg };
    nudgeBtnId = res.nudgeBtn || null;
    renderPlayerHand();
    updateButtons();
    syncLiveTutorialGuidance();
    return;
  }

  // Play succeeded! Animate real cards onto the full table
  nudgeBtnId = null;
  const me = state.players[0];
  const uids = new Set(combo.cards.map(c => c.uid));
  me.hand = me.hand.filter(c => !uids.has(c.uid));
  state.selectedUids.clear();
  state.hintUids.clear();
  state.tablePlay = combo;
  state.trickPlays[0] = combo;
  state.lastPlayerId = 0;
  state.lastAnimatedId = 0;
  state.isFirstMoveOfRound = false;

  if (res.effect === 'stop8') {
    sfx.stop8();
    showSpeech(0, '8-STOP!');
  } else if (res.effect === 'snipe') {
    sfx.snipe();
    showSpeech(0, '3♠ SNIPE!');
  } else if (res.effect === 'rev') {
    sfx.rev();
    setRevolution(true);
    showRevolutionBanner(true);
  } else if (res.effect === 'allPass') {
    sfx.card();
    state.passed = [false, true, true, true];
    showSpeech(1, 'PASS');
    showSpeech(2, 'PASS');
    showSpeech(3, 'PASS');
  } else if (res.effect === 'bankruptNorth') {
    sfx.bankrupt();
    me.finished = true;
    me.roundRole = 'tycoon';
    state.players[2].bankrupt = true;
    state.players[2].roundRole = 'beggar';
    state.players[2].hand = [];
    showSpeech(0, 'OUT!');
    showSpeech(2, 'BANKRUPT!');
  } else if (res.effect === 'win') {
    sfx.levelUp();
    me.finished = true;
    me.roundRole = 'tycoon';
    showSpeech(0, 'OUT!');
  } else {
    sfx.card();
  }

  stepCleared = true;
  hudFeedback = { kind: 'ok', text: `✓ ${res.msg}` };
  if (activeStepIdx >= activeLesson.steps.length - 1) {
    lessonCompleted = true;
    markLessonComplete(activeLesson.id);
    showToast(`★ Tutorial Complete: ${activeLesson.title}!`, 1800);
  }

  clearTutorialSpotlights();
  renderTable();
  renderTutorialHUD();
}

export function handleTutorialPass() {
  if (!state.tutorialMode || !activeLesson || stepCleared) return;
  const st = activeLesson.steps[activeStepIdx];
  if (!st || !st.allowPass || typeof st.validatePass !== 'function') {
    sfx.pass();
    hudFeedback = { kind: 'err', text: 'Try making a play instead of passing in this drill!' };
    renderTutorialHUD();
    return;
  }

  const res = st.validatePass();
  if (!res.ok) {
    sfx.pass();
    hudFeedback = { kind: 'err', text: res.msg };
    renderTutorialHUD();
    return;
  }

  sfx.pass();
  nudgeBtnId = null;
  state.selectedUids.clear();
  state.passed[0] = true;
  showSpeech(0, 'PASS');
  stepCleared = true;
  hudFeedback = { kind: 'ok', text: `✓ ${res.msg}` };
  if (activeStepIdx >= activeLesson.steps.length - 1) {
    lessonCompleted = true;
    markLessonComplete(activeLesson.id);
    showToast(`★ Tutorial Complete: ${activeLesson.title}!`, 1800);
  }

  clearTutorialSpotlights();
  renderTable();
  renderTutorialHUD();
}

export function handleTutorialHint() {
  if (!state.tutorialMode || !activeLesson || stepCleared) return;
  const st = activeLesson.steps[activeStepIdx];
  if (!st) return;
  sfx.unlock();
  sfx.click();
  hintShown = true;
  hudFeedback = { kind: 'hint', text: `💡 Hint: ${st.hintLabel}` };
  syncLiveTutorialGuidance();
}

export function exitTutorial({ openHub = false, fromPop = false } = {}) {
  clearTimers();
  clearTutorialSpotlights();
  setAfterHandRender(null);
  state.tutorialMode = false;
  state.tutorialLabel = '';
  activeLesson = null;
  stepCleared = false;
  lessonCompleted = false;
  hudFeedback = null;
  nudgeBtnId = null;

  const hud = $('tutorial-hud');
  if (hud) {
    hud.style.display = 'none';
    hud.innerHTML = '';
  }
  document.body.classList.remove('tutorial-active');

  if (typeof goToTitleCb === 'function') {
    goToTitleCb({ fromPop, skipNavPop: openHub && !fromPop });
  }
  if (openHub) {
    openRulesAcademy('tutorials');
    openModal('modal-rules', { replaceNav: !fromPop });
  }
}

export function openRulesAcademy(initialTab = 'guide') {
  if (initialTab === 'guide') slideIdx = 0;
  setRulesTab(initialTab);
}

export function initRulesAcademy(opts = {}) {
  if (opts && typeof opts.goToTitle === 'function') goToTitleCb = opts.goToTitle;
  document.querySelectorAll('.rules-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      setRulesTab(btn.dataset.rulesTab);
    });
  });
  const quickHrBtn = $('btn-quick-hr-slides');
  if (quickHrBtn) {
    quickHrBtn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      openBonusHouseRuleSlide(0);
    });
  }
  renderGuideSlide();
  renderTutorialHub();
}
