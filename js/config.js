import { renderCharacterPortrait } from './portraits.js';

/* ==================== 1. CONSTANTS & PURE HELPERS ==================== */
export const SAVE_KEY = 'tycoon_gb_settings_v2';
export const LIVE_KEY = 'tycoon_gb_live_v2';
export const ONLINE_SERVER_STORAGE_KEY = 'tycoon_gb_online_server_v1';
export const DEFAULT_ONLINE_SERVER_URL = 'https://tycoon-grandbaron-rooms.kyle-f-orourke.workers.dev';

export const RANKS = ['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
export const SUITS = [
  { key:'S', sym:'♠', color:'black' }, { key:'C', sym:'♣', color:'black' },
  { key:'D', sym:'♦', color:'red'   }, { key:'H', sym:'♥', color:'red'   }
];
export const VALID_PLAYER_COUNTS = [3, 4, 5, 6];
export const SEAT_COLORS = ['#34d399', '#38bdf8', '#fde047', '#f472b6', '#fb923c', '#c084fc'];
export const SPEED_MS = { fast: 0.55, normal: 1.0, relaxed: 1.5 };
export const DIFF_DESC = {
  easy: 'Casual — breaks sets & misses specials',
  medium: 'Balanced holds & smart 8-Stops',
  hard: 'Serious — preserves sets & high threats',
  super: 'Cutthroat — 1-move lookahead, smart exchanges & Bankruptcy hunts',
  expert: 'Grandmaster — card counting, win-chains & ruthless tempo'
};
export const ROLE_META = {
  commoner: { label:'COMMONER', letter:'C', pts:0,  cls:'role-commoner' },
  upcomm:   { label:'● UP-COMM', letter:'C', pts:30, cls:'role-commoner' },
  locomm:   { label:'○ LO-COMM', letter:'C', pts:20, cls:'role-commoner' },
  tycoon:   { label:'♛ TYCOON', letter:'T', pts:30, cls:'role-tycoon' },
  rich:     { label:'◆ RICH',   letter:'R', pts:20, cls:'role-rich' },
  poor:     { label:'◉ POOR',   letter:'P', pts:10, cls:'role-poor' },
  beggar:   { label:'▽ BEGGAR', letter:'B', pts:0,  cls:'role-beggar' },
  bankrupt: { label:'✕ BANKRUPT', letter:'✕', pts:0, cls:'role-bankrupt' },
  foul:     { label:'✕ FOUL OUT', letter:'✕', pts:0, cls:'role-bankrupt' }
};

/* ==================== OPTIONAL HOUSE RULES (OFF BY DEFAULT — PURE P5R) ==================== */
export const HOUSE_RULES = [
  {
    id: 'elevenBack',
    name: '11-Back',
    short: '11-BACK',
    icon: '🔄',
    desc: 'Playing a Jack (J) reverses card strength until the trick clears.',
    howItWorks: 'Playing any Jack (single, pair, triple, or a Sequence containing a J) immediately flips card rankings upside-down for the rest of the current trick — just like a temporary Revolution (3 becomes strongest, 2 becomes weakest). As soon as the trick pile clears, normal order returns automatically.',
    example: 'You play J♠ → 11-Back activates (🔄 badge appears). Now 9♥ beats J♠, and 3♣ beats everything except Jokers until everyone passes or the pile clears.',
    notes: 'During an active Revolution, 11-Back flips the table temporarily back to normal until the pile clears. Playing a Quad J triggers a permanent Revolution without double-canceling.',
    conflicts: []
  },
  {
    id: 'suitLock',
    name: 'Suit Lock',
    short: 'SUIT LOCK',
    icon: '🔒',
    desc: 'Matching the previous play\'s exact suit(s) locks those suits for the trick.',
    howItWorks: 'If you follow a play using the exact same suit (or exact same set of suits for pairs/triples), Suit Lock activates for the rest of the current trick. Everyone else must match the locked suit(s) until the pile clears.',
    example: 'Player A leads 5♥ and Player B plays 9♥ → Suit Lock (🔒 ♥) activates! Only ♥ cards (or a wild Joker) can be played until the trick clears. For pairs: 6♠6♥ followed by 9♠9♥ locks ♠♥.',
    notes: 'Pure Jokers and 3♠ Snipes on a Single Joker still work during a Suit Lock. Wild Jokers inside pairs/triples fill in any missing locked suit. Only cards matching the lock highlight in your hand.',
    conflicts: []
  },
  {
    id: 'foulFinish',
    name: 'Foul Finish',
    short: 'NO FOUL',
    icon: '🚫',
    desc: 'Finishing on a Joker, 8, or strongest rank (2 / 3 in Rev) fouls you out to last place.',
    howItWorks: 'You cannot win a round by finishing your final card(s) with a power/finisher card: any Joker, any 8, or the strongest non-Joker rank (2 in normal play, or 3 during Revolution / 11-Back). If your final play uses one of those cards, you immediately Foul Out and drop to the lowest remaining rank (Beggar) instead of winning!',
    example: 'You hold [9♠, 2♥]. Play 2♥ first to take the lead, then finish cleanly on 9♠! If you play 9♠ first and finish on 2♥, you Foul Out to Beggar.',
    notes: 'The Play button automatically turns red and warns "⚠ FOUL FINISH" if your selected cards would cause a Foul Out, so you won\'t trigger it by accident.',
    conflicts: []
  },
  {
    id: 'sequences',
    name: 'Sequences (Stairs)',
    short: 'STAIRS',
    icon: '📶',
    desc: 'Play 3+ consecutive same-suit cards (Jokers wild). 4+ triggers Revolution.',
    howItWorks: 'In addition to pairs/triples/quads, you may lead or beat with a run of 3 or more consecutive cards of the same suit. To beat a Sequence on the table, play a same-length suited Sequence with a higher starting rank (or lower during Revolution / 11-Back).',
    example: 'Lead 4♥-5♥-6♥ → can be beaten by 5♠-6♠-7♠ or 8♣-9♣-10♣. Wild Jokers can fill gaps (4♦-JOKER-6♦) or extend either end!',
    notes: 'Any Sequence of 4 or more cards triggers Revolution! Sequences containing an 8 trigger 8-Stop, containing J trigger 11-Back (when ON), and containing 5 trigger 5-Skip (when ON). Tap cards of the same suit in your hand to build a run.',
    conflicts: []
  },
  {
    id: 'fiveSkip',
    name: '5-Skip',
    short: '5-SKIP',
    icon: '⏭',
    desc: 'Playing a 5 skips the next active player (1 skip per 5; skipping all clears).',
    howItWorks: 'Playing a 5 skips the next active player\'s turn immediately. Playing multiple 5s skips 1 active player for each 5 played (a pair of 5s skips 2 players; a triple skips 3). If your skip passes over every remaining active opponent, the trick pile clears and you lead again!',
    example: 'In a 4-player trick, you play Pair of 5s → the next 2 seats are skipped and turn jumps straight to the 3rd seat. With only 2 active players left, a single 5 skips your opponent and clears the pile!',
    notes: 'Skipped players only lose that turn — if the trick comes back around, they can still play. A Sequence containing a 5 skips 1 player (unless it also contains an 8, in which case 8-Stop clears the pile first).',
    conflicts: []
  }
];

export const DEFAULT_HOUSE_RULES = Object.freeze({
  elevenBack: false,
  suitLock: false,
  foulFinish: false,
  sequences: false,
  fiveSkip: false
});

export function getHouseRuleById(id) {
  return HOUSE_RULES.find(r => r.id === id) || null;
}

export function getHouseRuleConflicts(id, currentRules = DEFAULT_HOUSE_RULES) {
  const rule = getHouseRuleById(id);
  if (!rule) return [];
  const conflicts = [];
  for (const other of HOUSE_RULES) {
    if (other.id === id) continue;
    const incompatible = (rule.conflicts && rule.conflicts.includes(other.id)) ||
      (other.conflicts && other.conflicts.includes(id));
    if (incompatible && currentRules && currentRules[other.id]) {
      conflicts.push(other);
    }
  }
  return conflicts;
}

export function sanitizeHouseRules(raw, preferId = null) {
  const out = { ...DEFAULT_HOUSE_RULES };
  if (raw && typeof raw === 'object') {
    for (const r of HOUSE_RULES) {
      out[r.id] = !!raw[r.id];
    }
  }
  // Enforce mutual-exclusion protection if any rule pair declares a conflict
  if (preferId && out[preferId]) {
    for (const c of getHouseRuleConflicts(preferId, out)) {
      out[c.id] = false;
    }
  }
  for (const r of HOUSE_RULES) {
    if (!out[r.id]) continue;
    for (const cid of (r.conflicts || [])) {
      if (out[cid]) out[cid] = false;
    }
  }
  return out;
}

export function toggleHouseRule(currentRules, id) {
  const base = sanitizeHouseRules(currentRules);
  if (!getHouseRuleById(id)) return { rules: base, blockedBy: [] };
  const nextVal = !base[id];
  if (nextVal) {
    const blockedBy = getHouseRuleConflicts(id, base);
    if (blockedBy.length > 0) return { rules: base, blockedBy };
  }
  const next = { ...base, [id]: nextVal };
  return { rules: sanitizeHouseRules(next, nextVal ? id : null), blockedBy: [] };
}

export function getActiveHouseRules(hr) {
  if (!hr || typeof hr !== 'object') return [];
  return HOUSE_RULES.filter(r => !!hr[r.id]);
}

export function formatHouseRulesSummary(hr) {
  const active = getActiveHouseRules(hr);
  if (!active.length) return 'Classic Rules';
  if (active.length === 1) return active[0].name;
  if (active.length === 2) return `${active[0].name} + ${active[1].name}`;
  return `${active.length} House Rules`;
}

export const SEAT_RULES = {
  3: {
    count: 3,
    finishRoles: ['tycoon', 'commoner', 'beggar'],
    pts: { tycoon: 30, commoner: 15, beggar: 0 },
    hasRichPoor: false
  },
  4: {
    count: 4,
    finishRoles: ['tycoon', 'rich', 'poor', 'beggar'],
    pts: { tycoon: 30, rich: 20, poor: 10, beggar: 0 },
    hasRichPoor: true
  },
  5: {
    count: 5,
    finishRoles: ['tycoon', 'rich', 'commoner', 'poor', 'beggar'],
    pts: { tycoon: 40, rich: 30, commoner: 20, poor: 10, beggar: 0 },
    hasRichPoor: true
  },
  6: {
    count: 6,
    finishRoles: ['tycoon', 'rich', 'upcomm', 'locomm', 'poor', 'beggar'],
    pts: { tycoon: 50, rich: 40, upcomm: 30, locomm: 20, poor: 10, beggar: 0 },
    hasRichPoor: true
  }
};

export function normalizePlayerCount(n) {
  const v = Number(n);
  return VALID_PLAYER_COUNTS.includes(v) ? v : 4;
}

export function getSeatRules(playerCount = 4) {
  return SEAT_RULES[normalizePlayerCount(playerCount)] || SEAT_RULES[4];
}

export function getRolePoints(role, playerCount = 4) {
  const rules = getSeatRules(playerCount);
  if (Object.prototype.hasOwnProperty.call(rules.pts, role)) return rules.pts[role];
  return ROLE_META[role]?.pts ?? 0;
}

export function getRoleRankOrder(role, playerCount = 4) {
  const rules = getSeatRules(playerCount);
  const idx = rules.finishRoles.indexOf(role);
  return idx >= 0 ? idx : rules.finishRoles.length;
}

export const THEMES = [
  { id:'emerald', name:'Emerald Vault', c1:'#0d3328', c2:'#d4af37' },
  { id:'noir', name:'Gilded Noir', c1:'#171411', c2:'#e5a93c' },
  { id:'sapphire', name:'Royal Sapphire', c1:'#11264f', c2:'#3b82f6' },
  { id:'burgundy', name:'Burgundy Lounge', c1:'#3b101b', c2:'#f5c542' },
  { id:'ivory', name:'Ivory Estate', c1:'#2e2a24', c2:'#e5d29c' },
  { id:'copper', name:'Midnight Copper', c1:'#2b1a14', c2:'#d97742' }
];
export const FELT_COLORS = [
  { id:'emerald', name:'Classic Emerald', mid:'#0f4d36', edge:'#052116' },
  { id:'crimson', name:'Crimson Velvet', mid:'#5c1420', edge:'#26060b' },
  { id:'sapphire', name:'Royal Sapphire', mid:'#12305c', edge:'#061226' },
  { id:'onyx', name:'Midnight Onyx', mid:'#1f2530', edge:'#0d1016' },
  { id:'burgundy', name:'Burgundy Wine', mid:'#47172d', edge:'#1e0812' },
  { id:'slate', name:'Forest Slate', mid:'#1c3b36', edge:'#0b1917' }
];
export const BGM_TRACKS = [
  { id:'saloon',   name:'Old Saloon' },
  { id:'lounge',   name:'Velvet Lounge' },
  { id:'funk',     name:'Neon Parlour' },
  { id:'showdown', name:'Grand Showdown' }
];

export function migrateBgmId(id) {
  if (id === 'saloon' || id === 'lounge' || id === 'funk' || id === 'showdown') return id;
  if (id === 'jazz' || id === 'lofi') return 'lounge';
  if (id === 'bossa') return 'funk';
  if (id === 'noir') return 'showdown';
  if (typeof id === 'string' && id.startsWith('cas') && id.length === 6) return 'funk';
  return 'saloon';
}

export const PUN_NAMES = [
  'Baron von Bluff','Count Cardula','Ledger Lenny','Goldfinger Greg','Royal Flush Rita',
  'Sir Deals-a-Lot','Penny Loafer Pete','Dividend Dave','Vault Victoria','Bullion Bob',
  'Asset Arthur','Dividend Diana','Escrow Eddie','Cashflow Clara','Midas Mike',
  'Chip Bandit','Monopoly Mae','Tax-Haven Tom','Offshore Olive','Bankroll Ben',
  'Syndicate Sal','High-Yield Hank','Croupier Cooper','Two-Pair Tony','Diamond Dan'
];

/* XP, LEVELING, PRESTIGE & ACHIEVEMENT CONSTANTS */
export const XP_BASE_BY_PLACE = [120, 80, 40, 20, 15, 10];
export const XP_DIFF_MULT = { easy: 0.75, medium: 1.0, hard: 1.4, super: 2.0, expert: 2.6 };
export const XP_ROUND_MULT = { 1: 0.5, 3: 1.0, 5: 1.4 };
export const XP_PLAY_BONUS = {
  snipe: 20,
  revolution: 15,
  stop8: 5,
  stop8MaxCount: 4,
  bankrupt: 30,
  comeback: 35
};
export const MAX_LEVEL = 30;
export const PRESTIGE_STEP_XP = 2000;

export const RANK_TITLES = [
  { minLevel: 1,  title: 'Commoner',        icon: '♣', color: '#94a3b8' },
  { minLevel: 5,  title: 'Parlour Regular', icon: '♦', color: '#38bdf8' },
  { minLevel: 10, title: 'Parlour Ace',     icon: '♠', color: '#34d399' },
  { minLevel: 15, title: 'Card Shark',      icon: '⚡', color: '#a78bfa' },
  { minLevel: 20, title: 'Estate Tycoon',   icon: '◆', color: '#fbbf24' },
  { minLevel: 25, title: 'Grand Baron',     icon: '♛', color: '#f59e0b' },
  { minLevel: 30, title: 'Sovereign',       icon: '👑', color: '#fde047' }
];

export function getRankTitle(level) {
  let out = RANK_TITLES[0];
  for (const r of RANK_TITLES) {
    if (level >= r.minLevel) out = r;
  }
  return out;
}

export function xpForLevel(lv) {
  const n = Math.max(1, Math.floor(lv));
  return Math.round((150 + (n - 1) * 55) / 10) * 10;
}

export function getLevelInfo(totalXp) {
  let rem = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  while (level < MAX_LEVEL) {
    const req = xpForLevel(level);
    if (rem < req) {
      const pct = req > 0 ? Math.min(100, Math.round((rem / req) * 100)) : 0;
      const rank = getRankTitle(level);
      return {
        level, isMax: false, prestige: 0,
        currentXp: rem, neededXp: req, pct,
        rank, badgeLabel: `LV ${level}`
      };
    }
    rem -= req;
    level++;
  }
  const prestige = Math.floor(rem / PRESTIGE_STEP_XP);
  const currentXp = rem % PRESTIGE_STEP_XP;
  const pct = Math.min(100, Math.round((currentXp / PRESTIGE_STEP_XP) * 100));
  const rank = getRankTitle(MAX_LEVEL);
  const badgeLabel = prestige > 0 ? `LV ${MAX_LEVEL} ★${prestige}` : `LV ${MAX_LEVEL} MAX`;
  return {
    level: MAX_LEVEL, isMax: true, prestige,
    currentXp, neededXp: PRESTIGE_STEP_XP, pct,
    rank, badgeLabel
  };
}

/* COLLECTIBLE ACHIEVEMENTS & EQUIPPABLE BADGES */
export const ACHIEVEMENTS = [
  {
    id: 'first_win', name: 'First Crown', icon: '♛', rarity: 'bronze', xp: 200,
    desc: 'Win your first match.',
    progress: (s) => [Math.min(1, s.ledger.wins || 0), 1]
  },
  {
    id: 'silver_lining', name: 'Silver Lining', icon: '🥈', rarity: 'bronze', xp: 350,
    desc: 'Finish 1st or 2nd in 10 matches.',
    progress: (s) => [Math.min(10, s.ledger.top2 || 0), 10]
  },
  {
    id: 'hot_streak_3', name: 'Hot Hand', icon: '🔥', rarity: 'silver', xp: 350,
    desc: 'Reach a 3-match win streak (2nd protects streak!).',
    progress: (s) => [Math.min(3, s.ledger.bestStreak || 0), 3]
  },
  {
    id: 'hot_streak_5', name: 'Untouchable', icon: '☄', rarity: 'gold', xp: 700,
    desc: 'Reach a 5-match win streak.',
    progress: (s) => [Math.min(5, s.ledger.bestStreak || 0), 5]
  },
  {
    id: 'snipe_1', name: 'Jester Slayer', icon: '♠', rarity: 'bronze', xp: 250,
    desc: 'Snipe a Single Joker with the 3♠.',
    progress: (s) => [Math.min(1, s.ledger.snipes || 0), 1]
  },
  {
    id: 'snipe_10', name: 'Ace Marksman', icon: '🎯', rarity: 'gold', xp: 600,
    desc: 'Land 10 lifetime 3♠ Joker Snipes.',
    progress: (s) => [Math.min(10, s.ledger.snipes || 0), 10]
  },
  {
    id: 'rev_1', name: 'Rebel Spark', icon: '⟲', rarity: 'bronze', xp: 200,
    desc: 'Trigger your first Revolution with a 4-of-a-kind.',
    progress: (s) => [Math.min(1, s.ledger.revolutions || 0), 1]
  },
  {
    id: 'rev_15', name: 'Grand Revolutionary', icon: '⚡', rarity: 'gold', xp: 550,
    desc: 'Trigger 15 lifetime Revolutions.',
    progress: (s) => [Math.min(15, s.ledger.revolutions || 0), 15]
  },
  {
    id: 'stops_25', name: 'Tempo Breaker', icon: '✋', rarity: 'silver', xp: 350,
    desc: 'Clear the pile with 25 lifetime 8-Stops.',
    progress: (s) => [Math.min(25, s.ledger.stops8 || 0), 25]
  },
  {
    id: 'bankrupt_1', name: 'Hostile Takeover', icon: '💥', rarity: 'silver', xp: 300,
    desc: 'Force a defending Tycoon into Bankruptcy.',
    progress: (s) => [Math.min(1, s.ledger.bankruptCaused || 0), 1]
  },
  {
    id: 'bankrupt_10', name: 'Vault Wrecker', icon: '🏛', rarity: 'gold', xp: 750,
    desc: 'Cause 10 lifetime Tycoon Bankruptcies.',
    progress: (s) => [Math.min(10, s.ledger.bankruptCaused || 0), 10]
  },
  {
    id: 'comeback_1', name: 'Rags to Riches', icon: '🦅', rarity: 'gold', xp: 450,
    desc: 'Climb from Beggar to Tycoon in the very next round.',
    progress: (s) => [Math.min(1, s.ledger.comebacks || 0), 1]
  },
  {
    id: 'perfect_1', name: 'Flawless Diamond', icon: '◆', rarity: 'diamond', xp: 650,
    desc: 'Sweep Tycoon in every round of a 3R or 5R match.',
    progress: (s) => [Math.min(1, s.ledger.perfectGames || 0), 1]
  },
  {
    id: 'giant_killer', name: 'Giant Killer', icon: '⚔', rarity: 'silver', xp: 500,
    desc: 'Win a match against Super Hard or Expert AI.',
    progress: (s) => {
      const w = (s.ledger.byDiff?.super?.w || 0) + (s.ledger.byDiff?.expert?.w || 0);
      return [Math.min(1, w), 1];
    }
  },
  {
    id: 'ladder_act2', name: 'Dojo Master', icon: '🥋', rarity: 'gold', xp: 800,
    desc: 'Clear all 7 tiers of Throne Run Acts I & II.',
    progress: (s) => {
      const cl = Array.isArray(s.ladder?.clearedTiers) ? s.ladder.clearedTiers : [];
      const n = [1, 2, 3, 4, 5, 6, 7].filter(t => cl.includes(t)).length;
      return [n, 7];
    }
  },
  {
    id: 'ladder_crown', name: 'Parlour Sovereign', icon: '👑', rarity: 'diamond', xp: 1200,
    desc: 'Clear Throne Run Tier 10: Grand Parlour Finale.',
    progress: (s) => {
      const cl = Array.isArray(s.ladder?.clearedTiers) ? s.ladder.clearedTiers : [];
      return [cl.includes(10) ? 1 : 0, 1];
    }
  },
  {
    id: 'apex_shark', name: 'Apex Predator', icon: '🦈', rarity: 'apex', xp: 1800,
    desc: 'Conquer Secret Tier 11: Apex Card Sharks.',
    progress: (s) => {
      const cl = Array.isArray(s.ladder?.clearedTiers) ? s.ladder.clearedTiers : [];
      return [(cl.includes(11) || s.ladder?.apexCrown) ? 1 : 0, 1];
    }
  },
  {
    id: 'veteran_50', name: 'Estate Veteran', icon: '🎖', rarity: 'gold', xp: 600,
    desc: 'Complete 50 matches in any mode.',
    progress: (s) => [Math.min(50, s.ledger.matches || 0), 50]
  }
];

export function getAchievementById(id) {
  return ACHIEVEMENTS.find(a => a.id === id) || null;
}

export function evaluateAchievements(settingsObj) {
  const unlockedSet = new Set(Array.isArray(settingsObj.profile?.achievements) ? settingsObj.profile.achievements : []);
  const newlyUnlocked = [];
  for (const ach of ACHIEVEMENTS) {
    if (unlockedSet.has(ach.id)) continue;
    const [cur, target] = ach.progress(settingsObj);
    if (cur >= target) {
      unlockedSet.add(ach.id);
      newlyUnlocked.push(ach);
    }
  }
  if (newlyUnlocked.length > 0) {
    if (!settingsObj.profile) settingsObj.profile = {};
    settingsObj.profile.achievements = Array.from(unlockedSet);
  }
  return newlyUnlocked;
}

export const AI_STYLE_META = {
  balanced:   { id:'balanced',   label:'Balanced',   short:'BAL', icon:'◆', color:'#cbd5e1', desc:'Classic well-rounded Tycoon play.' },
  blitz:      { id:'blitz',      label:'Tempo Blitz', short:'BLZ', icon:'⚡', color:'#fb923c', desc:'Dumps multi-card combos fast and burns 8-Stops early for tempo.' },
  control:    { id:'control',    label:'Vault Control', short:'CTL', icon:'🛡', color:'#38bdf8', desc:'Passes patiently early, guards 2s/Jokers/8s, and locks down the endgame.' },
  revolution: { id:'revolution', label:'Revolutionary', short:'REV', icon:'⟲', color:'#c084fc', desc:'Hoards triples, Jokers & low cards to flip rank order with Quads.' },
  hunter:     { id:'hunter',     label:'Cutthroat Hunter', short:'HNT', icon:'🎯', color:'#f87171', desc:'Hunts the defending Tycoon for Bankruptcy and snipes Single Jokers with 3♠.' }
};

export const LADDER_ACTS = [
  { id: 1, title: 'ACT I — FOUNDATIONS', sub: 'Increasing AI Strength • Best of 1', tiers: [1, 2, 3] },
  { id: 2, title: 'ACT II — PLAYSTYLE DOJO', sub: 'Master 4 Distinct Playstyles • Best of 3', tiers: [4, 5, 6, 7] },
  { id: 3, title: 'ACT III — THE ROYAL GAUNTLET', sub: 'Escalating Elite AI & Mixed Finale • Best of 5', tiers: [8, 9, 10] },
  { id: 4, title: 'SECRET — APEX PREDATORS', sub: '3 Mixed-Style Expert Sharks • Best of 5', tiers: [11] }
];

/* 33 UNIQUE 16-BIT SNES PIXEL ART CHARACTERS FOR THE 11-TIER LADDER */
export const LADDER_TIERS = [
  /* ACT I: INCREASING AI STRENGTH (BEST OF 1) */
  {
    tier: 1, act: 1, name: 'Penny Parlour', diff: 'easy', diffLabel: 'EASY',
    bestOf: 1, winsNeeded: 1, styleTag: null,
    blurb: 'Warm-up table. Casual AI breaks sets and misses specials.',
    bots: ['Centsational Sam', 'Nickel Nancy', 'Quarter Queenie'],
    styles: ['balanced', 'balanced', 'balanced'],
    px: [
      { img:'./assets/portraits/t1_sam.webp', bg:'#2c1a10', bg2:'#54301c', skin:'#f1c27d', hair:'#b45309', acc:'#f59e0b', suit:'#78350f', hairStyle:'part', hat:'newsboy', collar:'suspenders', expr:'grin', coinPin:true, freckles:true },
      { img:'./assets/portraits/t1_nancy.webp', bg:'#1f2937', bg2:'#3b2644', skin:'#ffdbac', hair:'#64748b', acc:'#f472b6', suit:'#475569', hairStyle:'bob', hat:'bow', collar:'gown', expr:'smile', jaw:'slim', blush:true, lashes:true, earrings:true },
      { img:'./assets/portraits/t1_queenie.webp', bg:'#3b2314', bg2:'#52301b', skin:'#ffdbac', hair:'#e2e8f0', acc:'#94a3b8', suit:'#0f766e', hairStyle:'updo', eyewear:'glasses', collar:'gown', expr:'smile', blush:true }
    ]
  },
  {
    tier: 2, act: 1, name: 'Alley Cat Club', diff: 'medium', diffLabel: 'MEDIUM',
    bestOf: 1, winsNeeded: 1, styleTag: null,
    blurb: 'Step up to Medium AI — smarter holds and timely 8-Stops.',
    bots: ['Scratchy Sal', 'Stray Cat Steve', 'Calico Cleo'],
    styles: ['balanced', 'balanced', 'balanced'],
    px: [
      { img:'./assets/portraits/t2_sal.webp', kind:'cat', bg:'#1c1917', bg2:'#451a1a', skin:'#a8a29e', acc:'#f87171', suit:'#292524', collar:'scarf', eyeColor:'#fbbf24', earNotch:true, scar:true },
      { img:'./assets/portraits/t2_steve.webp', kind:'cat', bg:'#0f172a', bg2:'#164e63', skin:'#64748b', acc:'#00e5ff', suit:'#1e293b', collar:'tie', eyewear:'shades' },
      { img:'./assets/portraits/t2_cleo.webp', kind:'cat', bg:'#163a42', bg2:'#0f282e', skin:'#f8fafc', acc:'#fde047', suit:'#1e293b', collar:'scarf', eyeColor:'#38bdf8' }
    ]
  },
  {
    tier: 3, act: 1, name: 'Rookie Table', diff: 'hard', diffLabel: 'HARD',
    bestOf: 1, winsNeeded: 1, styleTag: null,
    blurb: 'Graduation test against Hard AI that protects sets & high threats.',
    bots: ['Freshman Frank', 'Greenhorn Gina', 'Rookie Rex'],
    styles: ['balanced', 'balanced', 'balanced'],
    px: [
      { img:'./assets/portraits/t3_frank.webp', bg:'#064e3b', bg2:'#065f46', skin:'#f1c27d', hair:'#713f12', acc:'#34d399', suit:'#047857', hairStyle:'part', hat:'visor', collar:'suspenders', expr:'grin', freckles:true },
      { img:'./assets/portraits/t3_gina.webp', bg:'#14532d', bg2:'#166534', skin:'#ffdbac', hair:'#5c2808', acc:'#4ade80', suit:'#166534', hairStyle:'pigtails', hat:'bow', collar:'gown', expr:'smile', jaw:'slim', blush:true, lashes:true },
      { img:'./assets/portraits/t3_rex.webp', bg:'#0f3d3e', bg2:'#134e4a', skin:'#eab308', hair:'#ca8a04', acc:'#34d399', suit:'#15803d', hat:'visor', collar:'suspenders', expr:'grin' }
    ]
  },

  /* ACT II: PLAYSTYLE DOJO (4 DISTINCT PLAYSTYLES • BEST OF 3) */
  {
    tier: 4, act: 2, name: 'Brass Ring Bar', diff: 'hard', diffLabel: 'HARD',
    bestOf: 3, winsNeeded: 2, styleTag: 'blitz',
    blurb: 'Tempo Blitz — dumps pairs/triples fast and burns 8-Stops early.',
    bots: ['Margarita Mike', 'Barstool Barb', 'Barfly Bandit'],
    styles: ['blitz', 'blitz', 'blitz'],
    px: [
      { img:'./assets/portraits/t4_mike.webp', bg:'#7c2d12', bg2:'#9a3412', skin:'#e0ac69', hair:'#1c1917', acc:'#fbbf24', suit:'#0284c7', hairStyle:'pomp', stache:'handlebar', collar:'tie', expr:'wink', motif:'rays' },
      { img:'./assets/portraits/t4_barb.webp', bg:'#701a75', bg2:'#86198f', skin:'#ffdbac', hair:'#c2410c', acc:'#f472b6', suit:'#86198f', hairStyle:'waves', hat:'bow', collar:'gown', expr:'smirk', jaw:'slim', lashes:true, lipstick:'#e11d48', earrings:true },
      { img:'./assets/portraits/t4_bandit.webp', bg:'#451a03', bg2:'#713f12', skin:'#9ca3af', hair:'#374151', acc:'#ef4444', suit:'#78350f', hat:'newsboy', collar:'tux', expr:'smirk' }
    ]
  },
  {
    tier: 5, act: 2, name: 'Velvet Rope', diff: 'hard', diffLabel: 'HARD',
    bestOf: 3, winsNeeded: 2, styleTag: 'control',
    blurb: 'Vault Control — passes early, hoards 2s/Jokers, and locks down the endgame.',
    bots: ['Bouncer Ben', 'VIP Vera', 'Velvet Vince'],
    styles: ['control', 'control', 'control'],
    px: [
      { img:'./assets/portraits/t5_ben.webp', bg:'#111827', bg2:'#1f2937', skin:'#8d5524', hair:'#000000', acc:'#38bdf8', suit:'#090d16', hairStyle:'bald', eyewear:'shades', collar:'tux', expr:'stern', jaw:'square', earpiece:true },
      { img:'./assets/portraits/t5_vera.webp', bg:'#4c0519', bg2:'#881337', skin:'#ffdbac', hair:'#facc15', acc:'#fb7185', suit:'#881337', hairStyle:'waves', hat:'tiara', collar:'gown', expr:'sly', jaw:'slim', lashes:true, lipstick:'#be123c', earrings:true, motif:'diamond' },
      { img:'./assets/portraits/t5_vince.webp', bg:'#312e81', bg2:'#4c1d95', skin:'#f1c27d', hair:'#1e1b4b', acc:'#c084fc', suit:'#3730a3', hairStyle:'pomp', beard:'goatee', eyewear:'glasses', collar:'ascot', expr:'smirk' }
    ]
  },
  {
    tier: 6, act: 2, name: 'Silver Fox Suite', diff: 'hard', diffLabel: 'HARD',
    bestOf: 3, winsNeeded: 2, styleTag: 'revolution',
    blurb: 'Revolutionaries — hoard triples, Jokers & low cards to flip the hierarchy.',
    bots: ['Whisker Walt', 'Sterling Sue', 'Baron Badger'],
    styles: ['revolution', 'revolution', 'revolution'],
    px: [
      { img:'./assets/portraits/t6_walt.webp', bg:'#1e293b', bg2:'#334155', skin:'#f1c27d', hair:'#e2e8f0', acc:'#cbd5e1', suit:'#334155', hairStyle:'part', beard:'chops', stache:'handlebar', eyewear:'monocle', collar:'tux', expr:'sly', motif:'diamond' },
      { img:'./assets/portraits/t6_sue.webp', bg:'#0f172a', bg2:'#1e293b', skin:'#ffdbac', hair:'#e2e8f0', acc:'#f8fafc', suit:'#475569', hairStyle:'updo', eyewear:'cateye', collar:'gown', pearls:true, expr:'smile', jaw:'slim', lashes:true, earrings:true },
      { img:'./assets/portraits/t6_badger.webp', bg:'#1e1b4b', bg2:'#312e81', skin:'#e2e8f0', hair:'#18181b', acc:'#fbbf24', suit:'#0f172a', hat:'tophat', eyewear:'monocle', collar:'tux', expr:'sly' }
    ]
  },
  {
    tier: 7, act: 2, name: 'Gold Dust Hall', diff: 'hard', diffLabel: 'HARD',
    bestOf: 3, winsNeeded: 2, styleTag: 'hunter',
    blurb: 'Cutthroat Hunters — snipe Jokers with 3♠ and hunt the Tycoon for Bankruptcy.',
    bots: ['Midas Max', 'Bullion Bella', 'Hawkeye Hank'],
    styles: ['hunter', 'hunter', 'hunter'],
    px: [
      { img:'./assets/portraits/t7_max.webp', bg:'#451a03', bg2:'#854d0e', skin:'#f1c27d', hair:'#facc15', acc:'#fef08a', suit:'#78350f', hairStyle:'spiky', eyewear:'gold_shades', collar:'royal', expr:'grin', motif:'rays' },
      { img:'./assets/portraits/t7_bella.webp', bg:'#422006', bg2:'#713f12', skin:'#e0ac69', hair:'#18181b', acc:'#fde047', suit:'#422006', hairStyle:'bob', hat:'tiara', collar:'gown', pearls:true, expr:'fierce', jaw:'slim', lashes:true, lipstick:'#9f1239', earrings:true },
      { img:'./assets/portraits/t7_hank.webp', bg:'#451a03', bg2:'#5c2108', skin:'#92400e', hair:'#451a03', acc:'#facc15', suit:'#292524', hat:'fedora', collar:'scarf', expr:'fierce' }
    ]
  },

  /* ACT III: ESCALATING ELITE AI STRENGTH & MIXED FINALE (BEST OF 5) */
  {
    tier: 8, act: 3, name: 'Diamond Syndicate', diff: 'super', diffLabel: 'SUPER HARD',
    bestOf: 5, winsNeeded: 3, styleTag: null,
    blurb: 'Full Best-of-5 gauntlet. Super Hard AI with lookahead & smart exchanges.',
    bots: ['Carat Claire', 'Facet Felix', 'Ice-Cold Ivan'],
    styles: ['balanced', 'balanced', 'balanced'],
    px: [
      { img:'./assets/portraits/t8_claire.webp', bg:'#0c4a6e', bg2:'#0284c7', skin:'#ffdbac', hair:'#e0f2fe', acc:'#00e5ff', suit:'#0369a1', hairStyle:'waves', hat:'tiara', collar:'gown', expr:'sly', jaw:'slim', eyeColor:'#0284c7', lashes:true, earrings:true, motif:'diamond' },
      { img:'./assets/portraits/t8_felix.webp', bg:'#172554', bg2:'#1e3a8a', skin:'#f1c27d', hair:'#0f172a', acc:'#7dd3fc', suit:'#1e3a8a', hairStyle:'part', hat:'tophat', collar:'tux', expr:'grin', motif:'diamond' },
      { img:'./assets/portraits/t8_ivan.webp', bg:'#0f172a', bg2:'#0c4a6e', skin:'#1e293b', hair:'#0f172a', acc:'#38bdf8', suit:'#0f172a', hat:'tophat', eyewear:'monocle', collar:'tux', expr:'fierce' }
    ]
  },
  {
    tier: 9, act: 3, name: 'Gilded Tycoons', diff: 'expert', diffLabel: 'ELITE (SUPER+)',
    bestOf: 5, winsNeeded: 3, styleTag: null,
    blurb: 'Two card-counting Experts flank a Super Hard baron on the road to the throne.',
    bots: ['Baroness Bea', 'Monopoly Monty', 'Pork-Barrel Percy'],
    botDiffs: ['expert', 'super', 'expert'],
    styles: ['balanced', 'balanced', 'balanced'],
    px: [
      { img:'./assets/portraits/t9_bea.webp', bg:'#3b0764', bg2:'#6b21a8', skin:'#ffdbac', hair:'#4c1d95', acc:'#ffd700', suit:'#581c87', hairStyle:'royal', hat:'crown', collar:'royal', expr:'sly', jaw:'slim', lashes:true, lipstick:'#9d174d', earrings:true, motif:'rays' },
      { img:'./assets/portraits/t9_monty.webp', bg:'#18181b', bg2:'#3f3f46', skin:'#f1c27d', hair:'#f8fafc', acc:'#fde047', suit:'#09090b', hairStyle:'part', hat:'tophat', stache:'walrus', eyewear:'monocle', collar:'tux', expr:'smirk', motif:'deco' },
      { img:'./assets/portraits/t9_percy.webp', bg:'#450a0a', bg2:'#7f1d1d', skin:'#f9a8d4', hair:'#18181b', acc:'#f59e0b', suit:'#18181b', hat:'tophat', stache:'handlebar', collar:'tux', expr:'sly' }
    ]
  },
  {
    tier: 10, act: 3, name: 'Grand Parlour Finale', diff: 'expert', diffLabel: 'EXPERT • MIXED',
    bestOf: 5, winsNeeded: 3, styleTag: 'mixed', finale: true,
    blurb: '3 Expert Grandmasters playing 3 different styles — unpredictable & ruthless.',
    bots: ['Duchess Diana', 'Sovereign Sid', 'Emperor Leo'],
    botDiffs: ['expert', 'expert', 'expert'],
    styles: ['control', 'revolution', 'blitz'],
    px: [
      { img:'./assets/portraits/t10_diana.webp', bg:'#4c0519', bg2:'#881337', skin:'#ffdbac', hair:'#7f1d1d', acc:'#ffd700', suit:'#9f1239', hairStyle:'royal', hat:'crown', collar:'royal', expr:'fierce', jaw:'slim', eyeColor:'#b91c1c', lashes:true, lipstick:'#be123c', earrings:true, motif:'rays' },
      { img:'./assets/portraits/t10_sid.webp', bg:'#1c1917', bg2:'#451a03', skin:'#f1c27d', hair:'#e2e8f0', acc:'#f59e0b', suit:'#292524', hairStyle:'pomp', eyewear:'monocle', beard:'goatee', collar:'royal', expr:'sly', motif:'diamond' },
      { img:'./assets/portraits/t10_leo.webp', bg:'#0f172a', bg2:'#3b2809', skin:'#f59e0b', hair:'#b45309', acc:'#fef08a', suit:'#1e293b', hairStyle:'royal', hat:'emperor', beard:'regal', collar:'royal', expr:'fierce', jaw:'square', eyeColor:'#d97706', motif:'rays' }
    ]
  }
];

export const SECRET_TIER_11 = {
  tier: 11, act: 4, name: 'Apex Card Sharks', diff: 'expert', diffLabel: 'APEX EXPERT',
  bestOf: 5, winsNeeded: 3, styleTag: 'mixed', secret: true,
  blurb: '3 Apex Expert predators — Hunter, Revolutionary & Blitz — hunting your crown.',
  bots: ['Great White Greg', 'Hammerhead Hannah', 'Blacktip Blade'],
  botDiffs: ['expert', 'expert', 'expert'],
  styles: ['hunter', 'revolution', 'blitz'],
  px: [
    { img:'./assets/portraits/t11_greg.webp', kind:'shark', sharkSpecies:'greatwhite', bg:'#020617', bg2:'#1e1b4b', skin:'#94a3b8', acc:'#ef4444', suit:'#0f172a' },
    { img:'./assets/portraits/t11_hannah.webp', kind:'shark', sharkSpecies:'hammerhead', bg:'#09040c', bg2:'#3b0764', skin:'#64748b', acc:'#00e5ff', suit:'#1e293b' },
    { img:'./assets/portraits/t11_blade.webp', kind:'shark', sharkSpecies:'mako', bg:'#030712', bg2:'#0c4a6e', skin:'#1e293b', acc:'#facc15', suit:'#0f172a' }
  ]
};

export function getLadderTierInfo(tierNum) {
  if (tierNum === 11) return SECRET_TIER_11;
  return LADDER_TIERS.find(t => t.tier === tierNum) || LADDER_TIERS[0];
}

export function makePixelAvatar(spec, size = 36) {
  return renderCharacterPortrait(spec, size);
}

export const CARD_BACKS = [
  { id:'bullion', name:'Gold Bullion', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#1a1406"/><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#d4af37" stroke-width="3"/><polygon points="40,20 62,58 40,96 18,58" fill="#d4af37"/><polygon points="40,32 52,58 40,84 28,58" fill="#1a1406"/><text x="40" y="64" text-anchor="middle" fill="#f5d76e" font-size="18" font-weight="900">$</text></svg>` },
  { id:'velvet', name:'Emerald Velvet', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#072b20"/><rect x="6" y="6" width="68" height="104" rx="4" fill="none" stroke="#34d399" stroke-width="2.5"/><circle cx="40" cy="58" r="22" fill="none" stroke="#f5d76e" stroke-width="2"/><polygon points="40,28 48,50 70,58 48,66 40,88 32,66 10,58 32,50" fill="#f5d76e" opacity="0.85"/></svg>` },
  { id:'crown', name:'Royal Crown', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#101d3b"/><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#f5c542" stroke-width="2.5"/><path d="M18 72 L22 44 L34 56 L40 38 L46 56 L58 44 L62 72 Z" fill="#f5c542" stroke="#000" stroke-width="2"/><rect x="18" y="75" width="44" height="7" rx="2" fill="#f5c542"/></svg>` },
  { id:'pinstripe', name:'Pinstripe Suit', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#141418"/><path d="M10 0 V116 M22 0 V116 M34 0 V116 M46 0 V116 M58 0 V116 M70 0 V116" stroke="#d4af37" stroke-width="1" opacity="0.45"/><rect x="6" y="6" width="68" height="104" rx="4" fill="none" stroke="#e5e7eb" stroke-width="2"/><rect x="24" y="40" width="32" height="36" fill="#141418" stroke="#d4af37" stroke-width="2"/><text x="40" y="65" text-anchor="middle" fill="#f5d76e" font-size="16" font-weight="900">GB</text></svg>` },
  { id:'vault', name:'Diamond Vault', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#1c1917"/><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#a8a29e" stroke-width="3"/><circle cx="40" cy="58" r="26" fill="none" stroke="#d4af37" stroke-width="4"/><path d="M40 32 V84 M14 58 H66 M22 40 L58 76 M58 40 L22 76" stroke="#d4af37" stroke-width="2"/><circle cx="40" cy="58" r="8" fill="#d4af37"/></svg>` },
  { id:'banknote', name:'Vintage Banknote', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#1c3024"/><rect x="6" y="6" width="68" height="104" rx="4" fill="none" stroke="#bbf7d0" stroke-width="2" stroke-dasharray="5 3"/><ellipse cx="40" cy="58" rx="22" ry="30" fill="none" stroke="#86efac" stroke-width="2"/><text x="40" y="66" text-anchor="middle" fill="#bbf7d0" font-size="22" font-weight="900">100</text></svg>` },
  { id:'gatsby', name:'Gatsby Sunburst', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#0f0e14"/><path d="M0 0 L80 0 L40 44 Z" fill="#1d180e"/><path d="M0 116 L80 116 L40 72 Z" fill="#1d180e"/><g stroke="#d4af37" stroke-width="1.2" opacity="0.85"><line x1="40" y1="0" x2="40" y2="116"/><line x1="40" y1="0" x2="8" y2="48"/><line x1="40" y1="0" x2="72" y2="48"/><line x1="40" y1="0" x2="22" y2="52"/><line x1="40" y1="0" x2="58" y2="52"/><line x1="40" y1="116" x2="8" y2="68"/><line x1="40" y1="116" x2="72" y2="68"/><line x1="40" y1="116" x2="22" y2="64"/><line x1="40" y1="116" x2="58" y2="64"/></g><path d="M6 12 L14 6 L66 6 L74 12 L74 104 L66 110 L14 110 L6 104 Z" fill="none" stroke="#f5d76e" stroke-width="2"/><path d="M10 15 L16 10 L64 10 L70 15 L70 101 L64 106 L16 106 L10 101 Z" fill="none" stroke="#d4af37" stroke-width="0.9"/><polygon points="40,28 60,58 40,88 20,58" fill="#0f0e14" stroke="#f5d76e" stroke-width="2.2"/><polygon points="40,36 53,58 40,80 27,58" fill="#d4af37"/><polygon points="40,43 48,58 40,73 32,58" fill="#faf3df"/><circle cx="40" cy="58" r="3.5" fill="#0f0e14"/></svg>` },
  { id:'clockwork', name:'Brass Clockwork', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#1d110b"/><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#d97742" stroke-width="2"/><rect x="9" y="9" width="62" height="98" rx="2" fill="none" stroke="#f5be7a" stroke-width="0.9" stroke-dasharray="3 3"/><circle cx="22" cy="28" r="11" fill="none" stroke="#92400e" stroke-width="3" stroke-dasharray="3 2.5"/><circle cx="58" cy="88" r="11" fill="none" stroke="#92400e" stroke-width="3" stroke-dasharray="3 2.5"/><circle cx="58" cy="28" r="8" fill="none" stroke="#b45309" stroke-width="2.5" stroke-dasharray="2.5 2"/><circle cx="22" cy="88" r="8" fill="none" stroke="#b45309" stroke-width="2.5" stroke-dasharray="2.5 2"/><circle cx="40" cy="58" r="24" fill="#140b07" stroke="#d97742" stroke-width="3.5" stroke-dasharray="4 2.5"/><circle cx="40" cy="58" r="19" fill="none" stroke="#f5be7a" stroke-width="1.5"/><g stroke="#f5be7a" stroke-width="1.6"><line x1="40" y1="39" x2="40" y2="77"/><line x1="21" y1="58" x2="59" y2="58"/><line x1="27" y1="45" x2="53" y2="71"/><line x1="53" y1="45" x2="27" y2="71"/></g><circle cx="40" cy="58" r="7" fill="#d97742" stroke="#140b07" stroke-width="1.5"/><circle cx="40" cy="58" r="3.2" fill="#38bdf8"/><text x="40" y="21" text-anchor="middle" fill="#f5be7a" font-size="8" font-weight="800" font-family="serif">XII</text><text x="40" y="102" text-anchor="middle" fill="#f5be7a" font-size="8" font-weight="800" font-family="serif">VI</text></svg>` },
  { id:'waxseal', name:'Ivory Wax Seal', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#f4ede0"/><g stroke="#dfd3bc" stroke-width="0.7"><line x1="12" y1="22" x2="68" y2="22"/><line x1="12" y1="34" x2="68" y2="34"/><line x1="12" y1="82" x2="68" y2="82"/><line x1="12" y1="94" x2="68" y2="94"/></g><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#b89146" stroke-width="2.2"/><rect x="9" y="9" width="62" height="98" rx="2" fill="none" stroke="#b89146" stroke-width="0.9"/><path d="M9 20 H20 V9 M60 9 V20 H71 M9 96 H20 V107 M60 107 V96 H71" fill="none" stroke="#8a6523" stroke-width="1.8"/><circle cx="40" cy="58" r="20.5" fill="#991b1b" stroke="#7f1d1d" stroke-width="2.2" stroke-dasharray="5 2"/><circle cx="40" cy="58" r="16.5" fill="#b91c1c" stroke="#fca5a5" stroke-width="0.8" opacity="0.92"/><circle cx="40" cy="58" r="13" fill="#991b1b" stroke="#f5d76e" stroke-width="1.2"/><text x="40" y="65" text-anchor="middle" fill="#f7e3b5" font-size="19" font-weight="900" font-family="serif">$</text></svg>` },
  { id:'skyscraper', name:'Deco Skyscraper', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#081f24"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#d4af37" stroke-width="2"/><path d="M14 112 V88 H22 V74 H30 V62 L40 50 L50 62 V74 H58 V88 H66 V112 Z" fill="#0f3b44" stroke="#d4af37" stroke-width="1.6"/><path d="M14 4 V28 H22 V42 H30 V54 L40 66 L50 54 V42 H58 V28 H66 V4 Z" fill="#0f3b44" stroke="#d4af37" stroke-width="1.6" opacity="0.88"/><polygon points="40,38 52,58 40,78 28,58" fill="#081f24" stroke="#f5d76e" stroke-width="2"/><polygon points="40,46 46,58 40,70 34,58" fill="#5eead4"/><g fill="#f5d76e"><rect x="38" y="10" width="4" height="16"/><rect x="38" y="90" width="4" height="16"/><rect x="26" y="14" width="3" height="10"/><rect x="51" y="14" width="3" height="10"/><rect x="26" y="92" width="3" height="10"/><rect x="51" y="92" width="3" height="10"/></g></svg>` },
  { id:'kintsugi', name:'Kintsugi Marble', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#ebe5d8"/><polygon points="0,0 48,0 26,52 0,34" fill="#dfd7c5"/><polygon points="80,0 80,62 52,44 48,0" fill="#f5f1e8"/><polygon points="0,116 34,116 56,64 0,80" fill="#d8ceba"/><polygon points="80,116 34,116 56,64 80,82" fill="#e5decb"/><g fill="none" stroke="#c89b3c" stroke-width="2"><path d="M0 34 L26 52 L48 0"/><path d="M26 52 L52 44 L80 62"/><path d="M0 80 L56 64 L34 116"/><path d="M56 64 L80 82"/></g><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#1c1917" stroke-width="2.2"/><polygon points="30,38 50,38 60,48 60,68 50,78 30,78 20,68 20,48" fill="#181615" stroke="#d4af37" stroke-width="2.2"/><polygon points="40,46 50,58 40,70 30,58" fill="#d4af37"/><circle cx="40" cy="58" r="3.5" fill="#faf7f0"/></svg>` },
  { id:'starburst', name:'Phantom Starburst', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#09090c"/><polygon points="40,58 0,0 24,0" fill="#dc2626"/><polygon points="40,58 80,10 80,36" fill="#dc2626"/><polygon points="40,58 80,116 54,116" fill="#dc2626"/><polygon points="40,58 0,104 0,78" fill="#dc2626"/><polygon points="40,58 58,0 70,0" fill="#f8fafc" opacity="0.88"/><polygon points="40,58 22,116 10,116" fill="#f8fafc" opacity="0.88"/><rect x="4" y="4" width="72" height="108" rx="3" fill="none" stroke="#f8fafc" stroke-width="2"/><polygon points="40,26 48,47 70,48 53,61 59,83 40,70 21,83 27,61 10,48 32,47" fill="#09090c" stroke="#f8fafc" stroke-width="2.4"/><polygon points="40,38 45,51 58,52 48,60 51,73 40,65 29,73 32,60 22,52 35,51" fill="#dc2626"/></svg>` },
  { id:'graffiti', name:'Graffiti Crown', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#18181b"/><polygon points="0,0 26,0 0,34" fill="#fde047"/><polygon points="80,116 54,116 80,82" fill="#fde047"/><polygon points="0,92 18,116 0,116" fill="#38bdf8"/><polygon points="80,24 62,0 80,0" fill="#38bdf8"/><rect x="5" y="5" width="70" height="106" rx="3" fill="none" stroke="#fde047" stroke-width="2"/><path d="M18 76 L14 44 L31 57 L42 36 L51 56 L67 42 L62 76 Z" fill="#000" transform="translate(3,3)"/><path d="M18 76 L14 44 L31 57 L42 36 L51 56 L67 42 L62 76 Z" fill="#fde047" stroke="#09090b" stroke-width="2.2"/><polygon points="22,81 62,79 60,87 20,89" fill="#38bdf8" stroke="#09090b" stroke-width="1.8"/><circle cx="41" cy="62" r="4" fill="#ef4444"/></svg>` },
  { id:'guillotine', name:'Crimson Guillotine', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#991b1b"/><polygon points="0,0 80,0 80,34 0,60" fill="#111114"/><polygon points="0,60 80,34 80,43 0,69" fill="#f8fafc"/><polygon points="0,116 80,116 80,56 0,82" fill="#111114"/><polygon points="0,82 80,56 80,47 0,73" fill="#e2e8f0" opacity="0.5"/><rect x="4" y="4" width="72" height="108" rx="3" fill="none" stroke="#f8fafc" stroke-width="2"/><rect x="8" y="8" width="64" height="100" rx="2" fill="none" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 3"/><polygon points="40,36 56,58 40,80 24,58" fill="#111114" stroke="#f8fafc" stroke-width="2.2"/><polygon points="40,44 49,58 40,72 31,58" fill="#dc2626"/></svg>` },
  { id:'jokerchaos', name:'Double Joker Chaos', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#170b2b"/><g><polygon points="6,14 12,20 6,26 0,20" fill="#dc2626"/><polygon points="6,34 12,40 6,46 0,40" fill="#f5c542"/><polygon points="6,54 12,60 6,66 0,60" fill="#7c3aed"/><polygon points="6,74 12,80 6,86 0,80" fill="#dc2626"/><polygon points="6,94 12,100 6,106 0,100" fill="#f5c542"/><polygon points="74,14 80,20 74,26 68,20" fill="#f5c542"/><polygon points="74,34 80,40 74,46 68,40" fill="#dc2626"/><polygon points="74,54 80,60 74,66 68,60" fill="#7c3aed"/><polygon points="74,74 80,80 74,86 68,80" fill="#f5c542"/><polygon points="74,94 80,100 74,106 68,100" fill="#dc2626"/></g><rect x="12" y="8" width="56" height="100" rx="4" fill="#100621" stroke="#f5c542" stroke-width="2"/><path d="M20 50 Q26 24 40 42 Q54 24 60 50 L40 55 Z" fill="#f5c542"/><circle cx="20" cy="49" r="3" fill="#dc2626"/><circle cx="40" cy="30" r="3.2" fill="#dc2626"/><circle cx="60" cy="49" r="3" fill="#dc2626"/><path d="M20 66 Q26 92 40 74 Q54 92 60 66 L40 61 Z" fill="#a855f7"/><circle cx="20" cy="67" r="3" fill="#f5c542"/><circle cx="40" cy="86" r="3.2" fill="#f5c542"/><circle cx="60" cy="67" r="3" fill="#f5c542"/><line x1="16" y1="58" x2="64" y2="58" stroke="#f8fafc" stroke-width="1.4"/></svg>` },
  { id:'prismribbon', name:'Prismatic Ribbon', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#0f172a"/><polygon points="0,28 80,-2 80,14 0,44" fill="#f43f5e"/><polygon points="0,44 80,14 80,30 0,60" fill="#f59e0b"/><polygon points="0,60 80,30 80,46 0,76" fill="#10b981"/><polygon points="0,76 80,46 80,62 0,92" fill="#38bdf8"/><polygon points="0,92 80,62 80,74 0,104" fill="#8b5cf6"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#f8fafc" stroke-width="2.2"/><polygon points="40,32 58,58 40,84 22,58" fill="#0f172a" stroke="#f8fafc" stroke-width="2.2"/><polygon points="40,40 50,58 40,76 30,58" fill="#fef08a"/><polygon points="40,40 50,58 40,58" fill="#ffffff" opacity="0.8"/><polygon points="40,76 30,58 40,58" fill="#f59e0b" opacity="0.7"/><polygon points="14,12 18,17 14,22 10,17" fill="#f8fafc"/><polygon points="66,94 70,99 66,104 62,99" fill="#f8fafc"/></svg>` },
  { id:'prismrefract', name:'Prism Refraction', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#0b101e"/><polygon points="0,62 34,54 34,60 0,70" fill="#f8fafc"/><polygon points="46,48 80,22 80,34 48,52" fill="#f43f5e"/><polygon points="48,52 80,34 80,46 50,56" fill="#f59e0b"/><polygon points="50,56 80,46 80,58 51,60" fill="#fde047"/><polygon points="51,60 80,58 80,70 50,64" fill="#10b981"/><polygon points="50,64 80,70 80,84 48,68" fill="#38bdf8"/><polygon points="48,68 80,84 80,96 46,71" fill="#a855f7"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#f8fafc" stroke-width="2"/><polygon points="40,34 58,74 22,74" fill="#1e293b" stroke="#f8fafc" stroke-width="2.4"/><polygon points="40,38 53,71 40,71" fill="#e0f2fe" opacity="0.22"/><polygon points="40,46 49,68 31,68" fill="none" stroke="#38bdf8" stroke-width="1.2" opacity="0.8"/></svg>` },
  { id:'aurorawave', name:'Aurora Wave', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#0b1120"/><path d="M-4 34 Q24 14, 42 40 T84 44 L84 56 Q56 76, 38 50 T-4 46 Z" fill="#f43f5e"/><path d="M-4 46 Q24 26, 42 52 T84 56 L84 68 Q56 88, 38 62 T-4 58 Z" fill="#f59e0b"/><path d="M-4 58 Q24 38, 42 64 T84 68 L84 80 Q56 100, 38 74 T-4 70 Z" fill="#10b981"/><path d="M-4 70 Q24 50, 42 76 T84 80 L84 92 Q56 112, 38 86 T-4 82 Z" fill="#38bdf8"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#f8fafc" stroke-width="2.2"/><rect x="8" y="8" width="64" height="100" rx="2" fill="none" stroke="#f8fafc" stroke-width="0.8" opacity="0.45"/><polygon points="40,14 42,20 48,22 42,24 40,30 38,24 32,22 38,20" fill="#fef08a"/><polygon points="40,86 42,92 48,94 42,96 40,102 38,96 32,94 38,92" fill="#fef08a"/></svg>` },
  /* ==================== 11 SPECIAL EDITION LADDER TROPHY BACKS ==================== */
  { id:'se_tier1', name:'Penny Mint', unlockTier:1, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#241208"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#d97742" stroke-width="2.6"/><rect x="8" y="8" width="64" height="100" rx="2.5" fill="none" stroke="#f5be7a" stroke-width="1.4" stroke-dasharray="2.5 2.5"/><path d="M12 22 C18 14, 24 14, 30 22 M50 22 C56 14, 62 14, 68 22 M12 94 C18 102, 24 102, 30 94 M50 94 C56 102, 62 102, 68 94" fill="none" stroke="#d97742" stroke-width="1.4"/><path d="M15 38 Q9 58 15 78 M65 38 Q71 58 65 78" fill="none" stroke="#f5be7a" stroke-width="1.6"/><circle cx="40" cy="58" r="24" fill="#7c2d12" stroke="#f5be7a" stroke-width="2.4"/><circle cx="40" cy="58" r="20" fill="#b45309" stroke="#fde68a" stroke-width="1.2" stroke-dasharray="3 2"/><circle cx="40" cy="58" r="15" fill="#92400e" stroke="#f5be7a" stroke-width="1.2"/><text x="40" y="65" text-anchor="middle" fill="#fef3c7" font-size="22" font-weight="900" font-family="serif">¢</text><circle cx="40" cy="18" r="2.2" fill="#fde68a"/><circle cx="40" cy="98" r="2.2" fill="#fde68a"/></svg>` },
  { id:'se_tier2', name:'Alley Cat Night', unlockTier:2, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#121218"/><g fill="#232330"><rect x="4" y="6" width="10" height="12"/><rect x="4" y="22" width="10" height="12"/><rect x="4" y="82" width="10" height="12"/><rect x="4" y="98" width="10" height="12"/><rect x="66" y="6" width="10" height="12"/><rect x="66" y="22" width="10" height="12"/><rect x="66" y="82" width="10" height="12"/><rect x="66" y="98" width="10" height="12"/></g><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#00e5ff" stroke-width="2"/><circle cx="54" cy="24" r="11" fill="#fde047" opacity="0.9"/><circle cx="58" cy="21" r="10" fill="#121218"/><g stroke="#f43f5e" stroke-width="2.4" stroke-linecap="round"><line x1="13" y1="13" x2="29" y2="30"/><line x1="19" y1="11" x2="35" y2="28"/><line x1="25" y1="10" x2="40" y2="25"/><line x1="67" y1="103" x2="51" y2="86"/><line x1="61" y1="105" x2="45" y2="88"/><line x1="55" y1="106" x2="40" y2="91"/></g><polygon points="20,42 32,52 19,59" fill="#27272a" stroke="#00e5ff" stroke-width="1.2"/><polygon points="60,42 48,52 61,59" fill="#27272a" stroke="#00e5ff" stroke-width="1.2"/><ellipse cx="29" cy="60" rx="9.5" ry="5.5" fill="#fde047"/><ellipse cx="51" cy="60" rx="9.5" ry="5.5" fill="#fde047"/><ellipse cx="29" cy="60" rx="2.2" ry="5" fill="#09090b"/><ellipse cx="51" cy="60" rx="2.2" ry="5" fill="#09090b"/><polygon points="40,68 43.5,72 36.5,72" fill="#fb7185"/></svg>` },
  { id:'se_tier3', name:'Rookie Visor', unlockTier:3, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#062c1e"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#34d399" stroke-width="2.6"/><rect x="9" y="9" width="62" height="98" rx="2" fill="none" stroke="#faf7f0" stroke-width="1.2"/><rect x="13" y="13" width="54" height="90" rx="1.5" fill="none" stroke="#34d399" stroke-width="0.9" stroke-dasharray="4 3"/><path d="M16 30 Q40 20 64 30 L60 40 Q40 31 20 40 Z" fill="#10b981" stroke="#faf7f0" stroke-width="1.6"/><path d="M22 28 Q40 21 58 28" fill="none" stroke="#a7f3d0" stroke-width="1.4"/><polygon points="40,44 60,64 40,86 20,64" fill="#041f15" stroke="#fde047" stroke-width="2"/><circle cx="40" cy="57" r="6" fill="#34d399"/><circle cx="33" cy="64" r="6" fill="#34d399"/><circle cx="47" cy="64" r="6" fill="#34d399"/><circle cx="40" cy="71" r="6" fill="#34d399"/><circle cx="40" cy="64" r="3.2" fill="#fde047"/><path d="M40 76 L37 83 H43 Z" fill="#fde047"/><circle cx="17" cy="18" r="2" fill="#fde047"/><circle cx="63" cy="18" r="2" fill="#fde047"/><circle cx="17" cy="98" r="2" fill="#fde047"/><circle cx="63" cy="98" r="2" fill="#fde047"/></svg>` },
  { id:'se_tier4', name:'Brass Ring Blitz', unlockTier:4, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#2a1208"/><g stroke="#3f1c0d" stroke-width="2.2"><line x1="16" y1="0" x2="16" y2="116"/><line x1="32" y1="0" x2="32" y2="116"/><line x1="48" y1="0" x2="48" y2="116"/><line x1="64" y1="0" x2="64" y2="116"/></g><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#f59e0b" stroke-width="2.8"/><rect x="9" y="9" width="62" height="98" rx="2" fill="none" stroke="#fb923c" stroke-width="1.1"/><circle cx="14" cy="14" r="2.4" fill="#fde047"/><circle cx="66" cy="14" r="2.4" fill="#fde047"/><circle cx="14" cy="102" r="2.4" fill="#fde047"/><circle cx="66" cy="102" r="2.4" fill="#fde047"/><circle cx="40" cy="46" r="16" fill="none" stroke="#d97706" stroke-width="4.5"/><circle cx="40" cy="70" r="16" fill="none" stroke="#fbbf24" stroke-width="4.5"/><polygon points="46,20 26,60 40,60 32,96 56,52 41,52" fill="#fde047" stroke="#2a1208" stroke-width="2.2"/></svg>` },
  { id:'se_tier5', name:'Vault Control Steel', unlockTier:5, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#0d111a"/><rect x="0" y="0" width="9" height="116" fill="#7f1d1d"/><rect x="71" y="0" width="9" height="116" fill="#7f1d1d"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#38bdf8" stroke-width="2.2"/><rect x="10" y="9" width="60" height="98" rx="2" fill="none" stroke="#f5c542" stroke-width="1.2"/><g fill="#38bdf8"><circle cx="14" cy="14" r="2"/><circle cx="66" cy="14" r="2"/><circle cx="14" cy="102" r="2"/><circle cx="66" cy="102" r="2"/></g><circle cx="40" cy="58" r="25" fill="#161f30" stroke="#94a3b8" stroke-width="3.2" stroke-dasharray="6 3"/><path d="M24 40 H56 V58 C56 71, 47 79, 40 82 C33 79, 24 71, 24 58 Z" fill="#0b1120" stroke="#38bdf8" stroke-width="2.2"/><path d="M40 46 V75 M29 56 H51" stroke="#f5c542" stroke-width="2"/><circle cx="40" cy="56" r="4.5" fill="#38bdf8"/></svg>` },
  { id:'se_tier6', name:'Sterling Revolution Split', unlockTier:6, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#0b1120"/><polygon points="0,0 80,0 0,116" fill="#dbe4f0"/><line x1="80" y1="0" x2="0" y2="116" stroke="#a855f7" stroke-width="4"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#94a3b8" stroke-width="2.5"/><polygon points="15,24 23,16 31,24 23,36" fill="#1e293b" stroke="#0f172a" stroke-width="1.2"/><polygon points="49,92 57,80 65,92 57,100" fill="#e2e8f0" stroke="#c084fc" stroke-width="1.2"/><circle cx="40" cy="58" r="15" fill="#0f172a" stroke="#f8fafc" stroke-width="2.2"/><path d="M32 54 A9 9 0 0 1 48 53" fill="none" stroke="#f8fafc" stroke-width="2.4"/><polygon points="50,48 51,55 44,54" fill="#f8fafc"/><path d="M48 62 A9 9 0 0 1 32 63" fill="none" stroke="#c084fc" stroke-width="2.4"/><polygon points="30,68 29,61 36,62" fill="#c084fc"/></svg>` },
  { id:'se_tier7', name:'Gold Dust Hunter', unlockTier:7, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#241104"/><g stroke="#a16207" stroke-width="1.1" opacity="0.55"><line x1="40" y1="58" x2="0" y2="0"/><line x1="40" y1="58" x2="40" y2="0"/><line x1="40" y1="58" x2="80" y2="0"/><line x1="40" y1="58" x2="80" y2="58"/><line x1="40" y1="58" x2="80" y2="116"/><line x1="40" y1="58" x2="40" y2="116"/><line x1="40" y1="58" x2="0" y2="116"/><line x1="40" y1="58" x2="0" y2="58"/></g><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#facc15" stroke-width="2.8" stroke-dasharray="10 2.5"/><rect x="9" y="9" width="62" height="98" rx="2" fill="none" stroke="#ca8a04" stroke-width="1.2"/><g fill="#fef08a"><circle cx="15" cy="17" r="1.4"/><circle cx="65" cy="17" r="1.4"/><circle cx="15" cy="99" r="1.4"/><circle cx="65" cy="99" r="1.4"/><circle cx="24" cy="24" r="1"/><circle cx="56" cy="92" r="1"/></g><path d="M12 58 L26 48 L32 58 L26 68 Z M68 58 L54 48 L48 58 L54 68 Z" fill="#ca8a04" stroke="#fef08a" stroke-width="1.2"/><circle cx="40" cy="58" r="20" fill="#1a0b02" stroke="#facc15" stroke-width="2.4"/><circle cx="40" cy="58" r="13" fill="none" stroke="#ef4444" stroke-width="1.8" stroke-dasharray="6 3"/><g stroke="#ef4444" stroke-width="2"><line x1="40" y1="33" x2="40" y2="46"/><line x1="40" y1="70" x2="40" y2="83"/><line x1="15" y1="58" x2="28" y2="58"/><line x1="52" y1="58" x2="65" y2="58"/></g><polygon points="40,51 46,58 40,65 34,58" fill="#fde047"/></svg>` },
  { id:'se_tier8', name:'Glacier Prism Cut', unlockTier:8, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#e0f2fe"/><polygon points="0,0 80,0 40,34" fill="#bae6fd"/><polygon points="0,116 80,116 40,82" fill="#bae6fd"/><polygon points="0,0 24,58 0,116" fill="#7dd3fc" opacity="0.7"/><polygon points="80,0 56,58 80,116" fill="#7dd3fc" opacity="0.7"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#0369a1" stroke-width="2.5"/><rect x="9" y="9" width="62" height="98" rx="2" fill="none" stroke="#38bdf8" stroke-width="1.1"/><polygon points="28,32 52,32 60,42 60,74 52,84 28,84 20,74 20,42" fill="#0c4a6e" stroke="#f0f9ff" stroke-width="2.2"/><polygon points="32,38 48,38 54,46 54,70 48,78 32,78 26,70 26,46" fill="#0284c7"/><polygon points="32,38 48,38 40,58" fill="#e0f2fe" opacity="0.7"/><polygon points="32,78 48,78 40,58" fill="#1e3a8a" opacity="0.8"/><polygon points="35,48 45,48 45,68 35,68" fill="#38bdf8" stroke="#f0f9ff" stroke-width="1.2"/></svg>` },
  { id:'se_tier9', name:'Obsidian Bullion Crest', unlockTier:9, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#0e0c12"/><rect x="4" y="4" width="10" height="108" fill="#1e1529"/><rect x="66" y="4" width="10" height="108" fill="#1e1529"/><g stroke="#ffd700" stroke-width="1.1"><line x1="9" y1="10" x2="9" y2="106"/><line x1="71" y1="10" x2="71" y2="106"/></g><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#ffd700" stroke-width="2.6"/><rect x="16" y="10" width="48" height="96" rx="3" fill="#120d1a" stroke="#d4af37" stroke-width="1.6"/><ellipse cx="40" cy="58" rx="20" ry="30" fill="#581c87" stroke="#ffd700" stroke-width="2.6"/><ellipse cx="40" cy="58" rx="14" ry="22" fill="#2e1065" stroke="#f5d76e" stroke-width="1.2"/><text x="40" y="66" text-anchor="middle" fill="#ffd700" font-size="24" font-weight="900" font-family="serif">♛</text></svg>` },
  { id:'se_tier10', name:'Tri-Master Foil', unlockTier:10, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#090d1a"/><polygon points="0,20 80,0 80,14 0,34" fill="#38bdf8" opacity="0.65"/><polygon points="0,50 80,30 80,44 0,64" fill="#c084fc" opacity="0.65"/><polygon points="0,80 80,60 80,74 0,94" fill="#fb923c" opacity="0.65"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#ffd700" stroke-width="3"/><rect x="9" y="9" width="62" height="98" rx="2" fill="none" stroke="#fef08a" stroke-width="1.1"/><polygon points="40,22 64,58 40,94 16,58" fill="#090d1a" stroke="#ffd700" stroke-width="2.6"/><path d="M25 66 L27 47 L35 55 L40 40 L45 55 L53 47 L55 66 Z" fill="#ffd700" stroke="#090d1a" stroke-width="1.2"/><rect x="25" y="68" width="30" height="4.5" rx="1.5" fill="#fef08a"/><circle cx="31" cy="59" r="2.2" fill="#38bdf8"/><circle cx="40" cy="58" r="2.5" fill="#c084fc"/><circle cx="49" cy="59" r="2.2" fill="#fb923c"/></svg>` },
  { id:'se_tier11', name:'Crown-Crusher Jaws', unlockTier:11, specialEdition:true, svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#07070c"/><polygon points="0,0 80,0 80,28 40,46 0,28" fill="#450a0a"/><polygon points="0,116 80,116 80,88 40,70 0,88" fill="#450a0a"/><rect x="4" y="4" width="72" height="108" rx="4" fill="none" stroke="#facc15" stroke-width="2.4"/><rect x="8" y="8" width="64" height="100" rx="2" fill="none" stroke="#ef4444" stroke-width="1.6"/><polygon points="10,28 20,44 28,28 36,46 44,28 52,46 60,28 70,44 70,22 10,22" fill="#f8fafc" stroke="#07070c" stroke-width="1.5"/><polygon points="10,88 20,72 28,88 36,70 44,88 52,70 60,88 70,72 70,94 10,94" fill="#e2e8f0" stroke="#07070c" stroke-width="1.5"/><path d="M23 68 L25 49 L34 57 L38 45 L38 68 Z" fill="#ffd700"/><path d="M42 47 L47 57 L55 49 L57 68 L42 68 Z" fill="#ca8a04"/><line x1="43" y1="43" x2="37" y2="73" stroke="#00e5ff" stroke-width="2.6"/></svg>` }
];

export function getBackSVG(id) {
  return (CARD_BACKS.find(b => b.id === id) || CARD_BACKS[0]).svg;
}

export function getTierCardBack(tierNum) {
  return CARD_BACKS.find(b => b.unlockTier === tierNum) || null;
}

export function pickNPuns(count = 3) {
  const a = PUN_NAMES.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, Math.max(1, count));
}

export function pick3Puns() {
  return pickNPuns(3);
}

export function safeVibrate(pat) {
  try {
    if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(pat);
  } catch {}
}
