/* ==================== 1. CONSTANTS & PURE HELPERS ==================== */
export const SAVE_KEY = 'tycoon_gb_settings_v2';
export const LIVE_KEY = 'tycoon_gb_live_v2';

export const RANKS = ['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
export const SUITS = [
  { key:'S', sym:'♠', color:'black' }, { key:'C', sym:'♣', color:'black' },
  { key:'D', sym:'♦', color:'red'   }, { key:'H', sym:'♥', color:'red'   }
];
export const SEAT_COLORS = ['#34d399', '#38bdf8', '#fde047', '#f472b6'];
export const SPEED_MS = { fast: 0.55, normal: 1.0, relaxed: 1.5 };
export const DIFF_DESC = {
  easy: 'Casual — breaks sets & misses specials',
  medium: 'Balanced holds & smart 8-Stops',
  hard: 'Serious — preserves sets & high threats',
  super: 'Cutthroat — 1-move lookahead, smart exchanges & Bankruptcy hunts',
  expert: 'Grandmaster — card counting, win-chains & ruthless tempo'
};
export const ROLE_META = {
  commoner: { label:'COMMONER', pts:0, cls:'role-commoner' },
  tycoon:   { label:'♛ TYCOON', pts:30, cls:'role-tycoon' },
  rich:     { label:'◆ RICH',   pts:20, cls:'role-rich' },
  poor:     { label:'◉ POOR',   pts:10, cls:'role-poor' },
  beggar:   { label:'▽ BEGGAR', pts:0,  cls:'role-beggar' },
  bankrupt: { label:'✕ BANKRUPT', pts:0, cls:'role-bankrupt' }
};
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

/* XP & LEVELING CONSTANTS */
export const XP_BASE_BY_PLACE = [120, 35, -30, -95];
export const XP_DIFF_MULT = { easy: 0.75, medium: 1.0, hard: 1.4, super: 2.0, expert: 2.6 };
export const XP_ROUND_MULT = { 1: 0.5, 3: 1.0, 5: 1.4 };

export function xpForLevel(lv) {
  return Math.round((250 * Math.pow(Math.max(1, lv), 1.45)) / 10) * 10;
}

export function getLevelInfo(totalXp) {
  let rem = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  let neededXp = xpForLevel(level);
  while (rem >= neededXp && level < 999) {
    rem -= neededXp;
    level++;
    neededXp = xpForLevel(level);
  }
  const pct = neededXp > 0 ? Math.min(100, Math.round((rem / neededXp) * 100)) : 0;
  return { level, currentXp: rem, neededXp, pct };
}

/* 33 UNIQUE 16x16 PIXEL ART CHARACTERS FOR THE LADDER */
export const LADDER_TIERS = [
  { tier:1, name:'Penny Parlour', diff:'easy', bots:['Centsational Sam','Nickel Nancy','Dimebag Dave'],
    px:[
      { bg:'#2c1a10', skin:'#f1c27d', hair:'#b45309', acc:'#d97706', suit:'#78350f', type:'coin' },
      { bg:'#1f2937', skin:'#ffdbac', hair:'#6b7280', acc:'#f472b6', suit:'#475569', type:'bow' },
      { bg:'#1e293b', skin:'#e0ac69', hair:'#334155', acc:'#94a3b8', suit:'#3f3f46', type:'cap' }
    ]
  },
  { tier:2, name:'Alley Cat Club', diff:'easy', bots:['Scratchy Sal','Stray Cat Steve','Tabby Tess'],
    px:[
      { bg:'#1c1917', skin:'#a8a29e', hair:'#57534e', acc:'#f87171', suit:'#292524', type:'cat' },
      { bg:'#0f172a', skin:'#78716c', hair:'#44403c', acc:'#00e5ff', suit:'#1e293b', type:'cat_shades' },
      { bg:'#27272a', skin:'#d97706', hair:'#92400e', acc:'#fde047', suit:'#3f3f46', type:'cat' }
    ]
  },
  { tier:3, name:'Rookie Table', diff:'easy', bots:['Freshman Frank','Greenhorn Gina','Tutorial Tim'],
    px:[
      { bg:'#064e3b', skin:'#f1c27d', hair:'#713f12', acc:'#34d399', suit:'#047857', type:'visor' },
      { bg:'#14532d', skin:'#ffdbac', hair:'#451a03', acc:'#4ade80', suit:'#166534', type:'bow' },
      { bg:'#1e3a8a', skin:'#fde2c4', hair:'#1f2937', acc:'#93c5fd', suit:'#1d4ed8', type:'glasses' }
    ]
  },
  { tier:4, name:'Brass Ring Bar', diff:'medium', bots:['Margarita Mike','Barstool Barb','Coaster Carl'],
    px:[
      { bg:'#7c2d12', skin:'#e0ac69', hair:'#1c1917', acc:'#fbbf24', suit:'#0ea5e9', type:'stache' },
      { bg:'#701a75', skin:'#ffdbac', hair:'#d97706', acc:'#f472b6', suit:'#86198f', type:'bow' },
      { bg:'#451a03', skin:'#f1c27d', hair:'#78350f', acc:'#f59e0b', suit:'#713f12', type:'beard' }
    ]
  },
  { tier:5, name:'Velvet Rope', diff:'medium', bots:['Bouncer Ben','VIP Vera','Velvet Vince'],
    px:[
      { bg:'#111827', skin:'#8d5524', hair:'#000000', acc:'#38bdf8', suit:'#030712', type:'shades' },
      { bg:'#4c0519', skin:'#ffdbac', hair:'#facc15', acc:'#fb7185', suit:'#881337', type:'crown' },
      { bg:'#312e81', skin:'#f1c27d', hair:'#1e1b4b', acc:'#c084fc', suit:'#3730a3', type:'cap' }
    ]
  },
  { tier:6, name:'Silver Fox Suite', diff:'medium', bots:['Whisker Walt','Sterling Sue','Foxglove Finn'],
    px:[
      { bg:'#1e293b', skin:'#f1c27d', hair:'#e2e8f0', acc:'#cbd5e1', suit:'#334155', type:'monocle' },
      { bg:'#0f172a', skin:'#ffdbac', hair:'#cbd5e1', acc:'#f8fafc', suit:'#475569', type:'pearls' },
      { bg:'#1f2937', skin:'#cbd5e1', hair:'#94a3b8', acc:'#38bdf8', suit:'#0f172a', type:'fox' }
    ]
  },
  { tier:7, name:'Gold Dust Hall', diff:'hard', bots:['Midas Max','Bullion Bella','Nugget Ned'],
    px:[
      { bg:'#451a03', skin:'#facc15', hair:'#a16207', acc:'#fef08a', suit:'#78350f', type:'crown_shades' },
      { bg:'#713f12', skin:'#f1c27d', hair:'#854d0e', acc:'#fde047', suit:'#422006', type:'pearls' },
      { bg:'#3b0764', skin:'#e0ac69', hair:'#78350f', acc:'#facc15', suit:'#581c87', type:'hat' }
    ]
  },
  { tier:8, name:'Diamond Syndicate', diff:'hard', bots:['Carat Claire','Facet Felix','Prism Paul'],
    px:[
      { bg:'#0c4a6e', skin:'#ffdbac', hair:'#bae6fd', acc:'#00e5ff', suit:'#0369a1', type:'crown_shades' },
      { bg:'#172554', skin:'#f1c27d', hair:'#0f172a', acc:'#7dd3fc', suit:'#1e3a8a', type:'tophat' },
      { bg:'#0f172a', skin:'#e0ac69', hair:'#1e293b', acc:'#38bdf8', suit:'#0284c7', type:'visor' }
    ]
  },
  { tier:9, name:'Gilded Tycoons', diff:'super', bots:['Baroness Bea','Monopoly Monty','Mogul Marcus'],
    px:[
      { bg:'#3b0764', skin:'#ffdbac', hair:'#4c1d95', acc:'#ffd700', suit:'#6b21a8', type:'crown' },
      { bg:'#18181b', skin:'#f1c27d', hair:'#f8fafc', acc:'#fde047', suit:'#09090b', type:'tophat_stache' },
      { bg:'#450a0a', skin:'#c68642', hair:'#1c1917', acc:'#f59e0b', suit:'#7f1d1d', type:'hat' }
    ]
  },
  { tier:10, name:'Grand Parlour Finale', diff:'super', finale:true, bots:['Duchess Diana','Sovereign Sid','Emperor Ezra'],
    px:[
      { bg:'#4c0519', skin:'#ffdbac', hair:'#7f1d1d', acc:'#ffd700', suit:'#9f1239', type:'crown' },
      { bg:'#1c1917', skin:'#fde047', hair:'#78350f', acc:'#f59e0b', suit:'#451a03', type:'monocle' },
      { bg:'#0f172a', skin:'#f1c27d', hair:'#d4af37', acc:'#fef08a', suit:'#1e293b', type:'crown' }
    ]
  }
];

export const SECRET_TIER_11 = {
  tier:11, name:'Apex Card Sharks', diff:'super', secret:true,
  bots:['Great White Greg','Hammerhead Hannah','Mako Max'],
  px:[
    { bg:'#020617', skin:'#94a3b8', hair:'#0ea5e9', acc:'#ef4444', suit:'#0f172a', type:'shark' },
    { bg:'#09040c', skin:'#64748b', hair:'#ef4444', acc:'#00e5ff', suit:'#1e293b', type:'shark' },
    { bg:'#030712', skin:'#475569', hair:'#38bdf8', acc:'#facc15', suit:'#0f172a', type:'shark' }
  ]
};

export function makePixelAvatar(spec, size = 32) {
  const p = spec || { bg:'#1f2937', skin:'#f1c27d', hair:'#374151', acc:'#fde047', suit:'#111827', type:'cap' };
  const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  let body = r(0, 0, 16, 16, p.bg);
  if (p.type === 'shark') {
    body += r(6,1,4,2,p.hair) + r(5,3,6,2,p.skin) + r(3,5,10,8,p.skin) + r(4,12,8,4,p.suit);
    body += r(4,7,2,2,p.acc) + r(10,7,2,2,p.acc);
    body += r(4,10,8,2,'#020617') + r(5,10,1,1,'#fff') + r(7,10,1,1,'#fff') + r(9,10,1,1,'#fff') + r(11,10,1,1,'#fff');
  } else {
    body += r(3,12,10,4,p.suit) + r(6,12,4,4,p.acc) + r(4,4,8,8,p.skin);
    body += r(4,3,8,2,p.hair) + r(3,5,1,4,p.hair) + r(12,5,1,4,p.hair);
    body += r(5,7,2,2,'#0f172a') + r(9,7,2,2,'#0f172a') + r(6,10,4,1,'#7f1d1d');
    if (p.type === 'crown' || p.type === 'crown_shades') body += r(4,1,8,2,p.acc) + r(4,0,2,1,p.acc) + r(7,0,2,1,p.acc) + r(10,0,2,1,p.acc);
    if (p.type === 'tophat' || p.type === 'tophat_stache') body += r(4,0,8,3,p.suit) + r(2,3,12,1,p.acc);
    if (p.type === 'shades' || p.type === 'crown_shades' || p.type === 'cat_shades') body += r(4,6,8,2,'#020617') + r(5,6,2,1,p.acc) + r(9,6,2,1,p.acc);
    if (p.type === 'cat' || p.type === 'cat_shades' || p.type === 'fox') body += r(3,2,2,2,p.skin) + r(11,2,2,2,p.skin);
    if (p.type === 'stache' || p.type === 'tophat_stache') body += r(5,9,6,2,p.hair);
    if (p.type === 'beard') body += r(4,9,8,4,p.hair);
    if (p.type === 'monocle') body += r(8,6,3,3,p.acc) + r(9,7,1,1,'#e0f2fe');
    if (p.type === 'visor') body += r(4,5,8,2,p.acc);
    if (p.type === 'bow') body += r(5,1,6,2,p.acc);
    if (p.type === 'cap' || p.type === 'hat') body += r(3,2,10,2,p.suit) + r(2,4,12,1,p.acc);
    if (p.type === 'coin') body += r(5,1,6,3,p.acc);
    if (p.type === 'glasses') body += r(4,6,3,3,'#000') + r(9,6,3,3,'#000') + r(7,7,2,1,p.acc);
    if (p.type === 'pearls') body += r(5,12,6,1,'#fff');
  }
  return `<svg class="px-avatar ${p.type === 'shark' ? 'shark' : ''}" viewBox="0 0 16 16" width="${size}" height="${size}" shape-rendering="crispEdges">${body}</svg>`;
}

export const CARD_BACKS = [
  { id:'bullion', name:'Gold Bullion', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#1a1406"/><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#d4af37" stroke-width="3"/><polygon points="40,20 62,58 40,96 18,58" fill="#d4af37"/><polygon points="40,32 52,58 40,84 28,58" fill="#1a1406"/><text x="40" y="64" text-anchor="middle" fill="#f5d76e" font-size="18" font-weight="900">$</text></svg>` },
  { id:'velvet', name:'Emerald Velvet', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#072b20"/><rect x="6" y="6" width="68" height="104" rx="4" fill="none" stroke="#34d399" stroke-width="2.5"/><circle cx="40" cy="58" r="22" fill="none" stroke="#f5d76e" stroke-width="2"/><polygon points="40,28 48,50 70,58 48,66 40,88 32,66 10,58 32,50" fill="#f5d76e" opacity="0.85"/></svg>` },
  { id:'crown', name:'Royal Crown', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#101d3b"/><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#f5c542" stroke-width="2.5"/><path d="M18 72 L22 44 L34 56 L40 38 L46 56 L58 44 L62 72 Z" fill="#f5c542" stroke="#000" stroke-width="2"/><rect x="18" y="75" width="44" height="7" rx="2" fill="#f5c542"/></svg>` },
  { id:'pinstripe', name:'Pinstripe Suit', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#141418"/><path d="M10 0 V116 M22 0 V116 M34 0 V116 M46 0 V116 M58 0 V116 M70 0 V116" stroke="#d4af37" stroke-width="1" opacity="0.45"/><rect x="6" y="6" width="68" height="104" rx="4" fill="none" stroke="#e5e7eb" stroke-width="2"/><rect x="24" y="40" width="32" height="36" fill="#141418" stroke="#d4af37" stroke-width="2"/><text x="40" y="65" text-anchor="middle" fill="#f5d76e" font-size="16" font-weight="900">GB</text></svg>` },
  { id:'vault', name:'Diamond Vault', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#1c1917"/><rect x="5" y="5" width="70" height="106" rx="4" fill="none" stroke="#a8a29e" stroke-width="3"/><circle cx="40" cy="58" r="26" fill="none" stroke="#d4af37" stroke-width="4"/><path d="M40 32 V84 M14 58 H66 M22 40 L58 76 M58 40 L22 76" stroke="#d4af37" stroke-width="2"/><circle cx="40" cy="58" r="8" fill="#d4af37"/></svg>` },
  { id:'banknote', name:'Vintage Banknote', svg:`<svg viewBox="0 0 80 116" width="100%" height="100%" preserveAspectRatio="none"><rect width="80" height="116" fill="#1c3024"/><rect x="6" y="6" width="68" height="104" rx="4" fill="none" stroke="#bbf7d0" stroke-width="2" stroke-dasharray="5 3"/><ellipse cx="40" cy="58" rx="22" ry="30" fill="none" stroke="#86efac" stroke-width="2"/><text x="40" y="66" text-anchor="middle" fill="#bbf7d0" font-size="22" font-weight="900">100</text></svg>` }
];

export function getBackSVG(id) {
  return (CARD_BACKS.find(b => b.id === id) || CARD_BACKS[0]).svg;
}

export function pick3Puns() {
  const a = PUN_NAMES.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, 3);
}

export function safeVibrate(pat) {
  try {
    if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(pat);
  } catch {}
}
