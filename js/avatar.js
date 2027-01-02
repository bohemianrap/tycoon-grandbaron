/* ==================== TYCOON ROYALE: 90s BOSS-QUALITY CHARACTER STUDIO ==================== */
/* Renders 28 hand-crafted 16-bit SNES boss-quality characters (112 expressions) from
   assets/player/<id>_sheet.webp (256x256 2x2 expression sheets) with optional zero-bleed
   Outfit-Only palette swaps via assets/player/<id>_omask.png, 8 dithered 90s pixel
   backgrounds, and 7 luxury portrait frames. Faces, eyes, hair, and fur stay 100% original. */

export const AVATAR_MODES = [
  { id: 'man',    label: 'Men',     icon: '♠' },
  { id: 'woman',  label: 'Women',   icon: '♥' },
  { id: 'animal', label: 'Animals', icon: '★' }
];

export const PLAYER_CHARACTERS = [
  // ---- 13 MEN ----
  { id: 'm01', mode: 'man', name: 'Card Ace',          subtitle: 'Parlour Prodigy',      outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'm03', mode: 'man', name: 'Noir Detective',    subtitle: 'Midnight Sleuth',      outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'm04', mode: 'man', name: 'Street Hustler',    subtitle: 'Varsity Ace',          outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'm06', mode: 'man', name: 'Iron Brawler',      subtitle: 'Heavy Hitter',         outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'm11', mode: 'man', name: 'Sunlit Rogue',      subtitle: 'Golden Charmer',       outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'm12', mode: 'man', name: 'Jazz Maestro',      subtitle: 'Velvet Cool',          outfitSwap: true, hairSwap: true,  unlock: null },
  { id: 'm07', mode: 'man', name: 'Dapper Scholar',    subtitle: 'Tactician',            outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'm02', mode: 'man', name: 'Silver Baron',      subtitle: 'High Parlour Vet',     outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 3, label: 'Reach Level 3' } },
  { id: 'm05', mode: 'man', name: 'Velvet Maestro',    subtitle: 'Grand Virtuoso',       outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'm08', mode: 'man', name: 'Gilded Gent',       subtitle: 'Golden Lounge',        outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 5, label: 'Reach Level 5' } },
  { id: 'm14', mode: 'man', name: 'Crown Prince',      subtitle: 'Royal Heir',           outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'm09', mode: 'man', name: 'Dapper Aristocrat', subtitle: 'Monocle & Mustache',   outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 8, label: 'Reach Level 8' } },
  { id: 'm10', mode: 'man', name: 'Grand Sovereign',   subtitle: 'Throne Monarch',       outfitSwap: true, hairSwap: false, unlock: { type: 'tierOrLevel', tier: 5, level: 10, label: 'Clear Tier 5 or Lv 10' } },

  // ---- 10 WOMEN ----
  { id: 'f01', mode: 'woman', name: 'Velvet Duchess',  subtitle: 'Crimson Salon',        outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'f02', mode: 'woman', name: 'Ruby Starlet',    subtitle: 'Lounge Icon',          outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'f06', mode: 'woman', name: 'Lucky Prodigy',   subtitle: 'Rising Star',          outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'f08', mode: 'woman', name: 'Golden Diva',     subtitle: 'Dazzling Ace',         outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'f09', mode: 'woman', name: 'Dealer Ace',      subtitle: 'Table Veteran',        outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'f03', mode: 'woman', name: 'Phantom Rogue',   subtitle: 'Silver Fox',           outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'f04', mode: 'woman', name: 'Salon Heiress',   subtitle: 'Cat-Eye Strategist',   outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'f05', mode: 'woman', name: 'Card Sharkess',   subtitle: 'Cool Shades',          outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'f07', mode: 'woman', name: 'Noir Femme',      subtitle: 'Velvet Beret',         outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 8, label: 'Reach Level 8' } },
  { id: 'f10', mode: 'woman', name: 'Grand Empress',   subtitle: 'Crowned Sovereign',    outfitSwap: true, hairSwap: false, unlock: { type: 'tierOrLevel', tier: 5, level: 10, label: 'Clear Tier 5 or Lv 10' } },

  // ---- 5 ANIMALS ----
  { id: 'a01', mode: 'animal', name: 'Dapper Fox',     subtitle: 'Sly Parlour Ace',      outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'a03', mode: 'animal', name: 'Alley Cat',      subtitle: 'Crimson Beret',        outfitSwap: true, hairSwap: false, unlock: null },
  { id: 'a02', mode: 'animal', name: 'Baron Wolf',     subtitle: 'Silver Fang',          outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 3, label: 'Reach Level 3' } },
  { id: 'a04', mode: 'animal', name: 'Velvet Bear',    subtitle: 'Monocle Gentleman',    outfitSwap: true, hairSwap: false, unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'a05', mode: 'animal', name: 'Apex Shark',     subtitle: 'Secret Tier 11 Trophy', outfitSwap: true, hairSwap: false, unlock: { type: 'tier', value: 11, label: 'Conquer Tier 11 Apex Sharks' } }
];

export const EXPRESSIONS = [
  { id: 'smirk',  gx: 0, gy: 0, name: 'Confident' },
  { id: 'grin',   gx: 1, gy: 0, name: 'Big Grin'  },
  { id: 'fierce', gx: 0, gy: 1, name: 'Fierce'    },
  { id: 'sweat',  gx: 1, gy: 1, name: 'Sweating'  }
];

export const OUTFIT_PALETTES = [
  { id: 'orig',     name: 'Original',        hex: '#64748b', ramp: null, unlock: null },
  { id: 'emerald',  name: 'Parlour Emerald', hex: '#10b981', ramp: { h: 158, s: 0.56, lLo: 0.16, lHi: 0.44 }, unlock: null },
  { id: 'crimson',  name: 'Royal Crimson',   hex: '#dc2626', ramp: { h: 350, s: 0.64, lLo: 0.18, lHi: 0.46 }, unlock: null },
  { id: 'sapphire', name: 'Sapphire Blue',   hex: '#2563eb', ramp: { h: 220, s: 0.62, lLo: 0.18, lHi: 0.48 }, unlock: null },
  { id: 'plum',     name: 'Imperial Plum',   hex: '#9333ea', ramp: { h: 282, s: 0.52, lLo: 0.18, lHi: 0.46 }, unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'gold',     name: 'Gilded Gold',     hex: '#d97706', ramp: { h: 42,  s: 0.62, lLo: 0.24, lHi: 0.56 }, unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'obsidian', name: 'Midnight Slate',  hex: '#334155', ramp: { h: 222, s: 0.16, lLo: 0.13, lHi: 0.34 }, unlock: { type: 'level', value: 5, label: 'Reach Level 5' } },
  // ---- 5 Special Founder Animated Outfit Finishes ----
  { id: 'tiedye',      name: 'Tie-Dye Swirl',    hex: '#ec4899', fx: 'tiedye',      ofx: 'tiedye',      specialOutfit: true, animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'glow',        name: 'Glow-in-the-Dark', hex: '#4ade80', fx: 'glow',        ofx: 'glow',        specialOutfit: true, animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'holo',        name: 'Prismatic Holo',   hex: '#38bdf8', fx: 'holo',        ofx: 'holo',        specialOutfit: true, animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'vaporwave',   name: 'Vaporwave Ombré',  hex: '#c084fc', fx: 'vaporwave',   ofx: 'vaporwave',   specialOutfit: true, animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'chrome_gold', name: '24K Liquid Gold',  hex: '#facc15', fx: 'chrome_gold', ofx: 'chrome_gold', specialOutfit: true, animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } }
];

export const HAIR_PALETTES = [
  { id: 'orig',     name: 'Original',        hex: '#64748b', ramp: null, unlock: null },
  { id: 'jet',      name: 'Midnight Jet',    hex: '#1e293b', ramp: { h: 225, s: 0.14, lLo: 0.10, lHi: 0.30 }, unlock: null },
  { id: 'chestnut', name: 'Warm Chestnut',   hex: '#7c3f1d', ramp: { h: 24,  s: 0.52, lLo: 0.16, lHi: 0.42 }, unlock: null },
  { id: 'auburn',   name: 'Copper Auburn',   hex: '#c2410c', ramp: { h: 16,  s: 0.72, lLo: 0.22, lHi: 0.52 }, unlock: null },
  { id: 'blonde',   name: 'Honey Blonde',    hex: '#eab308', ramp: { h: 44,  s: 0.68, lLo: 0.34, lHi: 0.70 }, unlock: null },
  { id: 'platinum', name: 'Platinum Silver', hex: '#cbd5e1', ramp: { h: 215, s: 0.12, lLo: 0.42, lHi: 0.80 }, unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'crimson',  name: 'Velvet Crimson',  hex: '#e11d48', ramp: { h: 348, s: 0.72, lLo: 0.22, lHi: 0.52 }, unlock: { type: 'level', value: 3, label: 'Reach Level 3' } },
  { id: 'cobalt',   name: 'Electric Cobalt', hex: '#2563eb', ramp: { h: 220, s: 0.74, lLo: 0.22, lHi: 0.56 }, unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'violet',   name: 'Royal Violet',    hex: '#9333ea', ramp: { h: 280, s: 0.66, lLo: 0.22, lHi: 0.56 }, unlock: { type: 'level', value: 5, label: 'Reach Level 5' } },
  { id: 'emerald',  name: 'Parlour Emerald', hex: '#10b981', ramp: { h: 158, s: 0.66, lLo: 0.20, lHi: 0.52 }, unlock: { type: 'level', value: 6, label: 'Reach Level 6' } }
];

export const BG_DESIGNS = [
  { id: 'checker',   name: 'Parlour Checker', unlock: null },
  { id: 'diagonal',  name: 'Velvet Stripes',  unlock: null },
  { id: 'stars',     name: 'Starry Lounge',   unlock: null },
  { id: 'diamond',   name: 'Argyle Diamonds', unlock: null },
  { id: 'sunburst',  name: 'Arcade Sunburst', unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'stripes',   name: 'Retro Horizon',   unlock: { type: 'level', value: 3, label: 'Reach Level 3' } },
  { id: 'suits',     name: 'Card Suits',      unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'halftone',  name: 'Manga Halftone',  unlock: { type: 'level', value: 5, label: 'Reach Level 5' } },
  { id: 'waves',     name: 'Seigaiha Waves',  unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'grid',      name: 'Synthwave Grid',  unlock: { type: 'level', value: 7, label: 'Reach Level 7' } },
  { id: 'bricks',    name: 'Vault Bricks',    unlock: { type: 'level', value: 8, label: 'Reach Level 8' } },
  { id: 'spotlight', name: 'Stage Spotlight', unlock: { type: 'tierOrLevel', tier: 5, level: 10, label: 'Clear Tier 5 or Lv 10' } }
];

export const BG_COLORS = [
  { id: 'emerald',  name: 'Emerald Parlour',   c1: '#0f2d23', c2: '#1b4f3d', accent: '#34d399', pat: 'checker',  unlock: null },
  { id: 'crimson',  name: 'Velvet Crimson',    c1: '#3a0e19', c2: '#6b1829', accent: '#f43f5e', pat: 'diagonal', unlock: null },
  { id: 'sapphire', name: 'Midnight Sapphire', c1: '#0f1c3d', c2: '#1e3a73', accent: '#60a5fa', pat: 'stars',    unlock: null },
  { id: 'amber',    name: 'Gilded Gold',       c1: '#3b240b', c2: '#6e4314', accent: '#fbbf24', pat: 'sunburst', unlock: null },
  { id: 'amethyst', name: 'Royal Amethyst',    c1: '#281140', c2: '#4e217a', accent: '#c084fc', pat: 'diamond',  unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'teal',     name: 'Arctic Teal',       c1: '#0a2e36', c2: '#155e63', accent: '#2dd4bf', pat: 'waves',    unlock: { type: 'level', value: 3, label: 'Reach Level 3' } },
  { id: 'rose',     name: 'Sakura Rose',       c1: '#3d122b', c2: '#7a224f', accent: '#f472b6', pat: 'halftone', unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'sunset',   name: 'Retro Sunset',      c1: '#42163b', c2: '#8a2d3c', accent: '#fb923c', pat: 'stripes',  unlock: { type: 'level', value: 5, label: 'Reach Level 5' } },
  { id: 'cobalt',   name: 'Electric Cobalt',   c1: '#0c164f', c2: '#1d35a8', accent: '#38bdf8', pat: 'grid',     unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'forest',   name: 'Pine & Moss',       c1: '#142914', c2: '#295224', accent: '#a3e635', pat: 'suits',    unlock: { type: 'level', value: 7, label: 'Reach Level 7' } },
  { id: 'obsidian', name: 'Obsidian Slate',    c1: '#11131a', c2: '#252b3d', accent: '#94a3b8', pat: 'checker',  unlock: { type: 'level', value: 8, label: 'Reach Level 8' } },
  { id: 'diamond',  name: 'Diamond Ice',       c1: '#0b2d3d', c2: '#155e75', accent: '#67e8f9', pat: 'diamond',  unlock: { type: 'tierOrLevel', tier: 7, level: 10, label: 'Clear Tier 7 or Lv 10' } }
];

export const BACKGROUNDS = BG_COLORS;

export const FRAMES = [
  // ---- Starter Frames (2) ----
  { id: 'brass',        name: 'Classic Brass',    outer: '#4a3210', mid: '#b88934', inner: '#f3d078', corner: '#fff3c4', style: 'bevel',    unlock: null },
  { id: 'silver',       name: 'Brushed Silver',   outer: '#334155', mid: '#94a3b8', inner: '#e2e8f0', corner: '#ffffff', style: 'bevel',    unlock: null },

  // ---- Leveling & Seasonal Theme Frames (8) ----
  { id: 'mahogany',     name: 'Vintage Mahogany', outer: '#271208', mid: '#6b3416', inner: '#a15a2c', corner: '#eab308', style: 'mahogany', unlock: { type: 'level', value: 2,  label: 'Reach Level 2' } },
  { id: 'gold',         name: 'Royal Gold',       outer: '#78350f', mid: '#eab308', inner: '#fef08a', corner: '#fffbeb', style: 'bevel',    gem: '#f59e0b', unlock: { type: 'level', value: 3, label: 'Reach Level 3' } },
  { id: 'sakura',       name: 'Sakura Blossom',   outer: '#701a44', mid: '#ec4899', inner: '#fbcfe8', corner: '#fef08a', style: 'sakura',   unlock: { type: 'level', value: 4,  label: 'Reach Level 4' } },
  { id: 'royal_flush',  name: 'Royal Flush',      outer: '#4c0519', mid: '#be123c', inner: '#facc15', corner: '#fef08a', style: 'flush',    unlock: { type: 'level', value: 5,  label: 'Reach Level 5' } },
  { id: 'candy_cane',   name: 'Candy Cane',       outer: '#7f1d1d', mid: '#ef4444', inner: '#ffffff', corner: '#22c55e', style: 'candy',    unlock: { type: 'level', value: 7,  label: 'Reach Level 7' } },
  { id: 'frostbite',    name: 'Frostbite Icicle', outer: '#0c4a6e', mid: '#38bdf8', inner: '#e0f2fe', corner: '#ffffff', style: 'frost',    unlock: { type: 'level', value: 8,  label: 'Reach Level 8' } },
  { id: 'halloween',    name: 'Haunted Harvest',  outer: '#2e1065', mid: '#ea580c', inner: '#fb923c', corner: '#a855f7', style: 'spooky',   unlock: { type: 'level', value: 9,  label: 'Reach Level 9' } },
  { id: 'bamboo',       name: 'Bamboo & Hibiscus',outer: '#365314', mid: '#84cc16', inner: '#d9f99d', corner: '#f43f5e', style: 'bamboo',   unlock: { type: 'level', value: 10, label: 'Reach Level 10' } },

  // ---- Gameplay Mastery & Achievement Frames (6) ----
  { id: 'clover',       name: 'Golden Clover',    outer: '#052e16', mid: '#15803d', inner: '#facc15', corner: '#fef08a', style: 'clover',   unlock: { type: 'stat', stat: 'wins', value: 10, label: 'Win 10 Matches' } },
  { id: 'joker_wild',   name: "Joker's Wild",     outer: '#2e1065', mid: '#ec4899', inner: '#06b6d4', corner: '#fde047', style: 'joker',    unlock: { type: 'stat', stat: 'revolutions', value: 5, label: 'Trigger 5 Revolutions' } },
  { id: 'stop8',        name: '8-Stop Octagon',   outer: '#450a0a', mid: '#dc2626', inner: '#ffffff', corner: '#fecaca', style: 'stop8',    unlock: { type: 'stat', stat: 'stops8', value: 25, label: 'Trigger 25 8-Stops' } },
  { id: 'snipe3s',      name: '3♠ Snipe',         outer: '#082f49', mid: '#0284c7', inner: '#67e8f9', corner: '#e0f2fe', style: 'snipe3s',  unlock: { type: 'stat', stat: 'snipes', value: 5, label: 'Land 5 3♠ Joker Reversals' } },
  { id: 'baron_seal',   name: "Baron's Seal",     outer: '#09090b', mid: '#27272a', inner: '#eab308', corner: '#dc2626', style: 'seal',     unlock: { type: 'stat', stat: 'bankruptCaused', value: 10, label: 'Cause 10 Bankruptcies' } },
  { id: 'perfect',      name: 'Prismatic Pearl',  outer: '#1e1b4b', mid: '#a5b4fc', inner: '#f5d0fe', corner: '#67e8f9', style: 'prism',    gem: '#fde047', unlock: { type: 'perfectGames', value: 1, label: 'Win a Perfect Game Sweep' } },

  // ---- Throne Run Boss Frames (6) ----
  { id: 'boss_t2',      name: 'Parlour Bronze',   outer: '#431407', mid: '#c2652a', inner: '#fdba74', corner: '#fef3c7', style: 'bevel',    gem: '#fb923c', unlock: { type: 'tier', value: 2,  label: 'Beat Tier 2 Bosses' } },
  { id: 'arcade90',     name: '90s Arcade Bezel', outer: '#09090b', mid: '#334155', inner: '#38bdf8', corner: '#94a3b8', style: 'arcade',   unlock: { type: 'tier', value: 4,  label: 'Beat Tier 4 Bosses' } },
  { id: 'boss_t5',      name: 'Midnight Cobalt',  outer: '#172554', mid: '#2563eb', inner: '#93c5fd', corner: '#eff6ff', style: 'spade',    gem: '#38bdf8', unlock: { type: 'tier', value: 5,  label: 'Beat Tier 5 Bosses' } },
  { id: 'laser',        name: 'Cyber Laser',      outer: '#09090b', mid: '#06b6d4', inner: '#67e8f9', corner: '#f43f5e', style: 'laser',    unlock: { type: 'tier', value: 8,  label: 'Beat Tier 8 Bosses' } },
  { id: 'boss_t10',     name: 'Grand Baron',      outer: '#09090b', mid: '#3f3f46', inner: '#facc15', corner: '#fef9c3', style: 'crown',    gem: '#ef4444', unlock: { type: 'tier', value: 10, label: 'Conquer Tier 10 Throne Run' } },
  { id: 'apex',         name: 'Apex Shark',       outer: '#0c4a6e', mid: '#38bdf8', inner: '#e0f2fe', corner: '#ffffff', style: 'shark',    gem: '#f43f5e', unlock: { type: 'tier', value: 11, label: 'Conquer Tier 11 Apex Sharks' } },

  // ---- Free Earnable Animated Live-Effect Frames (5) ----
  { id: 'prem_emerald_saber', name: 'Emerald Saber',    outer: '#052e16', mid: '#22c55e', inner: '#bbf7d0', corner: '#ffffff', style: 'saber',     fx: 'emerald-saber', animated: true, premium: false, unlock: { type: 'level', value: 12, label: 'Reach Level 12' } },
  { id: 'prem_rev_scan',      name: 'Revolution Scan',  outer: '#09090b', mid: '#06b6d4', inner: '#f472b6', corner: '#ffffff', style: 'laser',     fx: 'rev-scan',      animated: true, premium: false, unlock: { type: 'stat', stat: 'revolutions', value: 15, label: 'Trigger 15 Revolutions' } },
  { id: 'prem_flurry',        name: 'Winter Flurry',    outer: '#0c4a6e', mid: '#60a5fa', inner: '#f0f9ff', corner: '#ffffff', style: 'frost',     fx: 'flurry',        animated: true, premium: false, unlock: { type: 'level', value: 18, label: 'Reach Level 18' } },
  { id: 'prem_rainbow',       name: 'Dancing Rainbow',  outer: '#1e1b4b', mid: '#f43f5e', inner: '#fde047', corner: '#38bdf8', style: 'rainbow',   fx: 'rainbow',       animated: true, premium: false, unlock: { type: 'level', value: 22, label: 'Reach Level 22' } },
  { id: 'prem_sparkle',       name: 'Stardust Sparkle', outer: '#713f12', mid: '#facc15', inner: '#fef9c3', corner: '#ffffff', style: 'sparkle',   fx: 'sparkle',       animated: true, premium: false, unlock: { type: 'level', value: 28, label: 'Reach Level 28' } },

  // ---- Founder Supporter Pack Exclusive Animated Frames (6) ----
  { id: 'prem_saber',         name: 'Plasma Saber',     outer: '#082f49', mid: '#38bdf8', inner: '#e0f2fe', corner: '#ffffff', style: 'saber',     fx: 'saber',         animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'prem_crimson',       name: 'Crimson Saber',    outer: '#450a0a', mid: '#ef4444', inner: '#fecaca', corner: '#ffffff', style: 'saber',     fx: 'crimson-saber', animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'prem_holo',          name: 'Prismatic Holo',   outer: '#1e1b4b', mid: '#c084fc', inner: '#67e8f9', corner: '#fef08a', style: 'prism',     fx: 'holo',          animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'prem_lightning',     name: 'Lightning Surge',  outer: '#0f172a', mid: '#3b82f6', inner: '#dbeafe', corner: '#ffffff', style: 'lightning', fx: 'lightning',     animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'prem_ember',         name: 'Ember Forge',      outer: '#2a0a04', mid: '#ea580c', inner: '#fed7aa', corner: '#fef08a', style: 'ember',     fx: 'ember',         animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } },
  { id: 'prem_midas',         name: 'Midas Glint',      outer: '#451a03', mid: '#d97706', inner: '#fef08a', corner: '#ffffff', style: 'midas',     fx: 'midas',         animated: true, premium: true, unlock: { type: 'premium', label: 'Founder Pack ($1.99)' } }
];

export const DEFAULT_AVATAR = {
  charId: 'm01',
  mode: 'man',
  expr: 'smirk',
  outfitColor: 'orig',
  hairColor: 'orig',
  bg: 'emerald',
  bgPattern: 'checker',
  frame: 'brass'
};

export function defaultAvatar() {
  return { ...DEFAULT_AVATAR };
}

/* ==================== UNLOCK & SANITIZE HELPERS ==================== */
export function isAvatarItemUnlocked(item, settings, lvInfo) {
  if (!item || !item.unlock) return true;
  if (settings?.profile?.devAvatarUnlocked) return true;
  const u = item.unlock;
  const lv = lvInfo?.level || 1;
  const cleared = Array.isArray(settings?.ladder?.clearedTiers) ? settings.ladder.clearedTiers : [];
  if (u.type === 'premium') return !!settings?.profile?.supporterPack;
  if (u.type === 'level') return lv >= u.value;
  if (u.type === 'tier') return cleared.includes(u.value) || (u.value === 11 && !!settings?.ladder?.apexCrown);
  if (u.type === 'perfectGames') return (settings?.ledger?.perfectGames || 0) >= u.value;
  if (u.type === 'stat') return (settings?.ledger?.[u.stat] || 0) >= u.value;
  if (u.type === 'tierOrLevel') {
    return lv >= (u.level || 999) || cleared.includes(u.tier) || (u.tier === 11 && !!settings?.ladder?.apexCrown);
  }
  return true;
}

export function getCharacterById(id) {
  return PLAYER_CHARACTERS.find(c => c.id === id) || PLAYER_CHARACTERS[0];
}

export function sanitizeAvatar(raw, settings, lvInfo) {
  const src = (raw && typeof raw === 'object') ? raw : {};

  // Migrate smoothly from any older procedural prototype schema
  let charId = src.charId;
  if (!PLAYER_CHARACTERS.some(c => c.id === charId)) {
    if (src.mode === 'fem' || src.mode === 'woman') charId = 'f01';
    else if (src.mode === 'animal') charId = 'a01';
    else charId = DEFAULT_AVATAR.charId;
  }
  let ch = getCharacterById(charId);
  if (!isAvatarItemUnlocked(ch, settings, lvInfo)) {
    ch = PLAYER_CHARACTERS.find(c => c.mode === ch.mode && isAvatarItemUnlocked(c, settings, lvInfo)) || PLAYER_CHARACTERS[0];
  }

  const expr = EXPRESSIONS.some(e => e.id === src.expr) ? src.expr : DEFAULT_AVATAR.expr;

  let outfitColor = OUTFIT_PALETTES.some(o => o.id === src.outfitColor) ? src.outfitColor : 'orig';
  const opObj = OUTFIT_PALETTES.find(o => o.id === outfitColor);
  if (!ch.outfitSwap || !isAvatarItemUnlocked(opObj, settings, lvInfo)) outfitColor = 'orig';

  let hairColor = HAIR_PALETTES.some(h => h.id === src.hairColor) ? src.hairColor : 'orig';
  const hpObj = HAIR_PALETTES.find(h => h.id === hairColor);
  if (!ch.hairSwap || !isAvatarItemUnlocked(hpObj, settings, lvInfo)) hairColor = 'orig';

  let bg = BG_COLORS.some(b => b.id === src.bg) ? src.bg : DEFAULT_AVATAR.bg;
  let bgObj = BG_COLORS.find(b => b.id === bg) || BG_COLORS[0];
  if (!isAvatarItemUnlocked(bgObj, settings, lvInfo)) {
    bgObj = BG_COLORS[0];
    bg = bgObj.id;
  }

  const legacyPat = bgObj.pat || DEFAULT_AVATAR.bgPattern;
  let bgPattern = BG_DESIGNS.some(p => p.id === src.bgPattern) ? src.bgPattern : legacyPat;
  if (!isAvatarItemUnlocked(BG_DESIGNS.find(p => p.id === bgPattern), settings, lvInfo)) bgPattern = BG_DESIGNS[0].id;

  const legacyFrameMap = { neon: 'laser', boss_t8: 'laser', crimson: 'royal_flush', emerald: 'candy_cane', amethyst: 'halloween', obsidian: 'boss_t10', diamond: 'apex' };
  const rawFrame = legacyFrameMap[src.frame] || src.frame;
  let frame = FRAMES.some(f => f.id === rawFrame) ? rawFrame : DEFAULT_AVATAR.frame;
  if (!isAvatarItemUnlocked(FRAMES.find(f => f.id === frame), settings, lvInfo)) frame = FRAMES[0].id;

  return {
    charId: ch.id,
    mode: ch.mode,
    expr,
    outfitColor,
    hairColor,
    bg,
    bgPattern,
    frame
  };
}

export function randomizeAvatar(curAv, settings, lvInfo, keepMode = true) {
  const cur = sanitizeAvatar(curAv, settings, lvInfo);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const modes = keepMode ? [cur.mode] : AVATAR_MODES.map(m => m.id);
  const mode = pick(modes);
  const unlockedChars = PLAYER_CHARACTERS.filter(c => c.mode === mode && isAvatarItemUnlocked(c, settings, lvInfo));
  const ch = unlockedChars.length ? pick(unlockedChars) : PLAYER_CHARACTERS[0];
  const unlockedOutfits = OUTFIT_PALETTES.filter(o => isAvatarItemUnlocked(o, settings, lvInfo));
  const unlockedHair = HAIR_PALETTES.filter(h => isAvatarItemUnlocked(h, settings, lvInfo));
  const unlockedBgs = BG_COLORS.filter(b => isAvatarItemUnlocked(b, settings, lvInfo));
  const unlockedPats = BG_DESIGNS.filter(p => isAvatarItemUnlocked(p, settings, lvInfo));
  const unlockedFrames = FRAMES.filter(f => isAvatarItemUnlocked(f, settings, lvInfo));
  return {
    charId: ch.id,
    mode: ch.mode,
    expr: pick(EXPRESSIONS).id,
    outfitColor: ch.outfitSwap && unlockedOutfits.length ? pick(unlockedOutfits).id : 'orig',
    hairColor: ch.hairSwap && unlockedHair.length ? pick(unlockedHair).id : 'orig',
    bg: unlockedBgs.length ? pick(unlockedBgs).id : BG_COLORS[0].id,
    bgPattern: unlockedPats.length ? pick(unlockedPats).id : BG_DESIGNS[0].id,
    frame: unlockedFrames.length ? pick(unlockedFrames).id : FRAMES[0].id
  };
}

export function getAvatarSummaryLabel(av) {
  const ch = getCharacterById(av?.charId);
  const op = OUTFIT_PALETTES.find(o => o.id === av?.outfitColor);
  const hp = HAIR_PALETTES.find(h => h.id === av?.hairColor);
  const parts = [ch.name];
  if (op && op.id !== 'orig') parts.push(op.specialOutfit ? `★ ${op.name}` : op.name);
  if (ch.hairSwap && hp && hp.id !== 'orig') parts.push(hp.name);
  return parts.join(' • ');
}

/* ==================== PIXEL ART COMPOSITOR & ASYNC ASSET CACHE ==================== */
const _sheetImg = new Map();       // cid -> HTMLImageElement | 'loading'
const _maskImg  = new Map();       // cid -> HTMLImageElement | 'loading'
const _sheetData = new Map();      // cid -> ImageData (256x256)
const _maskData  = new Map();      // cid -> Uint8Array (65536, 0=protect, 1=outfit, 2=hair/fur)
const _rendered  = new Map();      // key -> dataURL (PNG)
const _outfitMaskUrl = new Map();  // cid|exprId -> dataURL (128x128 alpha cutout for Founder live outfits)
const _pending   = new Map();      // cid -> Set<{ fn, needMask }>

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (mx === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function drawDitherBackground(ctx, bgObj, patId) {
  const b = bgObj || BG_COLORS[0];
  const pat = patId || b.pat || 'checker';
  ctx.fillStyle = b.c1;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp 90s 16-bit pixel backdrop rendered with any color palette
  ctx.fillStyle = b.c2;
  if (pat === 'checker') {
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        if (((x >> 3) + (y >> 3)) & 1) ctx.fillRect(x, y, 8, 8);
      }
    }
  } else if (pat === 'diagonal') {
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        if ((((x + y) >> 2) % 4) < 2) ctx.fillRect(x, y, 4, 4);
      }
    }
  } else if (pat === 'diamond') {
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        const dx = Math.abs(((x % 16) - 8)), dy = Math.abs(((y % 16) - 8));
        if (dx + dy <= 6) ctx.fillRect(x, y, 4, 4);
      }
    }
  } else if (pat === 'stripes') {
    for (let y = 0; y < 128; y += 8) {
      ctx.fillRect(0, y, 128, 4);
    }
    ctx.fillStyle = b.accent;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, 74, 128, 3);
    ctx.fillRect(0, 92, 128, 2);
    ctx.globalAlpha = 1;
  } else if (pat === 'sunburst') {
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        const ang = Math.atan2(y - 68, x - 64);
        if ((Math.floor((ang + Math.PI) / (Math.PI / 8)) & 1) === 0) ctx.fillRect(x, y, 4, 4);
      }
    }
  } else if (pat === 'stars') {
    for (let y = 0; y < 128; y += 4) {
      if (y > 44) ctx.fillRect(0, y, 128, 2);
    }
    ctx.fillStyle = b.accent;
    const pts = [[16,16],[34,12],[96,18],[110,30],[22,42],[104,52],[14,72],[112,78],[28,96],[106,96]];
    pts.forEach(([sx, sy]) => {
      ctx.fillRect(sx, sy, 2, 2);
      ctx.fillRect(sx - 2, sy, 6, 2);
      ctx.fillRect(sx, sy - 2, 2, 6);
    });
  } else if (pat === 'suits') {
    // Subtle 16-bit tiled card-suit wallpaper (diamonds & spades)
    for (let gy = 8; gy < 124; gy += 22) {
      for (let gx = 8; gx < 124; gx += 22) {
        const ox = ((gy / 22) & 1) ? gx + 10 : gx;
        if (ox > 118) continue;
        const isDia = (((gx + gy) >> 1) & 1) === 0;
        ctx.fillStyle = b.c2;
        if (isDia) {
          ctx.fillRect(ox + 3, gy, 2, 8);
          ctx.fillRect(ox + 2, gy + 1, 4, 6);
          ctx.fillRect(ox + 1, gy + 3, 6, 2);
        } else {
          ctx.fillRect(ox + 3, gy, 2, 6);
          ctx.fillRect(ox + 1, gy + 2, 6, 3);
          ctx.fillRect(ox + 2, gy + 6, 4, 2);
        }
        ctx.fillStyle = b.accent;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(ox + 3, gy + 2, 2, 2);
        ctx.globalAlpha = 1;
      }
    }
  } else if (pat === 'halftone') {
    // Bold 90s comic/arcade halftone dot matrix growing toward the bottom
    for (let y = 4; y < 126; y += 8) {
      const sz = y < 40 ? 2 : (y < 84 ? 4 : 6);
      const off = ((y >> 3) & 1) ? 4 : 0;
      for (let x = 2 + off; x < 126; x += 8) {
        ctx.fillRect(x, y, sz, sz);
      }
    }
    ctx.fillStyle = b.accent;
    ctx.globalAlpha = 0.18;
    for (let x = 4; x < 124; x += 12) ctx.fillRect(x, 10, 4, 4);
    ctx.globalAlpha = 1;
  } else if (pat === 'waves') {
    // Classic Japanese Seigaiha scalloped wave arches
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const row = Math.floor(y / 14);
        const cx = ((x + (row & 1) * 14) % 28) - 14;
        const cy = (y % 14);
        const r = Math.hypot(cx, cy);
        if ((r >= 5 && r < 7.5) || (r >= 10.5 && r < 13)) {
          ctx.fillStyle = r < 8 ? b.accent : b.c2;
          ctx.globalAlpha = r < 8 ? 0.34 : 1;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'grid') {
    // Synthwave 90s perspective horizon grid
    for (let y = 0; y < 66; y += 6) ctx.fillRect(0, y, 128, 2);
    ctx.fillStyle = b.accent;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(0, 66, 128, 2);
    [74, 84, 98, 114].forEach(hy => ctx.fillRect(0, hy, 128, 2));
    for (let k = -5; k <= 5; k++) {
      for (let t = 0; t <= 60; t += 2) {
        const py = 66 + t;
        const px = Math.round(64 + k * (10 + t * 0.48));
        if (px >= 0 && px < 128) ctx.fillRect(px, py, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'bricks') {
    // Hand-shaded parlour vault brickwork
    for (let y = 0; y < 128; y += 12) {
      const shift = ((y / 12) & 1) ? 10 : 0;
      for (let x = -10; x < 132; x += 20) {
        ctx.fillStyle = b.c2;
        ctx.fillRect(x + shift + 1, y + 1, 18, 10);
        ctx.fillStyle = b.accent;
        ctx.globalAlpha = 0.14;
        ctx.fillRect(x + shift + 1, y + 1, 18, 2);
        ctx.globalAlpha = 1;
      }
    }
  } else if (pat === 'spotlight') {
    // Dramatic theater spotlight cone from top center
    for (let y = 0; y < 128; y += 4) {
      const halfW = 18 + y * 0.42;
      ctx.fillStyle = b.c2;
      ctx.fillRect(Math.round(64 - halfW), y, Math.round(halfW * 2), 4);
      ctx.fillStyle = b.accent;
      ctx.globalAlpha = 0.18;
      const innerW = 8 + y * 0.22;
      ctx.fillRect(Math.round(64 - innerW), y, Math.round(innerW * 2), 4);
      ctx.globalAlpha = 1;
    }
  }

  // Subtle top-center warm spotlight dither glow
  ctx.fillStyle = b.accent;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(24, 12, 80, 72);
  ctx.globalAlpha = 0.08;
  ctx.fillRect(12, 24, 104, 88);
  ctx.globalAlpha = 1.0;
}

function drawPixelFrame(ctx, frObj) {
  const fr = frObj || FRAMES[0];
  const st = fr.style || 'bevel';

  // Helper to draw a crisp 1px dark outer hairline
  ctx.fillStyle = '#0c0a12';
  ctx.fillRect(0, 0, 128, 1); ctx.fillRect(0, 127, 128, 1);
  ctx.fillRect(0, 0, 1, 128); ctx.fillRect(127, 0, 1, 128);

  if (st === 'candy') {
    // Festive diagonal red-and-white peppermint stripes (5px border)
    for (let i = 1; i < 127; i++) {
      for (let t = 1; t <= 4; t++) {
        const stripeTop = ((i + t) >> 2) & 1;
        const stripeBot = ((i + (127 - t)) >> 2) & 1;
        ctx.fillStyle = stripeTop ? '#ffffff' : '#dc2626';
        ctx.fillRect(i, t, 1, 1);
        ctx.fillStyle = stripeBot ? '#ffffff' : '#dc2626';
        ctx.fillRect(i, 127 - t, 1, 1);
        const stripeL = ((t + i) >> 2) & 1;
        const stripeR = (((127 - t) + i) >> 2) & 1;
        ctx.fillStyle = stripeL ? '#ffffff' : '#dc2626';
        ctx.fillRect(t, i, 1, 1);
        ctx.fillStyle = stripeR ? '#ffffff' : '#dc2626';
        ctx.fillRect(127 - t, i, 1, 1);
      }
    }
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(5, 5, 118, 1); ctx.fillRect(5, 122, 118, 1);
    ctx.fillRect(5, 5, 1, 118); ctx.fillRect(122, 5, 1, 118);
    // Pixel holly leaves + red berries in top-left & bottom-left corners
    const drawHolly = (hx, hy) => {
      ctx.fillStyle = '#15803d';
      ctx.fillRect(hx, hy + 2, 6, 4); ctx.fillRect(hx + 2, hy, 4, 6);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(hx + 1, hy + 2, 2, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(hx + 4, hy + 4, 3, 3); ctx.fillRect(hx + 7, hy + 3, 3, 3);
      ctx.fillStyle = '#fecaca';
      ctx.fillRect(hx + 5, hy + 4, 1, 1); ctx.fillRect(hx + 8, hy + 3, 1, 1);
    };
    drawHolly(3, 3);
    drawHolly(3, 116);
    return;
  }

  if (st === 'laser') {
    // Dark obsidian rim with blazing cyan & magenta laser rails + bright corner nodes
    ctx.fillStyle = '#09090b';
    ctx.fillRect(1, 1, 126, 4); ctx.fillRect(1, 123, 126, 4);
    ctx.fillRect(1, 1, 4, 126); ctx.fillRect(123, 1, 4, 126);
    // Razor cyan laser beam on top/left, magenta beam on bottom/right
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(2, 2, 124, 2); ctx.fillRect(2, 2, 2, 124);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(2, 124, 124, 2); ctx.fillRect(124, 2, 2, 124);
    // White-hot laser core lines
    ctx.fillStyle = '#ecfeff';
    ctx.fillRect(6, 2, 42, 1); ctx.fillRect(2, 6, 1, 42);
    ctx.fillStyle = '#fdf2f8';
    ctx.fillRect(78, 125, 42, 1); ctx.fillRect(125, 78, 1, 42);
    // Corner plasma emitters
    [[1,1,'#67e8f9'],[122,1,'#f472b6'],[1,122,'#f472b6'],[122,122,'#67e8f9']].forEach(([cx, cy, col]) => {
      ctx.fillStyle = col; ctx.fillRect(cx, cy, 5, 5);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 1, cy + 1, 3, 3);
    });
    return;
  }

  if (st === 'saber') {
    // Glowing energy blade frame: dark hilt edges + saturated aura + white-hot center blade
    ctx.fillStyle = fr.outer;
    ctx.fillRect(1, 1, 126, 4); ctx.fillRect(1, 123, 126, 4);
    ctx.fillRect(1, 1, 4, 126); ctx.fillRect(123, 1, 4, 126);
    ctx.fillStyle = fr.mid;
    ctx.fillRect(1, 1, 126, 3); ctx.fillRect(1, 124, 126, 3);
    ctx.fillRect(1, 1, 3, 126); ctx.fillRect(124, 1, 3, 126);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 2, 124, 1); ctx.fillRect(2, 125, 124, 1);
    ctx.fillRect(2, 2, 1, 124); ctx.fillRect(125, 2, 1, 124);
    // Metallic emitter hilts at bottom-left & top-right corners
    ctx.fillStyle = '#334155';
    ctx.fillRect(1, 118, 6, 9); ctx.fillRect(121, 1, 6, 9);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(2, 120, 4, 2); ctx.fillRect(2, 124, 4, 2);
    ctx.fillRect(122, 3, 4, 2); ctx.fillRect(122, 7, 4, 2);
    ctx.fillStyle = fr.mid;
    ctx.fillRect(3, 122, 2, 1); ctx.fillRect(123, 5, 2, 1);
    return;
  }

  if (st === 'rainbow') {
    // Vivid 6-color pixel rainbow border stepping smoothly around the perimeter
    const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    for (let i = 1; i < 127; i++) {
      const cTop = cols[Math.floor(i / 6) % cols.length];
      const cBot = cols[Math.floor((127 - i + 18) / 6) % cols.length];
      const cLeft = cols[Math.floor((i + 12) / 6) % cols.length];
      const cRight = cols[Math.floor((127 - i + 30) / 6) % cols.length];
      ctx.fillStyle = cTop;   ctx.fillRect(i, 1, 1, 4);
      ctx.fillStyle = cBot;   ctx.fillRect(i, 123, 1, 4);
      ctx.fillStyle = cLeft;  ctx.fillRect(1, i, 4, 1);
      ctx.fillStyle = cRight; ctx.fillRect(123, i, 4, 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(2, 2, 124, 1); ctx.fillRect(2, 2, 1, 124);
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(5, 5, 118, 1); ctx.fillRect(5, 122, 118, 1);
    ctx.fillRect(5, 5, 1, 118); ctx.fillRect(122, 5, 1, 118);
    return;
  }

  if (st === 'bamboo') {
    // Warm segmented bamboo stalks + dark joints + tropical hibiscus flower in bottom-left
    ctx.fillStyle = '#4d7c0f';
    ctx.fillRect(1, 1, 126, 4); ctx.fillRect(1, 123, 126, 4);
    ctx.fillRect(1, 1, 4, 126); ctx.fillRect(123, 1, 4, 126);
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(2, 2, 124, 2); ctx.fillRect(2, 124, 124, 2);
    ctx.fillRect(2, 2, 2, 124); ctx.fillRect(124, 2, 2, 124);
    ctx.fillStyle = '#ecfccb';
    ctx.fillRect(2, 2, 124, 1); ctx.fillRect(2, 2, 1, 124);
    // Bamboo segment nodes every 16px
    for (let i = 14; i < 118; i += 16) {
      ctx.fillStyle = '#365314';
      ctx.fillRect(i, 1, 2, 4); ctx.fillRect(i, 123, 2, 4);
      ctx.fillRect(1, i, 4, 2); ctx.fillRect(123, i, 4, 2);
      ctx.fillStyle = '#d9f99d';
      ctx.fillRect(i + 2, 2, 1, 2); ctx.fillRect(2, i + 2, 2, 1);
    }
    ctx.fillStyle = '#1a2e05';
    ctx.fillRect(5, 5, 118, 1); ctx.fillRect(5, 122, 118, 1);
    ctx.fillRect(5, 5, 1, 118); ctx.fillRect(122, 5, 1, 118);
    // Tropical coral-pink hibiscus + palm leaves in bottom-left
    ctx.fillStyle = '#15803d';
    ctx.fillRect(3, 108, 7, 4); ctx.fillRect(13, 115, 8, 4);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(4, 109, 5, 2); ctx.fillRect(14, 116, 6, 2);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(6, 111, 10, 10);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(7, 110, 8, 3); ctx.fillRect(7, 119, 8, 3);
    ctx.fillRect(5, 112, 3, 8); ctx.fillRect(14, 112, 3, 8);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(10, 115, 3, 3);
    return;
  }

  if (st === 'joker') {
    // Split magenta/cyan harlequin checkerboard border + gold jester cap in top-left
    for (let i = 1; i < 127; i += 4) {
      const alt = ((i - 1) >> 2) & 1;
      ctx.fillStyle = alt ? '#ec4899' : '#06b6d4';
      ctx.fillRect(i, 1, Math.min(4, 127 - i), 4);
      ctx.fillRect(1, i, 4, Math.min(4, 127 - i));
      ctx.fillStyle = alt ? '#06b6d4' : '#ec4899';
      ctx.fillRect(i, 123, Math.min(4, 127 - i), 4);
      ctx.fillRect(123, i, 4, Math.min(4, 127 - i));
    }
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(5, 5, 118, 1); ctx.fillRect(5, 122, 118, 1);
    ctx.fillRect(5, 5, 1, 118); ctx.fillRect(122, 5, 1, 118);
    // Tiny pixel jester cap with golden bells in top-left
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(4, 4, 17, 11);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(5, 7, 7, 6); ctx.fillRect(5, 5, 4, 3);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(12, 7, 8, 6); ctx.fillRect(15, 5, 5, 3);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(5, 12, 15, 2);
    ctx.fillRect(4, 4, 2, 2); ctx.fillRect(19, 4, 2, 2); ctx.fillRect(11, 5, 2, 2);
    return;
  }

  if (st === 'arcade') {
    // Chunky 90s CRT arcade cabinet bezel + 3 colorful pixel buttons in bottom-left
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(1, 1, 126, 5); ctx.fillRect(1, 122, 126, 5);
    ctx.fillRect(1, 1, 5, 126); ctx.fillRect(122, 1, 5, 126);
    ctx.fillStyle = '#475569';
    ctx.fillRect(2, 2, 124, 2); ctx.fillRect(2, 2, 2, 124);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(5, 5, 118, 1); ctx.fillRect(5, 122, 118, 1);
    ctx.fillRect(5, 5, 1, 118); ctx.fillRect(122, 5, 1, 118);
    // Bottom-left control deck strip with Red / Yellow / Cyan arcade buttons
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 114, 29, 11);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(5, 115, 27, 1);
    [[7, '#ef4444', '#fca5a5'], [15, '#facc15', '#fef08a'], [23, '#06b6d4', '#a5f3fc']].forEach(([bx, col, hi]) => {
      ctx.fillStyle = col; ctx.fillRect(bx, 117, 6, 6);
      ctx.fillStyle = hi;  ctx.fillRect(bx + 1, 118, 2, 2);
    });
    return;
  }

  // Default sleek 4px beveled metallic/jewel rim (shared base for remaining styles)
  ctx.fillStyle = fr.mid;
  ctx.fillRect(1, 1, 126, 3); ctx.fillRect(1, 124, 126, 3);
  ctx.fillRect(1, 1, 3, 126); ctx.fillRect(124, 1, 3, 126);
  ctx.fillStyle = fr.inner;
  ctx.fillRect(2, 2, 124, 1); ctx.fillRect(2, 2, 1, 124);
  ctx.fillStyle = fr.outer;
  ctx.fillRect(4, 4, 120, 1); ctx.fillRect(4, 123, 120, 1);
  ctx.fillRect(4, 4, 1, 120); ctx.fillRect(123, 4, 1, 120);

  // Corner rivets
  ctx.fillStyle = fr.corner;
  [[1,1],[124,1],[1,124],[124,124]].forEach(([cx, cy]) => ctx.fillRect(cx, cy, 3, 3));
  if (fr.gem) {
    ctx.fillStyle = fr.gem;
    [[2,2],[124,2],[2,124],[124,124]].forEach(([gx, gy]) => ctx.fillRect(gx, gy, 2, 2));
  }

  if (st === 'mahogany') {
    // Rich dark wood-grain streaks + antique gold brass corner bolts
    ctx.fillStyle = '#451a03';
    for (let i = 10; i < 118; i += 14) {
      ctx.fillRect(i, 2, 6, 1); ctx.fillRect(i + 4, 125, 6, 1);
      ctx.fillRect(2, i, 1, 6); ctx.fillRect(125, i + 4, 1, 6);
    }
    ctx.fillStyle = '#eab308';
    [[1,1],[122,1],[1,122],[122,122]].forEach(([cx, cy]) => {
      ctx.fillRect(cx, cy, 5, 5);
      ctx.fillStyle = '#fef08a'; ctx.fillRect(cx + 1, cy + 1, 2, 2);
      ctx.fillStyle = '#eab308';
    });
  } else if (st === 'sakura') {
    // Delicate 5-petal cherry blossoms in top-left & bottom-left corners
    const drawBlossom = (bx, by) => {
      ctx.fillStyle = '#db2777';
      ctx.fillRect(bx + 2, by, 4, 9); ctx.fillRect(bx, by + 2, 9, 4);
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(bx + 3, by + 1, 2, 7); ctx.fillRect(bx + 1, by + 3, 7, 2);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(bx + 1, by + 1, 2, 2); ctx.fillRect(bx + 6, by + 1, 2, 2);
      ctx.fillRect(bx + 1, by + 6, 2, 2); ctx.fillRect(bx + 6, by + 6, 2, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bx + 3, by + 3, 3, 3);
    };
    drawBlossom(3, 3);
    drawBlossom(4, 114);
    // Tiny drifting pink petal near bottom-left
    ctx.fillStyle = '#fbcfe8'; ctx.fillRect(16, 120, 3, 2);
  } else if (st === 'frost') {
    // Crisp hanging pixel icicles along top rim + sparkling snowflake in bottom-left
    [10, 22, 34, 94, 106, 116].forEach((ix, idx) => {
      const h = (idx % 2 === 0) ? 7 : 5;
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(ix, 4, 3, h - 1);
      ctx.fillStyle = '#e0f2fe'; ctx.fillRect(ix + 1, 4, 1, h);
    });
    // Pixel snowflake in bottom-left
    const sx = 10, sy = 117;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(sx - 6, sy - 6, 13, 13);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(sx - 5, sy, 11, 1); ctx.fillRect(sx, sy - 5, 1, 11);
    ctx.fillRect(sx - 3, sy - 3, 7, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 4, sy, 9, 1); ctx.fillRect(sx, sy - 4, 1, 9);
    ctx.fillRect(sx - 2, sy - 2, 1, 1); ctx.fillRect(sx + 2, sy - 2, 1, 1);
    ctx.fillRect(sx - 2, sy + 2, 1, 1); ctx.fillRect(sx + 2, sy + 2, 1, 1);
  } else if (st === 'clover') {
    // Crisp 4-leaf Irish emerald shamrock + stem in bottom-left
    const cx = 11, cy = 115;
    ctx.fillStyle = '#052e16'; ctx.fillRect(cx - 7, cy - 6, 15, 15);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(cx - 5, cy - 4, 5, 5); ctx.fillRect(cx + 1, cy - 4, 5, 5);
    ctx.fillRect(cx - 5, cy + 1, 5, 5); ctx.fillRect(cx + 1, cy + 1, 5, 5);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(cx - 4, cy - 3, 2, 2); ctx.fillRect(cx + 2, cy - 3, 2, 2);
    ctx.fillRect(cx - 4, cy + 2, 2, 2); ctx.fillRect(cx + 2, cy + 2, 2, 2);
    ctx.fillStyle = '#facc15'; ctx.fillRect(cx, cy, 1, 2);
    ctx.fillStyle = '#15803d'; ctx.fillRect(cx, cy + 5, 2, 4); ctx.fillRect(cx - 1, cy + 8, 2, 2);
  } else if (st === 'stop8') {
    // Unmistakable red & white 8-STOP octagon sign in bottom-left corner!
    const ox = 4, oy = 108;
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(ox + 2, oy - 1, 12, 18); ctx.fillRect(ox - 1, oy + 2, 18, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 3, oy, 10, 16); ctx.fillRect(ox, oy + 3, 16, 10);
    ctx.fillRect(ox + 1, oy + 1, 14, 14);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox + 4, oy + 1, 8, 14); ctx.fillRect(ox + 1, oy + 4, 14, 8);
    ctx.fillRect(ox + 2, oy + 2, 12, 12);
    // Crisp white pixel "8" centered in the STOP octagon
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 6, oy + 4, 4, 1);
    ctx.fillRect(ox + 5, oy + 5, 1, 2); ctx.fillRect(ox + 10, oy + 5, 1, 2);
    ctx.fillRect(ox + 6, oy + 7, 4, 1);
    ctx.fillRect(ox + 5, oy + 8, 1, 3); ctx.fillRect(ox + 10, oy + 8, 1, 3);
    ctx.fillRect(ox + 6, oy + 11, 4, 1);
  } else if (st === 'snipe3s') {
    // Glowing cyan targeting crosshair + mini spade pip in bottom-left!
    const rx = 12, ry = 115;
    ctx.fillStyle = '#082f49'; ctx.fillRect(rx - 8, ry - 8, 17, 17);
    ctx.fillStyle = '#22d3ee';
    // Outer targeting ring + 4 crosshair ticks
    ctx.fillRect(rx - 5, ry - 7, 11, 1); ctx.fillRect(rx - 5, ry + 7, 11, 1);
    ctx.fillRect(rx - 7, ry - 5, 1, 11); ctx.fillRect(rx + 7, ry - 5, 1, 11);
    ctx.fillRect(rx - 8, ry, 4, 1); ctx.fillRect(rx + 5, ry, 4, 1);
    ctx.fillRect(rx, ry - 8, 1, 4); ctx.fillRect(rx, ry + 5, 1, 4);
    // Crisp white spade inside reticle
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx, ry - 3, 1, 6); ctx.fillRect(rx - 1, ry - 2, 3, 4);
    ctx.fillRect(rx - 3, ry, 7, 2); ctx.fillRect(rx - 2, ry + 3, 5, 1);
  } else if (st === 'seal') {
    // Double gold inner rail + crimson wax seal in bottom-left
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5, 5, 118, 1); ctx.fillRect(5, 122, 118, 1);
    ctx.fillRect(5, 5, 1, 118); ctx.fillRect(122, 5, 1, 118);
    // Crimson wax seal with gold B-crest in bottom-left
    const wx = 12, wy = 115;
    ctx.fillStyle = '#0c0a12'; ctx.fillRect(wx - 7, wy - 7, 15, 15);
    ctx.fillStyle = '#991b1b'; ctx.fillRect(wx - 6, wy - 6, 13, 13);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(wx - 5, wy - 5, 11, 11);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(wx - 3, wy - 3, 7, 1); ctx.fillRect(wx - 3, wy + 3, 7, 1);
    ctx.fillRect(wx - 3, wy - 3, 1, 7); ctx.fillRect(wx + 3, wy - 3, 1, 7);
    ctx.fillRect(wx - 1, wy - 1, 3, 3);
  } else if (st === 'lightning') {
    // Electric storm bezel with pixel lightning bolts in top-left & bottom-left
    const drawBolt = (bx, by) => {
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(bx + 3, by, 5, 4); ctx.fillRect(bx + 1, by + 3, 8, 3); ctx.fillRect(bx + 3, by + 5, 5, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 4, by + 1, 2, 3); ctx.fillRect(bx + 2, by + 4, 5, 1); ctx.fillRect(bx + 4, by + 5, 2, 4);
    };
    drawBolt(3, 3);
    drawBolt(3, 114);
  } else if (st === 'ember') {
    // Molten forged dark iron + glowing orange-gold ember seams in bottom-left
    ctx.fillStyle = '#f97316';
    for (let i = 10; i < 118; i += 16) {
      ctx.fillRect(i, 2, 5, 1); ctx.fillRect(i + 6, 125, 5, 1);
    }
    // Glowing volcanic flame tuft in bottom-left
    ctx.fillStyle = '#dc2626'; ctx.fillRect(5, 112, 10, 10);
    ctx.fillStyle = '#f97316'; ctx.fillRect(6, 110, 8, 10);
    ctx.fillStyle = '#fde047'; ctx.fillRect(8, 113, 4, 7);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(9, 116, 2, 3);
  } else if (st === 'midas') {
    // Heavy double bullion-gold bevel + crisp white-gold corner diamonds
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(4, 4, 120, 2); ctx.fillRect(4, 122, 120, 2);
    ctx.fillRect(4, 4, 2, 120); ctx.fillRect(122, 4, 2, 120);
    ctx.fillStyle = '#fef9c3';
    [[3,3],[123,3],[3,123],[123,123]].forEach(([dx, dy]) => {
      ctx.fillRect(dx - 1, dy, 3, 1); ctx.fillRect(dx, dy - 1, 1, 3);
    });
  } else if (st === 'flush') {
    // Fanned 5-card mini Royal Flush tucked cleanly into the bottom-left corner!
    const cards = [
      { x: 4,  y: 109, pip: '#dc2626' },
      { x: 9,  y: 106, pip: '#dc2626' },
      { x: 14, y: 104, pip: '#dc2626' },
      { x: 19, y: 106, pip: '#dc2626' },
      { x: 24, y: 109, pip: '#dc2626' }
    ];
    cards.forEach((c, idx) => {
      ctx.fillStyle = '#0c0a12';
      ctx.fillRect(c.x - 1, c.y - 1, 11, 15);
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(c.x, c.y, 9, 13);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(c.x, c.y + 11, 9, 2);
      // Crisp red diamond/heart royal pip in center + gold royal trim
      ctx.fillStyle = c.pip;
      ctx.fillRect(c.x + 3, c.y + 4, 3, 3);
      ctx.fillRect(c.x + 4, c.y + 3, 1, 5);
      if (idx === 2) {
        // Center Ace gold glint
        ctx.fillStyle = '#eab308';
        ctx.fillRect(c.x + 1, c.y + 1, 2, 2);
      }
    });
  } else if (st === 'spooky') {
    // Halloween alternating purple/orange corner accents + pixel jack-o'-lantern (bottom-left) + pixel bat (top-left)
    ctx.fillStyle = '#a855f7';
    for (let i = 8; i < 120; i += 12) {
      ctx.fillRect(i, 1, 4, 2); ctx.fillRect(i, 125, 4, 2);
    }
    // Cute glowing 16-bit pumpkin in bottom-left
    const px = 4, py = 109;
    ctx.fillStyle = '#15803d'; ctx.fillRect(px + 6, py - 3, 3, 3);
    ctx.fillStyle = '#0c0a12'; ctx.fillRect(px - 1, py, 16, 13);
    ctx.fillStyle = '#ea580c'; ctx.fillRect(px, py + 1, 14, 11);
    ctx.fillStyle = '#fb923c'; ctx.fillRect(px + 2, py + 2, 10, 9);
    ctx.fillStyle = '#fef08a'; // glowing carved eyes & toothy grin
    ctx.fillRect(px + 3, py + 4, 3, 2); ctx.fillRect(px + 8, py + 4, 3, 2);
    ctx.fillRect(px + 3, py + 8, 8, 2);
    ctx.fillStyle = '#ea580c'; ctx.fillRect(px + 5, py + 8, 1, 1); ctx.fillRect(px + 8, py + 9, 1, 1);
    // Tiny pixel bat in top-left
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(5, 7, 12, 3); ctx.fillRect(7, 5, 8, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(9, 7, 1, 1); ctx.fillRect(12, 7, 1, 1);
  } else if (st === 'crown') {
    // Grand Baron ornate gold crown emblem in top-left corner + crimson jewels
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(4, 5, 16, 11);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(5, 8, 14, 7);
    ctx.fillRect(5, 5, 3, 4); ctx.fillRect(10, 4, 4, 5); ctx.fillRect(16, 5, 3, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(6, 9, 12, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(11, 11, 2, 2); ctx.fillRect(7, 11, 1, 2); ctx.fillRect(16, 11, 1, 2);
  } else if (st === 'spade') {
    // Midnight Cobalt gold-trimmed spade pip in top-left
    ctx.fillStyle = '#0c0a12'; ctx.fillRect(5, 5, 9, 10);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(9, 6, 1, 7); ctx.fillRect(8, 7, 3, 5); ctx.fillRect(6, 9, 7, 3);
    ctx.fillStyle = '#eff6ff'; ctx.fillRect(7, 13, 5, 1);
  } else if (st === 'shark') {
    // Apex Shark jagged crimson-and-white teeth accents on top-left & bottom-left
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(1, 1, 22, 3); ctx.fillRect(1, 124, 22, 3);
    ctx.fillStyle = '#ffffff';
    for (let tx = 4; tx <= 18; tx += 4) {
      ctx.fillRect(tx, 4, 2, 3);
      ctx.fillRect(tx, 121, 2, 3);
    }
  } else if (st === 'prism' || st === 'sparkle') {
    // Crisp 4-point pixel stars on top-left & bottom-left corners
    const drawStar = (sx, sy, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(sx - 3, sy, 7, 1);
      ctx.fillRect(sx, sy - 3, 1, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    };
    drawStar(9, 9, st === 'prism' ? '#67e8f9' : '#fde047');
    drawStar(10, 118, st === 'prism' ? '#f472b6' : '#fef08a');
    drawStar(118, 10, '#fef08a');
  }
}

function buildOutfitCutoutDataUrl(cid, exprId) {
  const ofxKey = `${cid}|${exprId}`;
  const cached = _outfitMaskUrl.get(ofxKey);
  if (cached) return cached;
  const spData = _sheetData.get(cid);
  const mkArr = _maskData.get(cid);
  if (!spData || !mkArr) return null;

  const ex = EXPRESSIONS.find(e => e.id === exprId) || EXPRESSIONS[0];
  const ox = ex.gx * 128, oy = ex.gy * 128;
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  const out = ctx.createImageData(128, 128);
  const dst = out.data, src = spData.data;

  // Clip strictly to the hand-cleaned Outfit mask (v === 1) inside the inner 5px frame rim
  for (let y = 5; y <= 122; y++) {
    for (let x = 5; x <= 122; x++) {
      const si = (oy + y) * 256 + (ox + x);
      if (src[si * 4 + 3] >= 128 && mkArr[si] === 1) {
        const di = (y * 128 + x) * 4;
        dst[di] = 255; dst[di + 1] = 255; dst[di + 2] = 255; dst[di + 3] = 255;
      }
    }
  }
  ctx.putImageData(out, 0, 0);
  const url = cv.toDataURL('image/png');
  if (_outfitMaskUrl.size > 160) {
    const firstKey = _outfitMaskUrl.keys().next().value;
    _outfitMaskUrl.delete(firstKey);
  }
  _outfitMaskUrl.set(ofxKey, url);
  return url;
}

function buildCompositeDataUrl(cid, exprId, outfitColorId, hairColorId, bgId, bgPatternId, frameId) {
  const spData = _sheetData.get(cid);
  if (!spData) return null;
  const ex = EXPRESSIONS.find(e => e.id === exprId) || EXPRESSIONS[0];
  const op = OUTFIT_PALETTES.find(o => o.id === outfitColorId) || OUTFIT_PALETTES[0];
  const hp = HAIR_PALETTES.find(h => h.id === hairColorId) || HAIR_PALETTES[0];
  const bg = BG_COLORS.find(b => b.id === bgId) || BG_COLORS[0];
  const patId = BG_DESIGNS.some(p => p.id === bgPatternId) ? bgPatternId : (bg.pat || 'checker');
  const fr = FRAMES.find(f => f.id === frameId) || FRAMES[0];
  const ch = getCharacterById(cid);
  const useOutfitMask = !!(ch.outfitSwap && (op.ramp || op.fx));
  const useHairMask = !!(ch.hairSwap && hp.ramp);
  const needMask = useOutfitMask || useHairMask;
  const mkArr = needMask ? _maskData.get(cid) : null;
  if (needMask && !mkArr) return null;

  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  // 1. Dithered 90s pixel background (any design x any color)
  drawDitherBackground(ctx, bg, patId);

  // 2. Character quadrant (with optional zero-bleed 2-layer Outfit + Hair/Fur recolor)
  const ox = ex.gx * 128, oy = ex.gy * 128;
  const imgOut = ctx.getImageData(0, 0, 128, 128);
  const dst = imgOut.data, src = spData.data;

  let p10 = 0.20, p90 = 0.55;
  let hP10 = 0.14, hP90 = 0.50;
  if (needMask && mkArr) {
    const ls = [], hLs = [];
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const si = (oy + y) * 256 + (ox + x);
        if (src[si * 4 + 3] < 128) continue;
        const mv = mkArr[si];
        if (useOutfitMask && mv === 1) {
          ls.push(rgbToHsl(src[si * 4], src[si * 4 + 1], src[si * 4 + 2])[2]);
        } else if (useHairMask && mv === 2) {
          hLs.push(rgbToHsl(src[si * 4], src[si * 4 + 1], src[si * 4 + 2])[2]);
        }
      }
    }
    if (ls.length >= 5) {
      ls.sort((a, b) => a - b);
      p10 = ls[Math.floor(ls.length * 0.08)];
      p90 = Math.max(p10 + 0.08, ls[Math.floor(ls.length * 0.92)]);
    }
    if (hLs.length >= 5) {
      hLs.sort((a, b) => a - b);
      hP10 = hLs[Math.floor(hLs.length * 0.08)];
      hP90 = Math.max(hP10 + 0.08, hLs[Math.floor(hLs.length * 0.92)]);
    }
  }

  const ramp = op.ramp;
  const fx = op.fx || null;
  const hRamp = hp.ramp;
  for (let y = 0; y < 128; y++) {
    const qy = y & ~1;
    for (let x = 0; x < 128; x++) {
      const si = (oy + y) * 256 + (ox + x);
      if (src[si * 4 + 3] < 128) continue;
      let r = src[si * 4], g = src[si * 4 + 1], b = src[si * 4 + 2];
      const mv = mkArr ? mkArr[si] : 0;
      if (useOutfitMask && mv === 1) {
        const l = rgbToHsl(r, g, b)[2];
        const norm = Math.max(-0.18, Math.min(1.18, (l - p10) / (p90 - p10)));
        const n01 = Math.max(0, Math.min(1, norm));
        if (fx === 'tiedye') {
          const qx = x & ~1;
          const dx = qx - 64, dy = qy - 102;
          const ang = Math.atan2(dy, dx);
          const dist = Math.hypot(dx, dy);
          const hue = ((ang * 114.59 + dist * 6.4 + Math.sin(ang * 3 + dist * 0.16) * 32) % 360 + 360) % 360;
          const nl = n01 < 0.16 ? (0.11 + n01 * 0.8) : (0.24 + n01 * 0.44);
          const sat = n01 < 0.16 ? 0.72 : 0.9;
          [r, g, b] = hslToRgb(hue, sat, Math.min(0.86, nl));
        } else if (fx === 'glow') {
          // Radioactive phosphor glow-in-the-dark green with crisp dark ink outlines
          if (n01 < 0.14) {
            [r, g, b] = hslToRgb(142, 0.65, 0.08 + n01 * 0.65);
          } else {
            const hue = 132 - n01 * 42; // deep emerald -> electric lime -> white-hot phosphor
            const nl = 0.28 + Math.pow(n01, 0.82) * 0.56;
            [r, g, b] = hslToRgb(hue, 0.96, Math.min(0.90, nl));
          }
        } else if (fx === 'holo') {
          // Trading-card iridescent foil sheen
          const qx = x & ~1;
          const hue = ((qx * 3.1 + qy * 2.3 + n01 * 110) % 360 + 360) % 360;
          const nl = n01 > 0.80 ? (0.72 + (n01 - 0.80) * 0.9) : (0.18 + n01 * 0.54);
          const sat = n01 > 0.84 ? 0.55 : 0.78;
          [r, g, b] = hslToRgb(hue, sat, Math.min(0.92, nl));
        } else if (fx === 'vaporwave') {
          // Hot magenta -> imperial violet -> electric cyan diagonal ombré
          const qx = x & ~1;
          const t = Math.max(0, Math.min(1, ((qy - 64) / 60) * 0.72 + ((qx - 24) / 80) * 0.35));
          const hue = 326 - t * 138; // 326 (hot pink) -> 260 (violet) -> 188 (cyan)
          const nl = 0.15 + n01 * 0.54;
          [r, g, b] = hslToRgb(hue, 0.86, Math.min(0.84, nl));
        } else if (fx === 'chrome_gold') {
          // High-contrast reflective 24K liquid gold specular metal
          const qx = x & ~1;
          const band = Math.sin((qx * 0.12 + qy * 0.08) + n01 * 4.4) * 0.14;
          const m = Math.max(0, Math.min(1, n01 + band));
          const hue = 30 + m * 22;
          const nl = m < 0.22 ? (0.10 + m * 0.55) : (m > 0.76 ? (0.68 + (m - 0.76) * 0.95) : (0.24 + (m - 0.22) * 0.78));
          const sat = m > 0.84 ? 0.92 : 0.84;
          [r, g, b] = hslToRgb(hue, sat, Math.min(0.93, nl));
        } else if (ramp) {
          const nl = Math.max(0.10, Math.min(0.88, ramp.lLo + norm * (ramp.lHi - ramp.lLo)));
          const hShift = (norm - 0.5) * 10.0;
          const sAdj = Math.max(0.06, Math.min(0.88, ramp.s * (1.06 - norm * 0.14)));
          [r, g, b] = hslToRgb(ramp.h + hShift, sAdj, nl);
        }
      } else if (useHairMask && mv === 2) {
        const l = rgbToHsl(r, g, b)[2];
        const norm = Math.max(-0.18, Math.min(1.18, (l - hP10) / (hP90 - hP10)));
        const nl = Math.max(0.08, Math.min(0.88, hRamp.lLo + norm * (hRamp.lHi - hRamp.lLo)));
        const hShift = (norm - 0.5) * 8.0;
        const sAdj = Math.max(0.06, Math.min(0.88, hRamp.s * (1.05 - norm * 0.12)));
        [r, g, b] = hslToRgb(hRamp.h + hShift, sAdj, nl);
      }
      const di = (y * 128 + x) * 4;
      dst[di] = r; dst[di + 1] = g; dst[di + 2] = b; dst[di + 3] = 255;
    }
  }
  ctx.putImageData(imgOut, 0, 0);

  // 3. Crisp luxury pixel frame + bespoke corner art
  drawPixelFrame(ctx, fr);

  return cv.toDataURL('image/png');
}

function notifyPending(cid) {
  const cbs = _pending.get(cid);
  if (!cbs) return;
  const hasSheet = _sheetData.has(cid);
  const hasMask = _maskData.has(cid);
  const ready = [];
  cbs.forEach(entry => {
    if (hasSheet && (!entry.needMask || hasMask)) {
      ready.push(entry);
    }
  });
  ready.forEach(entry => cbs.delete(entry));
  if (cbs.size === 0) _pending.delete(cid);
  ready.forEach(entry => { try { entry.fn(); } catch {} });
}

function ensureCharacterLoaded(cid, needMask, cb) {
  const hasSheet = _sheetData.has(cid);
  const hasMask = !needMask || _maskData.has(cid);
  if (hasSheet && hasMask) {
    if (cb) cb();
    return true;
  }
  if (cb) {
    if (!_pending.has(cid)) _pending.set(cid, new Set());
    _pending.get(cid).add({ fn: cb, needMask: !!needMask });
  }

  if (!_sheetImg.has(cid)) {
    _sheetImg.set(cid, 'loading');
    const im = new Image();
    im.onload = () => {
      _sheetImg.set(cid, im);
      const tc = document.createElement('canvas');
      tc.width = 256; tc.height = 256;
      const tctx = tc.getContext('2d', { willReadFrequently: true });
      tctx.drawImage(im, 0, 0, 256, 256);
      _sheetData.set(cid, tctx.getImageData(0, 0, 256, 256));
      notifyPending(cid);
    };
    im.onerror = () => { _sheetImg.delete(cid); };
    im.src = `./assets/player/${cid}_sheet.webp`;
  }

  if (needMask && !_maskImg.has(cid)) {
    _maskImg.set(cid, 'loading');
    const mk = new Image();
    mk.onload = () => {
      _maskImg.set(cid, mk);
      const tc = document.createElement('canvas');
      tc.width = 256; tc.height = 256;
      const tctx = tc.getContext('2d', { willReadFrequently: true });
      tctx.drawImage(mk, 0, 0, 256, 256);
      const d = tctx.getImageData(0, 0, 256, 256).data;
      const arr = new Uint8Array(65536);
      // 2-layer encoding: alpha<128 -> 0 (Protect); green (r<128 & g>=128) -> 2 (Hair/Fur); white -> 1 (Outfit)
      for (let i = 0; i < 65536; i++) {
        const a = d[i * 4 + 3];
        if (a < 128) arr[i] = 0;
        else if (d[i * 4] < 128 && d[i * 4 + 1] >= 128) arr[i] = 2;
        else arr[i] = 1;
      }
      _maskData.set(cid, arr);
      notifyPending(cid);
    };
    mk.onerror = () => { _maskImg.delete(cid); };
    mk.src = `./assets/player/${cid}_omask.png`;
  }
  return false;
}

function hydrateKeyInDom(key, cid, exprId, outfitColorId, hairColorId, bgId, bgPatternId, frameId, hasOfx) {
  let url = _rendered.get(key);
  if (!url) {
    url = buildCompositeDataUrl(cid, exprId, outfitColorId, hairColorId, bgId, bgPatternId, frameId);
    if (!url) return;
    if (_rendered.size > 360) {
      const firstKey = _rendered.keys().next().value;
      _rendered.delete(firstKey);
    }
    _rendered.set(key, url);
  }
  document.querySelectorAll(`img[data-av-key="${key}"]`).forEach(img => {
    if (img.src !== url) img.src = url;
    img.removeAttribute('data-av-key');
  });
  if (hasOfx) {
    const ofxKey = `${cid}|${exprId}`;
    const maskUrl = buildOutfitCutoutDataUrl(cid, exprId);
    if (maskUrl) {
      document.querySelectorAll(`span[data-av-ofx-key="${ofxKey}"]`).forEach(el => {
        el.style.webkitMaskImage = `url(${maskUrl})`;
        el.style.maskImage = `url(${maskUrl})`;
        el.style.opacity = '';
        el.removeAttribute('data-av-ofx-key');
      });
    }
  }
}

export function preloadPlayerAvatar(av) {
  const ch = getCharacterById(av?.charId);
  const needOutfit = !!(ch.outfitSwap && av?.outfitColor && av.outfitColor !== 'orig');
  const needHair = !!(ch.hairSwap && av?.hairColor && av.hairColor !== 'orig');
  ensureCharacterLoaded(ch.id, needOutfit || needHair);
}

/**
 * Renders a crisp 90s 16-bit Boss-Quality player portrait as HTML.
 * Supports zero-bleed 2-layer Outfit + Hair/Fur swaps, Founder Pack live Animated Outfits
 * (clipped strictly to the hand-cleaned outfit silhouette), and Animated Premium Frames.
 */
export function renderPlayerAvatar(av, size = 48, opts = {}) {
  const ch = getCharacterById(av?.charId);
  const rawExpr = opts.overrideExpr || av?.expr || 'smirk';
  const exprMap = { smirk: 'smirk', chill: 'smirk', grin: 'grin', happy: 'grin', proud: 'grin', fierce: 'fierce', sweat: 'sweat', shock: 'sweat' };
  const exprId = exprMap[rawExpr] || 'smirk';
  const outfitColorId = (ch.outfitSwap && OUTFIT_PALETTES.some(o => o.id === av?.outfitColor)) ? av.outfitColor : 'orig';
  const opObj = OUTFIT_PALETTES.find(o => o.id === outfitColorId) || OUTFIT_PALETTES[0];
  const hairColorId = (ch.hairSwap && HAIR_PALETTES.some(h => h.id === av?.hairColor)) ? av.hairColor : 'orig';
  const bgObj = BG_COLORS.find(b => b.id === av?.bg) || BG_COLORS[0];
  const patId = BG_DESIGNS.some(p => p.id === av?.bgPattern) ? av.bgPattern : (bgObj.pat || 'checker');
  const frObj = FRAMES.find(f => f.id === av?.frame) || FRAMES[0];

  const key = `${ch.id}|${exprId}|${outfitColorId}|${hairColorId}|${bgObj.id}|${patId}|${frObj.id}`;
  const needMask = outfitColorId !== 'orig' || hairColorId !== 'orig' || !!opObj.ofx;

  let url = _rendered.get(key);
  if (!url && _sheetData.has(ch.id) && (!needMask || _maskData.has(ch.id))) {
    url = buildCompositeDataUrl(ch.id, exprId, outfitColorId, hairColorId, bgObj.id, patId, frObj.id);
    if (url) _rendered.set(key, url);
  }

  const alt = `${ch.name} portrait`;
  const styleBase = `width:${size}px;height:${size}px;image-rendering:pixelated;border-radius:6px;display:block;object-fit:cover;`;

  let imgHtml;
  if (url) {
    imgHtml = `<img class="px-avatar-img" src="${url}" alt="${alt}" width="${size}" height="${size}" style="${styleBase}" draggable="false" />`;
  } else {
    ensureCharacterLoaded(ch.id, needMask, () => {
      hydrateKeyInDom(key, ch.id, exprId, outfitColorId, hairColorId, bgObj.id, patId, frObj.id, !!opObj.ofx);
    });
    const emptySvg = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="${bgObj.c1}"/><rect x="0.5" y="0.5" width="15" height="15" fill="none" stroke="${frObj.mid}" stroke-width="1"/></svg>`)}`;
    imgHtml = `<img class="px-avatar-img" data-av-key="${key}" src="${emptySvg}" alt="${alt}" width="${size}" height="${size}" style="${styleBase}" draggable="false" />`;
  }

  let outfitFxHtml = '';
  if (opObj.ofx) {
    const ofxKey = `${ch.id}|${exprId}`;
    const maskUrl = buildOutfitCutoutDataUrl(ch.id, exprId);
    if (maskUrl) {
      outfitFxHtml = `<span class="av-outfit-fx ofx-${opObj.ofx}" style="-webkit-mask-image:url(${maskUrl});mask-image:url(${maskUrl});" aria-hidden="true"></span>`;
    } else {
      ensureCharacterLoaded(ch.id, true, () => {
        hydrateKeyInDom(key, ch.id, exprId, outfitColorId, hairColorId, bgObj.id, patId, frObj.id, true);
      });
      outfitFxHtml = `<span class="av-outfit-fx ofx-${opObj.ofx}" data-av-ofx-key="${ofxKey}" style="opacity:0;" aria-hidden="true"></span>`;
    }
  }

  if (frObj.fx || outfitFxHtml) {
    let fxOverlay = '';
    if (frObj.fx === 'sparkle') {
      fxOverlay = '<span class="av-spark s1" aria-hidden="true"></span><span class="av-spark s2" aria-hidden="true"></span><span class="av-spark s3" aria-hidden="true"></span>';
    } else if (frObj.fx === 'lightning') {
      fxOverlay = '<span class="av-bolt b1" aria-hidden="true"></span><span class="av-bolt b2" aria-hidden="true"></span>';
    } else if (frObj.fx === 'ember') {
      fxOverlay = '<span class="av-ember e1" aria-hidden="true"></span><span class="av-ember e2" aria-hidden="true"></span><span class="av-ember e3" aria-hidden="true"></span>';
    } else if (frObj.fx === 'flurry') {
      fxOverlay =
        '<span class="av-snow-layer" aria-hidden="true">' +
          '<i class="av-snow-dot n1"></i><i class="av-snow-dot n2"></i><i class="av-snow-dot n3"></i>' +
          '<i class="av-snow-dot n4"></i><i class="av-snow-dot n5"></i><i class="av-snow-dot n6"></i><i class="av-snow-dot n7"></i>' +
        '</span>' +
        '<span class="av-flake f1" aria-hidden="true"></span><span class="av-flake f2" aria-hidden="true"></span>';
    }
    const wrapCls = frObj.fx ? `px-avatar-wrap av-fx-${frObj.fx}` : 'px-avatar-wrap';
    return `<span class="${wrapCls}" style="width:${size}px;height:${size}px;">${imgHtml}${outfitFxHtml}${fxOverlay}</span>`;
  }
  return imgHtml;
}
