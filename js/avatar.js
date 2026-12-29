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
  { id: 'm01', mode: 'man', name: 'Card Ace',          subtitle: 'Parlour Prodigy',      outfitSwap: true, unlock: null },
  { id: 'm03', mode: 'man', name: 'Noir Detective',    subtitle: 'Midnight Sleuth',      outfitSwap: true, unlock: null },
  { id: 'm04', mode: 'man', name: 'Street Hustler',    subtitle: 'Varsity Ace',          outfitSwap: true, unlock: null },
  { id: 'm06', mode: 'man', name: 'Iron Brawler',      subtitle: 'Heavy Hitter',         outfitSwap: true, unlock: null },
  { id: 'm11', mode: 'man', name: 'Sunlit Rogue',      subtitle: 'Golden Charmer',       outfitSwap: true, unlock: null },
  { id: 'm12', mode: 'man', name: 'Jazz Maestro',      subtitle: 'Velvet Cool',          outfitSwap: true, unlock: null },
  { id: 'm07', mode: 'man', name: 'Dapper Scholar',    subtitle: 'Tactician',            outfitSwap: true, unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'm02', mode: 'man', name: 'Silver Baron',      subtitle: 'High Parlour Vet',     outfitSwap: true, unlock: { type: 'level', value: 3, label: 'Reach Level 3' } },
  { id: 'm05', mode: 'man', name: 'Velvet Maestro',    subtitle: 'Grand Virtuoso',       outfitSwap: true, unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'm08', mode: 'man', name: 'Gilded Gent',       subtitle: 'Golden Lounge',        outfitSwap: true, unlock: { type: 'level', value: 5, label: 'Reach Level 5' } },
  { id: 'm14', mode: 'man', name: 'Crown Prince',      subtitle: 'Royal Heir',           outfitSwap: true, unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'm09', mode: 'man', name: 'Dapper Aristocrat', subtitle: 'Monocle & Mustache',   outfitSwap: true, unlock: { type: 'level', value: 8, label: 'Reach Level 8' } },
  { id: 'm10', mode: 'man', name: 'Grand Sovereign',   subtitle: 'Throne Monarch',       outfitSwap: true, unlock: { type: 'tierOrLevel', tier: 5, level: 10, label: 'Clear Tier 5 or Lv 10' } },

  // ---- 10 WOMEN ----
  { id: 'f01', mode: 'woman', name: 'Velvet Duchess',  subtitle: 'Crimson Salon',        outfitSwap: true, unlock: null },
  { id: 'f02', mode: 'woman', name: 'Ruby Starlet',    subtitle: 'Lounge Icon',          outfitSwap: true, unlock: null },
  { id: 'f06', mode: 'woman', name: 'Lucky Prodigy',   subtitle: 'Rising Star',          outfitSwap: true, unlock: null },
  { id: 'f08', mode: 'woman', name: 'Golden Diva',     subtitle: 'Dazzling Ace',         outfitSwap: true, unlock: null },
  { id: 'f09', mode: 'woman', name: 'Dealer Ace',      subtitle: 'Table Veteran',        outfitSwap: true, unlock: null },
  { id: 'f03', mode: 'woman', name: 'Phantom Rogue',   subtitle: 'Silver Fox',           outfitSwap: true, unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'f04', mode: 'woman', name: 'Salon Heiress',   subtitle: 'Cat-Eye Strategist',   outfitSwap: true, unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'f05', mode: 'woman', name: 'Card Sharkess',   subtitle: 'Cool Shades',          outfitSwap: true, unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'f07', mode: 'woman', name: 'Noir Femme',      subtitle: 'Velvet Beret',         outfitSwap: true, unlock: { type: 'level', value: 8, label: 'Reach Level 8' } },
  { id: 'f10', mode: 'woman', name: 'Grand Empress',   subtitle: 'Crowned Sovereign',    outfitSwap: true, unlock: { type: 'tierOrLevel', tier: 5, level: 10, label: 'Clear Tier 5 or Lv 10' } },

  // ---- 5 ANIMALS ----
  { id: 'a01', mode: 'animal', name: 'Dapper Fox',     subtitle: 'Sly Parlour Ace',      outfitSwap: true, unlock: null },
  { id: 'a03', mode: 'animal', name: 'Alley Cat',      subtitle: 'Crimson Beret',        outfitSwap: true, unlock: null },
  { id: 'a02', mode: 'animal', name: 'Baron Wolf',     subtitle: 'Silver Fang',          outfitSwap: true, unlock: { type: 'level', value: 3, label: 'Reach Level 3' } },
  { id: 'a04', mode: 'animal', name: 'Velvet Bear',    subtitle: 'Monocle Gentleman',    outfitSwap: true, unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'a05', mode: 'animal', name: 'Apex Shark',     subtitle: 'Pinstripe Legend',     outfitSwap: true, unlock: { type: 'tierOrLevel', tier: 3, level: 9, label: 'Clear Tier 3 or Lv 9' } }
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
  { id: 'ivory',    name: 'Ivory Velvet',    hex: '#e7e0d0', ramp: { h: 38,  s: 0.22, lLo: 0.54, lHi: 0.84 }, unlock: { type: 'level', value: 7, label: 'Reach Level 7' } }
];

export const BACKGROUNDS = [
  { id: 'emerald',  name: 'Emerald Parlour',  c1: '#0f2d23', c2: '#1b4f3d', accent: '#34d399', pat: 'checker',  unlock: null },
  { id: 'crimson',  name: 'Velvet Crimson',   c1: '#3a0e19', c2: '#6b1829', accent: '#f43f5e', pat: 'diagonal', unlock: null },
  { id: 'sapphire', name: 'Midnight Sapphire',c1: '#0f1c3d', c2: '#1e3a73', accent: '#60a5fa', pat: 'stars',    unlock: null },
  { id: 'amber',    name: 'Gilded Hall',      c1: '#3b240b', c2: '#6e4314', accent: '#fbbf24', pat: 'sunburst', unlock: { type: 'level', value: 2, label: 'Reach Level 2' } },
  { id: 'amethyst', name: 'Royal Amethyst',   c1: '#281140', c2: '#4e217a', accent: '#c084fc', pat: 'diamond',  unlock: { type: 'level', value: 4, label: 'Reach Level 4' } },
  { id: 'sunset',   name: 'Retro Horizon',    c1: '#42163b', c2: '#8a2d3c', accent: '#fb923c', pat: 'stripes',  unlock: { type: 'level', value: 6, label: 'Reach Level 6' } },
  { id: 'obsidian', name: 'Obsidian Lounge',  c1: '#11131a', c2: '#232838', accent: '#94a3b8', pat: 'checker',  unlock: { type: 'level', value: 8, label: 'Reach Level 8' } },
  { id: 'diamond',  name: 'Diamond Vault',    c1: '#0b2d3d', c2: '#155e75', accent: '#67e8f9', pat: 'diamond',  unlock: { type: 'tierOrLevel', tier: 7, level: 10, label: 'Clear Tier 7 or Lv 10' } }
];

export const FRAMES = [
  // Starter frames
  { id: 'brass',    name: 'Classic Brass',    outer: '#4a3210', mid: '#b88934', inner: '#f3d078', corner: '#fff3c4', unlock: null },
  { id: 'silver',   name: 'Brushed Silver',   outer: '#334155', mid: '#94a3b8', inner: '#e2e8f0', corner: '#ffffff', unlock: null },
  // Leveling frames
  { id: 'gold',     name: 'Royal Gold',       outer: '#78350f', mid: '#eab308', inner: '#fef08a', corner: '#fffbeb', unlock: { type: 'level', value: 3,  label: 'Reach Level 3' } },
  { id: 'crimson',  name: 'Crimson Velvet',   outer: '#4c0519', mid: '#be123c', inner: '#fb7185', corner: '#fde047', unlock: { type: 'level', value: 5,  label: 'Reach Level 5' } },
  { id: 'emerald',  name: 'Parlour Emerald',  outer: '#064e3b', mid: '#10b981', inner: '#6ee7b7', corner: '#fef08a', unlock: { type: 'level', value: 7,  label: 'Reach Level 7' } },
  { id: 'amethyst', name: 'Grand Amethyst',   outer: '#3b0764', mid: '#9333ea', inner: '#d8b4fe', corner: '#fde047', unlock: { type: 'level', value: 10, label: 'Reach Level 10' } },
  // Throne Run Boss frames
  { id: 'boss_t2',  name: 'Parlour Bronze',   outer: '#431407', mid: '#c2652a', inner: '#fdba74', corner: '#fef3c7', gem: '#fb923c', unlock: { type: 'tier', value: 2,  label: 'Beat Tier 2 Bosses' } },
  { id: 'boss_t5',  name: 'Midnight Cobalt',  outer: '#172554', mid: '#2563eb', inner: '#93c5fd', corner: '#eff6ff', gem: '#38bdf8', unlock: { type: 'tier', value: 5,  label: 'Beat Tier 5 Bosses' } },
  { id: 'boss_t8',  name: 'Neon Cyan',        outer: '#083344', mid: '#06b6d4', inner: '#67e8f9', corner: '#ecfeff', gem: '#22d3ee', unlock: { type: 'tier', value: 8,  label: 'Beat Tier 8 Bosses' } },
  { id: 'boss_t10', name: 'Grand Baron',      outer: '#09090b', mid: '#3f3f46', inner: '#facc15', corner: '#fef9c3', gem: '#ef4444', unlock: { type: 'tier', value: 10, label: 'Conquer Tier 10 Throne Run' } },
  // Mastery & Secret Tier 11 frames
  { id: 'perfect',  name: 'Prismatic Pearl',  outer: '#1e1b4b', mid: '#a5b4fc', inner: '#f5d0fe', corner: '#67e8f9', gem: '#fde047', unlock: { type: 'perfectGames', value: 1, label: 'Win a Perfect Game Sweep' } },
  { id: 'apex',     name: 'Apex Diamond',     outer: '#0c4a6e', mid: '#38bdf8', inner: '#e0f2fe', corner: '#ffffff', gem: '#f43f5e', unlock: { type: 'tier', value: 11, label: 'Conquer Tier 11 Apex Sharks' } }
];

export const DEFAULT_AVATAR = {
  charId: 'm01',
  mode: 'man',
  expr: 'smirk',
  outfitColor: 'orig',
  bg: 'emerald',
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
  if (u.type === 'level') return lv >= u.value;
  if (u.type === 'tier') return cleared.includes(u.value) || (u.value === 11 && !!settings?.ladder?.apexCrown);
  if (u.type === 'perfectGames') return (settings?.ledger?.perfectGames || 0) >= u.value;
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

  let bg = BACKGROUNDS.some(b => b.id === src.bg) ? src.bg : DEFAULT_AVATAR.bg;
  if (!isAvatarItemUnlocked(BACKGROUNDS.find(b => b.id === bg), settings, lvInfo)) bg = BACKGROUNDS[0].id;

  const legacyFrameMap = { neon: 'boss_t8', obsidian: 'boss_t10', diamond: 'apex' };
  const rawFrame = legacyFrameMap[src.frame] || src.frame;
  let frame = FRAMES.some(f => f.id === rawFrame) ? rawFrame : DEFAULT_AVATAR.frame;
  if (!isAvatarItemUnlocked(FRAMES.find(f => f.id === frame), settings, lvInfo)) frame = FRAMES[0].id;

  return {
    charId: ch.id,
    mode: ch.mode,
    expr,
    outfitColor,
    bg,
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
  const unlockedBgs = BACKGROUNDS.filter(b => isAvatarItemUnlocked(b, settings, lvInfo));
  const unlockedFrames = FRAMES.filter(f => isAvatarItemUnlocked(f, settings, lvInfo));
  return {
    charId: ch.id,
    mode: ch.mode,
    expr: pick(EXPRESSIONS).id,
    outfitColor: ch.outfitSwap && unlockedOutfits.length ? pick(unlockedOutfits).id : 'orig',
    bg: unlockedBgs.length ? pick(unlockedBgs).id : BACKGROUNDS[0].id,
    frame: unlockedFrames.length ? pick(unlockedFrames).id : FRAMES[0].id
  };
}

export function getAvatarSummaryLabel(av) {
  const ch = getCharacterById(av?.charId);
  const op = OUTFIT_PALETTES.find(o => o.id === av?.outfitColor);
  const outTxt = (op && op.id !== 'orig') ? ` • ${op.name}` : '';
  return `${ch.name}${outTxt}`;
}

/* ==================== PIXEL ART COMPOSITOR & ASYNC ASSET CACHE ==================== */
const _sheetImg = new Map();     // cid -> HTMLImageElement | 'loading'
const _maskImg  = new Map();     // cid -> HTMLImageElement | 'loading'
const _sheetData = new Map();    // cid -> ImageData (256x256)
const _maskData  = new Map();    // cid -> Uint8Array (65536, 1=outfit else 0)
const _rendered  = new Map();    // key -> dataURL (PNG)
const _pending   = new Map();    // cid -> Set<callback>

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

function drawDitherBackground(ctx, bgObj) {
  const b = bgObj || BACKGROUNDS[0];
  ctx.fillStyle = b.c1;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle 90s 16-bit dithered pixel backdrop (4px SNES texels)
  ctx.fillStyle = b.c2;
  if (b.pat === 'checker') {
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        if (((x >> 3) + (y >> 3)) & 1) ctx.fillRect(x, y, 8, 8);
      }
    }
  } else if (b.pat === 'diagonal') {
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        if ((((x + y) >> 2) % 4) < 2) ctx.fillRect(x, y, 4, 4);
      }
    }
  } else if (b.pat === 'diamond') {
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        const dx = Math.abs(((x % 16) - 8)), dy = Math.abs(((y % 16) - 8));
        if (dx + dy <= 6) ctx.fillRect(x, y, 4, 4);
      }
    }
  } else if (b.pat === 'stripes') {
    for (let y = 0; y < 128; y += 8) {
      ctx.fillRect(0, y, 128, 4);
    }
  } else if (b.pat === 'sunburst') {
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        const ang = Math.atan2(y - 68, x - 64);
        if ((Math.floor((ang + Math.PI) / (Math.PI / 8)) & 1) === 0) ctx.fillRect(x, y, 4, 4);
      }
    }
  } else if (b.pat === 'stars') {
    for (let y = 0; y < 128; y += 4) {
      if (y > 44) ctx.fillRect(0, y, 128, 2);
    }
    ctx.fillStyle = b.accent;
    const pts = [[16,16],[34,12],[96,18],[110,30],[22,42],[104,52],[14,72],[112,78]];
    pts.forEach(([sx, sy]) => {
      ctx.fillRect(sx, sy, 2, 2);
      ctx.fillRect(sx - 2, sy, 6, 2);
      ctx.fillRect(sx, sy - 2, 2, 6);
    });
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
  // Sleek 4px total (2 SNES pixels wide) beveled pixel frame
  // 1px dark outer hairline
  ctx.fillStyle = '#0c0a12';
  ctx.fillRect(0, 0, 128, 1); ctx.fillRect(0, 127, 128, 1);
  ctx.fillRect(0, 0, 1, 128); ctx.fillRect(127, 0, 1, 128);
  // 2px metallic/jewel body (top/left lit bevel, bottom/right mid-tone)
  ctx.fillStyle = fr.mid;
  ctx.fillRect(1, 1, 126, 2); ctx.fillRect(1, 125, 126, 2);
  ctx.fillRect(1, 1, 2, 126); ctx.fillRect(125, 1, 2, 126);
  // 1px bright inner bevel highlight (top/left) & deep shadow (bottom/right)
  ctx.fillStyle = fr.inner;
  ctx.fillRect(2, 2, 124, 1); ctx.fillRect(2, 2, 1, 124);
  ctx.fillStyle = fr.outer;
  ctx.fillRect(3, 124, 122, 1); ctx.fillRect(124, 3, 1, 122);
  ctx.fillRect(3, 3, 122, 1); ctx.fillRect(3, 3, 1, 122);
  // Crisp corner rivets (plus jewel pip on boss/mastery frames)
  ctx.fillStyle = fr.corner;
  [[1,1],[124,1],[1,124],[124,124]].forEach(([cx, cy]) => {
    ctx.fillRect(cx, cy, 3, 3);
  });
  if (fr.gem) {
    ctx.fillStyle = fr.gem;
    [[2,2],[124,2],[2,124],[124,124]].forEach(([gx, gy]) => {
      ctx.fillRect(gx, gy, 2, 2);
    });
  }
}

function buildCompositeDataUrl(cid, exprId, outfitColorId, bgId, frameId) {
  const spData = _sheetData.get(cid);
  if (!spData) return null;
  const ex = EXPRESSIONS.find(e => e.id === exprId) || EXPRESSIONS[0];
  const op = OUTFIT_PALETTES.find(o => o.id === outfitColorId) || OUTFIT_PALETTES[0];
  const bg = BACKGROUNDS.find(b => b.id === bgId) || BACKGROUNDS[0];
  const fr = FRAMES.find(f => f.id === frameId) || FRAMES[0];
  const ch = getCharacterById(cid);
  const useMask = !!(ch.outfitSwap && op.ramp);
  const mkArr = useMask ? _maskData.get(cid) : null;
  if (useMask && !mkArr) return null;

  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  // 1. Dithered 90s pixel background
  drawDitherBackground(ctx, bg);

  // 2. Character quadrant (with optional zero-bleed Outfit-Only recolor)
  const ox = ex.gx * 128, oy = ex.gy * 128;
  const imgOut = ctx.getImageData(0, 0, 128, 128);
  const dst = imgOut.data, src = spData.data;

  let p10 = 0.20, p90 = 0.55;
  if (useMask && mkArr) {
    const ls = [];
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const si = (oy + y) * 256 + (ox + x);
        if (src[si * 4 + 3] >= 128 && mkArr[si]) {
          ls.push(rgbToHsl(src[si * 4], src[si * 4 + 1], src[si * 4 + 2])[2]);
        }
      }
    }
    if (ls.length >= 5) {
      ls.sort((a, b) => a - b);
      p10 = ls[Math.floor(ls.length * 0.08)];
      p90 = Math.max(p10 + 0.08, ls[Math.floor(ls.length * 0.92)]);
    }
  }

  const ramp = op.ramp;
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const si = (oy + y) * 256 + (ox + x);
      if (src[si * 4 + 3] < 128) continue;
      let r = src[si * 4], g = src[si * 4 + 1], b = src[si * 4 + 2];
      if (useMask && mkArr && mkArr[si]) {
        const l = rgbToHsl(r, g, b)[2];
        const norm = Math.max(-0.18, Math.min(1.18, (l - p10) / (p90 - p10)));
        const nl = Math.max(0.10, Math.min(0.88, ramp.lLo + norm * (ramp.lHi - ramp.lLo)));
        const hShift = (norm - 0.5) * 10.0;
        const sAdj = Math.max(0.06, Math.min(0.88, ramp.s * (1.06 - norm * 0.14)));
        [r, g, b] = hslToRgb(ramp.h + hShift, sAdj, nl);
      }
      const di = (y * 128 + x) * 4;
      dst[di] = r; dst[di + 1] = g; dst[di + 2] = b; dst[di + 3] = 255;
    }
  }
  ctx.putImageData(imgOut, 0, 0);

  // 3. Crisp luxury pixel frame
  drawPixelFrame(ctx, fr);

  return cv.toDataURL('image/png');
}

function notifyPending(cid) {
  const cbs = _pending.get(cid);
  if (!cbs) return;
  _pending.delete(cid);
  cbs.forEach(fn => { try { fn(); } catch {} });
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
    _pending.get(cid).add(cb);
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
      if (!needMask || _maskData.has(cid)) notifyPending(cid);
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
      for (let i = 0; i < 65536; i++) arr[i] = d[i * 4 + 3] >= 128 ? 1 : 0;
      _maskData.set(cid, arr);
      if (_sheetData.has(cid)) notifyPending(cid);
    };
    mk.onerror = () => { _maskImg.delete(cid); };
    mk.src = `./assets/player/${cid}_omask.png`;
  }
  return false;
}

function hydrateKeyInDom(key, cid, exprId, outfitColorId, bgId, frameId) {
  let url = _rendered.get(key);
  if (!url) {
    url = buildCompositeDataUrl(cid, exprId, outfitColorId, bgId, frameId);
    if (!url) return;
    if (_rendered.size > 260) {
      const firstKey = _rendered.keys().next().value;
      _rendered.delete(firstKey);
    }
    _rendered.set(key, url);
  }
  document.querySelectorAll(`img[data-av-key="${key}"]`).forEach(img => {
    if (img.src !== url) img.src = url;
    img.removeAttribute('data-av-key');
  });
}

export function preloadPlayerAvatar(av) {
  const ch = getCharacterById(av?.charId);
  const needMask = !!(ch.outfitSwap && av?.outfitColor && av.outfitColor !== 'orig');
  ensureCharacterLoaded(ch.id, needMask);
}

/**
 * Renders a crisp 90s 16-bit Boss-Quality player portrait as an HTML <img> string.
 * Synchronously serves cached composites (0ms), or returns a themed placeholder frame
 * and automatically hydrates every matching DOM <img> as soon as the WebP/PNG resolves.
 */
export function renderPlayerAvatar(av, size = 48, opts = {}) {
  const ch = getCharacterById(av?.charId);
  const rawExpr = opts.overrideExpr || av?.expr || 'smirk';
  // Map any legacy expression ids ('proud','shock','happy','chill') cleanly into our 4 hand-crafted expressions
  const exprMap = { smirk: 'smirk', chill: 'smirk', grin: 'grin', happy: 'grin', proud: 'grin', fierce: 'fierce', sweat: 'sweat', shock: 'sweat' };
  const exprId = exprMap[rawExpr] || 'smirk';
  const outfitColorId = (ch.outfitSwap && OUTFIT_PALETTES.some(o => o.id === av?.outfitColor)) ? av.outfitColor : 'orig';
  const bgObj = BACKGROUNDS.find(b => b.id === av?.bg) || BACKGROUNDS[0];
  const frObj = FRAMES.find(f => f.id === av?.frame) || FRAMES[0];

  const key = `${ch.id}|${exprId}|${outfitColorId}|${bgObj.id}|${frObj.id}`;
  const needMask = outfitColorId !== 'orig';

  let url = _rendered.get(key);
  if (!url && _sheetData.has(ch.id) && (!needMask || _maskData.has(ch.id))) {
    url = buildCompositeDataUrl(ch.id, exprId, outfitColorId, bgObj.id, frObj.id);
    if (url) _rendered.set(key, url);
  }

  const alt = `${ch.name} portrait`;
  const styleBase = `width:${size}px;height:${size}px;image-rendering:pixelated;border-radius:6px;display:block;object-fit:cover;`;

  if (url) {
    return `<img class="px-avatar-img" src="${url}" alt="${alt}" width="${size}" height="${size}" style="${styleBase}" draggable="false" />`;
  }

  // Schedule async load & live DOM hydration
  ensureCharacterLoaded(ch.id, needMask, () => {
    hydrateKeyInDom(key, ch.id, exprId, outfitColorId, bgObj.id, frObj.id);
  });

  // Clean instant themed placeholder box until WebP finishes (~5ms locally)
  const emptySvg = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="${bgObj.c1}"/><rect x="0.5" y="0.5" width="15" height="15" fill="none" stroke="${frObj.mid}" stroke-width="1"/></svg>`)}`;
  return `<img class="px-avatar-img" data-av-key="${key}" src="${emptySvg}" alt="${alt}" width="${size}" height="${size}" style="${styleBase}" draggable="false" />`;
}
