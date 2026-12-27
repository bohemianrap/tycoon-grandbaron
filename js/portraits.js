/* ==================== HIGH-CRAFT 64x64 VECTOR CHARACTER PORTRAITS ==================== */
/* Stylized art-deco / parlour bust portraits for all 33 unique Ladder opponents.
   Zero external dependencies — 100% crisp inline SVG that scales cleanly from 24px to 96px. */

let _svgSeq = 0;

function hexShade(hex, amt) {
  if (!hex || hex[0] !== '#' || (hex.length !== 7 && hex.length !== 4)) return hex || '#222222';
  let r, g, b;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v + amt)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function bgLayer(id, bg, bg2, accent, motif = 'deco') {
  const cTop = bg2 || hexShade(bg, 26);
  const cBot = hexShade(bg, -18);
  let deco = '';
  if (motif === 'rays') {
    deco = `<g opacity="0.18" fill="${accent}">
      <polygon points="32,32 10,0 22,0"/><polygon points="32,32 42,0 54,0"/>
      <polygon points="32,32 64,14 64,26"/><polygon points="32,32 0,14 0,26"/>
    </g>`;
  } else if (motif === 'diamond') {
    deco = `<g opacity="0.16" stroke="${accent}" stroke-width="1.2" fill="none">
      <polygon points="32,4 60,32 32,60 4,32"/><polygon points="32,12 52,32 32,52 12,32"/>
    </g>`;
  } else if (motif === 'shark') {
    deco = `<g opacity="0.22" fill="${accent}">
      <polygon points="0,0 18,0 0,22"/><polygon points="64,0 46,0 64,22"/>
      <path d="M0,48 Q16,42 32,48 T64,48 L64,64 L0,64 Z" opacity="0.35"/>
    </g>`;
  } else if (motif === 'cat') {
    deco = `<g opacity="0.16" stroke="${accent}" stroke-width="1.2" fill="none">
      <circle cx="32" cy="30" r="24" stroke-dasharray="4 3"/>
    </g>`;
  } else {
    deco = `<g opacity="0.14" stroke="${accent}" stroke-width="1" fill="none">
      <rect x="4" y="4" width="56" height="56" rx="7"/>
      <path d="M4,14 L14,4 M50,4 L60,14"/>
    </g>`;
  }
  return {
    defs: `<linearGradient id="bg_${id}" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="${cTop}"/>
      <stop offset="100%" stop-color="${cBot}"/>
    </linearGradient>
    <radialGradient id="halo_${id}" cx="50%" cy="38%" r="54%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>`,
    svg: `<rect width="64" height="64" fill="url(#bg_${id})"/>
      <rect width="64" height="64" fill="url(#halo_${id})"/>
      ${deco}`
  };
}

function drawSuitTorso(p, collar = 'tie') {
  const sDark = hexShade(p.suit, -24);
  const sHi = hexShade(p.suit, 22);
  const shirt = p.shirt || '#f8fafc';
  let out = `<path d="M6,64 C8,50 16,45 24,44 L40,44 C48,45 56,50 58,64 Z" fill="${p.suit}" stroke="#0b0d12" stroke-width="1.5"/>
    <path d="M10,64 C11,53 17,48 24,46 L26,64 Z" fill="${sHi}" opacity="0.32"/>
    <path d="M54,64 C53,53 47,48 40,46 L38,64 Z" fill="${sDark}" opacity="0.45"/>`;

  if (collar === 'tie' || collar === 'tux') {
    out += `<polygon points="24,44 32,60 40,44" fill="${shirt}" stroke="#0b0d12" stroke-width="1"/>
      <polygon points="23,44 29,57 21,54" fill="${sHi}" stroke="#0b0d12" stroke-width="1"/>
      <polygon points="41,44 35,57 43,54" fill="${sHi}" stroke="#0b0d12" stroke-width="1"/>`;
    if (collar === 'tux') {
      out += `<polygon points="27,48 32,51 27,54" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.9"/>
        <polygon points="37,48 32,51 37,54" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.9"/>
        <circle cx="32" cy="51" r="1.7" fill="${hexShade(p.acc, 35)}"/>`;
    } else {
      out += `<polygon points="30,47 34,47 35,62 32,64 29,62" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.9"/>
        <polygon points="29.5,46 34.5,46 33.5,50 30.5,50" fill="${hexShade(p.acc, 24)}" stroke="#0b0d12" stroke-width="0.8"/>`;
    }
  } else if (collar === 'gown') {
    out += `<path d="M21,45 Q32,56 43,45 L45,51 Q32,62 19,51 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="0.9"/>
      <path d="M18,52 Q32,61 46,52" fill="none" stroke="${p.acc}" stroke-width="1.8"/>`;
  } else if (collar === 'scarf' || collar === 'ascot') {
    out += `<path d="M21,44 Q32,51 43,44 L45,51 Q32,57 19,51 Z" fill="${p.acc}" stroke="#0b0d12" stroke-width="1.1"/>
      <path d="M29,52 L35,52 L34,63 L30,63 Z" fill="${hexShade(p.acc, -18)}" stroke="#0b0d12" stroke-width="0.9"/>`;
  } else if (collar === 'hoodie') {
    out += `<path d="M22,44 Q32,53 42,44" fill="none" stroke="${sHi}" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="27" y1="50" x2="26" y2="61" stroke="${p.acc}" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="37" y1="50" x2="38" y2="61" stroke="${p.acc}" stroke-width="1.5" stroke-linecap="round"/>`;
  } else if (collar === 'royal') {
    out += `<path d="M14,47 L22,44 L32,58 L42,44 L50,47 L46,64 L18,64 Z" fill="${sDark}" stroke="#0b0d12" stroke-width="1.1"/>
      <path d="M22,44 L32,58 L42,44" fill="none" stroke="${p.acc}" stroke-width="2.2"/>
      <circle cx="32" cy="52" r="3.2" fill="${p.acc}" stroke="#0b0d12" stroke-width="1"/>
      <circle cx="32" cy="52" r="1.4" fill="#ffffff" opacity="0.8"/>`;
  } else if (collar === 'suspenders') {
    out += `<rect x="20" y="45" width="24" height="19" fill="${shirt}"/>
      <rect x="22" y="45" width="3.5" height="19" fill="${p.suit}" stroke="#0b0d12" stroke-width="0.8"/>
      <rect x="38.5" y="45" width="3.5" height="19" fill="${p.suit}" stroke="#0b0d12" stroke-width="0.8"/>
      <polygon points="27,47 32,50 27,53" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.8"/>
      <polygon points="37,47 32,50 37,53" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.8"/>`;
  }
  return out;
}

function drawHumanPortrait(p, id) {
  const skinDark = hexShade(p.skin, -28);
  const skinHi = hexShade(p.skin, 18);
  const hairDark = hexShade(p.hair, -26);
  const hairHi = hexShade(p.hair, 30);
  const bg = bgLayer(id, p.bg, p.bg2, p.acc, p.motif || 'deco');

  let backHair = '';
  const hs = p.hairStyle || 'part';
  if (hs === 'waves' || hs === 'long' || hs === 'royal' || hs === 'bob') {
    const bot = hs === 'bob' ? 44 : 55;
    backHair = `<path d="M14,26 C12,38 12,48 16,${bot} L48,${bot} C52,48 52,38 50,26 C49,14 42,10 32,10 C22,10 15,14 14,26 Z" fill="${hairDark}" stroke="#0b0d12" stroke-width="1.4"/>`;
  } else if (hs === 'pigtails') {
    backHair = `<ellipse cx="14" cy="34" rx="6" ry="11" fill="${hairDark}" stroke="#0b0d12" stroke-width="1.3"/>
      <ellipse cx="50" cy="34" rx="6" ry="11" fill="${hairDark}" stroke="#0b0d12" stroke-width="1.3"/>
      <circle cx="16" cy="24" r="2.5" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.9"/>
      <circle cx="48" cy="24" r="2.5" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.9"/>`;
  } else if (hs === 'updo') {
    backHair = `<circle cx="32" cy="11" r="8" fill="${hairDark}" stroke="#0b0d12" stroke-width="1.4"/>
      <ellipse cx="32" cy="10" rx="5" ry="2.5" fill="${hairHi}" opacity="0.45"/>`;
  }

  // Torso & Neck
  let svg = bg.svg + backHair + drawSuitTorso(p, p.collar || 'tie');
  svg += `<rect x="27" y="38" width="10" height="9" rx="3" fill="${skinDark}" stroke="#0b0d12" stroke-width="1"/>
    <ellipse cx="17" cy="31" rx="3.2" ry="4.5" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.1"/>
    <ellipse cx="47" cy="31" rx="3.2" ry="4.5" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.1"/>`;

  // Earrings
  if (p.earrings) {
    svg += `<circle cx="16.5" cy="35.5" r="2" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.8"/>
      <circle cx="47.5" cy="35.5" r="2" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.8"/>`;
  }

  // Head shape (subtle jawline variation)
  const jaw = p.jaw === 'square'
    ? 'M18,22 C18,14 24,11 32,11 C40,11 46,14 46,22 L45,35 C45,40 39,44 32,44 C25,44 19,40 19,35 Z'
    : p.jaw === 'slim'
      ? 'M19,23 C19,15 24,12 32,12 C40,12 45,15 45,23 C45,34 40,43 32,44 C24,43 19,34 19,23 Z'
      : 'M18,23 C18,15 24,11 32,11 C40,11 46,15 46,23 C46,34 41,43 32,44 C23,43 18,34 18,23 Z';
  svg += `<path d="${jaw}" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.5"/>
    <path d="M21,22 C21,16 26,13 32,13 C36,13 40,15 41,19 C36,16 28,16 21,22 Z" fill="${skinHi}" opacity="0.45"/>
    <path d="M44,26 C44,34 39,41 32,43 C38,42 45,36 45,26 Z" fill="${skinDark}" opacity="0.45"/>`;

  // Rosy cheeks / freckles
  if (p.blush) {
    svg += `<ellipse cx="23.5" cy="33.5" rx="3" ry="1.6" fill="#f43f5e" opacity="0.28"/>
      <ellipse cx="40.5" cy="33.5" rx="3" ry="1.6" fill="#f43f5e" opacity="0.28"/>`;
  }
  if (p.freckles) {
    svg += `<g fill="#9a5b32" opacity="0.55">
      <circle cx="22.5" cy="32.5" r="0.7"/><circle cx="24.5" cy="33.2" r="0.7"/><circle cx="23.2" cy="34.2" r="0.6"/>
      <circle cx="41.5" cy="32.5" r="0.7"/><circle cx="39.5" cy="33.2" r="0.7"/><circle cx="40.8" cy="34.2" r="0.6"/>
    </g>`;
  }

  // Facial hair under mouth
  if (p.beard === 'full') {
    svg += `<path d="M18.5,31 C18.5,41 24,47 32,47 C40,47 45.5,41 45.5,31 C43,35 39,37 32,37 C25,37 21,35 18.5,31 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1.2"/>
      <path d="M23,41 Q32,46 41,41" fill="none" stroke="${hairHi}" stroke-width="1" opacity="0.45"/>`;
  } else if (p.beard === 'regal') {
    svg += `<path d="M20,33 C20,42 26,48 32,49 C38,48 44,42 44,33 C41,37 37,39 32,39 C27,39 23,37 20,33 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1.2"/>`;
  } else if (p.beard === 'chops') {
    svg += `<path d="M18,28 L23,33 L21,40 L18,36 Z M46,28 L41,33 L43,40 L46,36 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1"/>`;
  } else if (p.beard === 'stubble') {
    svg += `<path d="M20,34 C21,41 26,44 32,44 C38,44 43,41 44,34 C41,38 37,40 32,40 C27,40 23,38 20,34 Z" fill="${hairDark}" opacity="0.34"/>`;
  } else if (p.beard === 'goatee') {
    svg += `<path d="M28,40 Q32,46 36,40 Q32,42 28,40 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="0.9"/>`;
  }

  // Eyes & Eyebrows
  const expr = p.expr || 'smirk';
  const eyeColor = p.eyeColor || '#0f172a';
  const browCol = p.hair === '#000000' ? '#0f172a' : hairDark;
  const eyeL = expr === 'wink'
    ? `<path d="M22.5,28.5 Q26,26 29,28.5" fill="none" stroke="#0b0d12" stroke-width="1.8" stroke-linecap="round"/>`
    : `<ellipse cx="26" cy="28.5" rx="3.1" ry="${expr === 'stern' || expr === 'sly' ? 2.1 : 2.7}" fill="#ffffff" stroke="#0b0d12" stroke-width="1"/>
       <circle cx="26.4" cy="28.6" r="1.7" fill="${eyeColor}"/>
       <circle cx="25.6" cy="27.7" r="0.7" fill="#ffffff"/>`;
  const eyeR = `<ellipse cx="38" cy="28.5" rx="3.1" ry="${expr === 'stern' || expr === 'sly' ? 2.1 : 2.7}" fill="#ffffff" stroke="#0b0d12" stroke-width="1"/>
    <circle cx="38.4" cy="28.6" r="1.7" fill="${eyeColor}"/>
    <circle cx="37.6" cy="27.7" r="0.7" fill="#ffffff"/>`;
  svg += eyeL + eyeR;

  if (p.lashes) {
    svg += `<path d="M22,27.5 L20.5,26 M42,27.5 L43.5,26" stroke="#0b0d12" stroke-width="1.2" stroke-linecap="round"/>`;
  }

  // Brows
  if (expr === 'stern' || expr === 'fierce') {
    svg += `<path d="M21.5,24 L29.5,25.8 M42.5,24 L34.5,25.8" stroke="${browCol}" stroke-width="2" stroke-linecap="round"/>`;
  } else if (expr === 'sly' || expr === 'smirk') {
    svg += `<path d="M21.5,24.8 Q25.5,23 29.5,24.8 M34.5,25.2 Q38.5,22.2 42.5,24.2" fill="none" stroke="${browCol}" stroke-width="1.7" stroke-linecap="round"/>`;
  } else {
    svg += `<path d="M22,24.5 Q26,22.8 29.5,24.5 M34.5,24.5 Q38,22.8 42,24.5" fill="none" stroke="${browCol}" stroke-width="1.6" stroke-linecap="round"/>`;
  }

  // Subtle nose bridge
  svg += `<path d="M32,28.5 L31,33.2 L33.2,33.6" fill="none" stroke="${skinDark}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`;

  // Mouth
  const lipCol = p.lipstick || '#7f1d1d';
  if (expr === 'grin') {
    svg += `<path d="M26.5,36.2 Q32,41 37.5,36.2 Z" fill="#ffffff" stroke="#0b0d12" stroke-width="1.1"/>`;
  } else if (expr === 'smile') {
    svg += `<path d="M27,36.8 Q32,40.2 37,36.8" fill="none" stroke="${lipCol}" stroke-width="1.8" stroke-linecap="round"/>`;
  } else if (expr === 'stern' || expr === 'fierce') {
    svg += `<path d="M27.5,37.8 Q32,36.5 36.5,37.8" fill="none" stroke="${lipCol}" stroke-width="1.8" stroke-linecap="round"/>`;
  } else {
    svg += `<path d="M27.5,37.4 Q33,39.4 37.5,35.8" fill="none" stroke="${lipCol}" stroke-width="1.8" stroke-linecap="round"/>`;
  }

  // Mustache
  if (p.stache === 'handlebar') {
    svg += `<path d="M22,35.5 Q25,38 32,35.5 Q39,38 42,35.5 Q38,34 32,34.4 Q26,34 22,35.5 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="0.9"/>`;
  } else if (p.stache === 'walrus') {
    svg += `<path d="M21,37.5 C21,34 27,33 32,34.5 C37,33 43,34 43,37.5 C40,39.5 35,38.5 32,37 C29,38.5 24,39.5 21,37.5 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1"/>`;
  }

  // Front Hair
  if (hs === 'bald') {
    svg += `<path d="M24,14 Q32,11 40,14" fill="none" stroke="${skinHi}" stroke-width="2" opacity="0.65" stroke-linecap="round"/>`;
  } else if (hs === 'pomp') {
    svg += `<path d="M17,24 C15,13 24,7 36,9 C45,10 49,16 46,24 C43,19 36,17 26,18 C22,19 19,21 17,24 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1.4"/>
      <path d="M22,13 Q32,10 42,14" fill="none" stroke="${hairHi}" stroke-width="1.8" opacity="0.55" stroke-linecap="round"/>`;
  } else if (hs === 'spiky') {
    svg += `<path d="M17,24 L15,15 L22,17 L25,8 L31,15 L36,7 L40,16 L47,12 L46,24 C42,19 22,19 17,24 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1.3"/>`;
  } else if (hs === 'waves' || hs === 'royal') {
    svg += `<path d="M17,27 C16,14 23,10 32,10 C41,10 48,14 47,27 C44,20 39,17 31,18 C25,18 20,22 17,27 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1.3"/>
      <path d="M22,15 Q32,12 42,16" fill="none" stroke="${hairHi}" stroke-width="1.6" opacity="0.55" stroke-linecap="round"/>`;
  } else if (hs === 'bob') {
    svg += `<path d="M16,28 C16,14 22,10 32,10 C42,10 48,14 48,28 L45,25 C44,18 39,16 32,16 C25,16 20,18 19,25 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1.3"/>`;
  } else if (hs === 'updo') {
    svg += `<path d="M17,25 C17,15 24,11 32,11 C40,11 47,15 47,25 C43,18 37,16 32,16 C27,16 21,18 17,25 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1.3"/>`;
  } else {
    svg += `<path d="M17,25 C17,14 23,10 32,10 C41,10 47,14 47,25 C44,19 39,16 33,17 C27,18 22,16 17,25 Z" fill="${p.hair}" stroke="#0b0d12" stroke-width="1.3"/>
      <path d="M23,14 Q32,12 40,15" fill="none" stroke="${hairHi}" stroke-width="1.4" opacity="0.5" stroke-linecap="round"/>`;
  }

  // Eyewear
  const eyeGear = p.eyewear || '';
  if (eyeGear === 'shades' || eyeGear === 'gold_shades') {
    const lens = eyeGear === 'gold_shades' ? '#f59e0b' : '#090d16';
    const rim = eyeGear === 'gold_shades' ? '#fef08a' : p.acc;
    svg += `<rect x="19" y="25" width="12" height="7" rx="2.5" fill="${lens}" stroke="${rim}" stroke-width="1.4"/>
      <rect x="33" y="25" width="12" height="7" rx="2.5" fill="${lens}" stroke="${rim}" stroke-width="1.4"/>
      <line x1="31" y1="27.5" x2="33" y2="27.5" stroke="${rim}" stroke-width="1.6"/>
      <line x1="21" y1="27" x2="25" y2="27" stroke="#ffffff" stroke-width="1.2" opacity="0.65" stroke-linecap="round"/>
      <line x1="35" y1="27" x2="39" y2="27" stroke="#ffffff" stroke-width="1.2" opacity="0.65" stroke-linecap="round"/>`;
  } else if (eyeGear === 'glasses' || eyeGear === 'cateye') {
    svg += `<circle cx="25.5" cy="28.5" r="4.8" fill="rgba(224,242,254,0.22)" stroke="${p.acc}" stroke-width="1.4"/>
      <circle cx="38.5" cy="28.5" r="4.8" fill="rgba(224,242,254,0.22)" stroke="${p.acc}" stroke-width="1.4"/>
      <line x1="30.3" y1="28.5" x2="33.7" y2="28.5" stroke="${p.acc}" stroke-width="1.4"/>`;
  } else if (eyeGear === 'monocle') {
    svg += `<circle cx="38.2" cy="28.5" r="5" fill="rgba(186,230,253,0.22)" stroke="${p.acc}" stroke-width="1.6"/>
      <path d="M43,30 Q46,38 43,46" fill="none" stroke="${p.acc}" stroke-width="1" stroke-dasharray="1.5 1"/>
      <line x1="36" y1="26" x2="38.5" y2="25.5" stroke="#ffffff" stroke-width="1.2" opacity="0.75" stroke-linecap="round"/>`;
  } else if (eyeGear === 'cyber_visor') {
    svg += `<path d="M18,25 L46,25 L44,32 L34,32 L32,29.5 L30,32 L20,32 Z" fill="${p.acc}" opacity="0.86" stroke="#ffffff" stroke-width="1.1"/>
      <line x1="21" y1="27.5" x2="43" y2="27.5" stroke="#ffffff" stroke-width="1.2" opacity="0.8"/>`;
  }

  // Headgear
  const hat = p.hat || '';
  if (hat === 'crown' || hat === 'tiara' || hat === 'emperor') {
    const hY = hat === 'emperor' ? 3 : 5;
    svg += `<path d="M19,16 L17,${hY + 3} L25,11 L32,${hY} L39,11 L47,${hY + 3} L45,16 Z" fill="${p.acc}" stroke="#0b0d12" stroke-width="1.3" stroke-linejoin="round"/>
      <rect x="19" y="14.5" width="26" height="3" rx="1" fill="${hexShade(p.acc, -20)}" stroke="#0b0d12" stroke-width="1"/>
      <circle cx="32" cy="11" r="1.8" fill="#ffffff"/>
      <circle cx="24" cy="13" r="1.2" fill="#f43f5e"/>
      <circle cx="40" cy="13" r="1.2" fill="#38bdf8"/>`;
  } else if (hat === 'tophat') {
    svg += `<path d="M21,16 L23,3 L41,3 L43,16 Z" fill="${hexShade(p.suit, -12)}" stroke="#0b0d12" stroke-width="1.3"/>
      <rect x="21.5" y="12.5" width="21" height="3.2" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.9"/>
      <ellipse cx="32" cy="16.5" rx="18" ry="2.6" fill="${hexShade(p.suit, -6)}" stroke="#0b0d12" stroke-width="1.3"/>`;
  } else if (hat === 'fedora') {
    svg += `<path d="M19,17 C20,8 26,6 32,7 C38,6 44,8 45,17 Z" fill="${hexShade(p.suit, -10)}" stroke="#0b0d12" stroke-width="1.3"/>
      <rect x="19.5" y="13.5" width="25" height="3" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.8"/>
      <path d="M12,17.5 Q32,21.5 52,17.5 Q32,14.5 12,17.5 Z" fill="${p.suit}" stroke="#0b0d12" stroke-width="1.3"/>`;
  } else if (hat === 'newsboy' || hat === 'cap') {
    svg += `<path d="M16,18 C16,10 23,7 32,7 C41,7 48,10 48,18 Z" fill="${p.suit}" stroke="#0b0d12" stroke-width="1.3"/>
      <path d="M14,18 Q32,15 51,19 Q34,21.5 14,18 Z" fill="${p.acc}" stroke="#0b0d12" stroke-width="1.2"/>
      <circle cx="32" cy="7.5" r="1.8" fill="${p.acc}" stroke="#0b0d12" stroke-width="0.9"/>`;
  } else if (hat === 'visor') {
    svg += `<path d="M17,17 Q32,13 47,17 L48,20 Q32,17 16,20 Z" fill="#ffffff" stroke="#0b0d12" stroke-width="1.1"/>
      <path d="M15,19 Q32,25 49,19 Q32,17 15,19 Z" fill="${p.acc}" opacity="0.85" stroke="#0b0d12" stroke-width="1.1"/>`;
  } else if (hat === 'bow') {
    svg += `<path d="M22,12 L30,15 L22,18 Z M42,12 L34,15 L42,18 Z" fill="${p.acc}" stroke="#0b0d12" stroke-width="1.1" stroke-linejoin="round"/>
      <circle cx="32" cy="15" r="2.6" fill="${hexShade(p.acc, 28)}" stroke="#0b0d12" stroke-width="1"/>`;
  } else if (hat === 'beanie') {
    svg += `<path d="M17,19 C17,9 24,6 32,6 C40,6 47,9 47,19 Z" fill="${p.suit}" stroke="#0b0d12" stroke-width="1.3"/>
      <rect x="16" y="15.5" width="32" height="4.5" rx="2" fill="${p.acc}" stroke="#0b0d12" stroke-width="1.2"/>`;
  }

  // Necklaces / Pins / Earpiece
  if (p.pearls) {
    svg += `<g fill="#ffffff" stroke="#94a3b8" stroke-width="0.6">
      <circle cx="24" cy="46" r="1.8"/><circle cx="28" cy="48" r="1.8"/><circle cx="32" cy="48.8" r="1.9"/>
      <circle cx="36" cy="48" r="1.8"/><circle cx="40" cy="46" r="1.8"/>
    </g>`;
  }
  if (p.coinPin) {
    svg += `<circle cx="44" cy="54" r="4.5" fill="${p.acc}" stroke="#0b0d12" stroke-width="1.1"/>
      <text x="44" y="56.5" text-anchor="middle" fill="#1c1300" font-size="6.5" font-weight="900">¢</text>`;
  }
  if (p.earpiece) {
    svg += `<path d="M47,33 Q49,39 45,45" fill="none" stroke="#e2e8f0" stroke-width="1.2" stroke-dasharray="1.5 1.2"/>
      <circle cx="47" cy="32" r="1.7" fill="#38bdf8" stroke="#0b0d12" stroke-width="0.8"/>`;
  }

  return `<svg class="px-avatar portrait-svg" viewBox="0 0 64 64" width="${p.size}" height="${p.size}" aria-hidden="true"><defs>${bg.defs}</defs>${svg}<rect x="0.75" y="0.75" width="62.5" height="62.5" rx="6" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/></svg>`;
}

function drawFelinePortrait(p, id) {
  const furDark = hexShade(p.skin, -28);
  const furHi = hexShade(p.skin, 28);
  const bg = bgLayer(id, p.bg, p.bg2, p.acc, 'cat');
  let svg = bg.svg + drawSuitTorso(p, p.collar || 'scarf');

  // Pointed Cat Ears (with optional alley notch)
  const leftEar = p.earNotch
    ? 'M16,25 L14,8 L22,14 L20,16 L26,16 Z'
    : 'M16,26 L15,8 L27,16 Z';
  svg += `<path d="${leftEar}" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M18,22 L17.5,12 L24,17 Z" fill="#fda4af" opacity="0.65"/>
    <path d="M48,26 L49,8 L37,16 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M46,22 L46.5,12 L40,17 Z" fill="#fda4af" opacity="0.65"/>`;

  // Feline Head with cheek tufts
  svg += `<path d="M15,28 C15,17 22,13 32,13 C42,13 49,17 49,28 L52,32 L47,36 C45,42 39,45 32,45 C25,45 19,42 17,36 L12,32 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.5" stroke-linejoin="round"/>
    <ellipse cx="32" cy="36.5" rx="9" ry="6" fill="${furHi}" opacity="0.72"/>`;

  // Tabby forehead stripes
  if (p.stripes) {
    svg += `<path d="M27,15 L29,21 M32,14 L32,21 M37,15 L35,21" stroke="${furDark}" stroke-width="2" stroke-linecap="round"/>`;
  }
  // Battle scar
  if (p.scar) {
    svg += `<path d="M21,23 L27,31" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round"/>`;
  }

  // Cat Eyes or Shades
  if (p.eyewear === 'shades') {
    svg += `<polygon points="17,25 31,26 29,32 18,31" fill="#090d16" stroke="${p.acc}" stroke-width="1.4"/>
      <polygon points="47,25 33,26 35,32 46,31" fill="#090d16" stroke="${p.acc}" stroke-width="1.4"/>
      <line x1="31" y1="27.5" x2="33" y2="27.5" stroke="${p.acc}" stroke-width="1.5"/>
      <line x1="20" y1="27.5" x2="26" y2="28" stroke="${p.acc}" stroke-width="1.4" stroke-linecap="round"/>
      <line x1="38" y1="28" x2="44" y2="27.5" stroke="${p.acc}" stroke-width="1.4" stroke-linecap="round"/>`;
  } else {
    const ec = p.eyeColor || '#fde047';
    svg += `<ellipse cx="24.5" cy="28" rx="4" ry="3.2" fill="${ec}" stroke="#0b0d12" stroke-width="1.2"/>
      <ellipse cx="24.5" cy="28" rx="1.2" ry="2.8" fill="#090d16"/>
      <circle cx="23.5" cy="27" r="0.8" fill="#ffffff"/>
      <ellipse cx="39.5" cy="28" rx="4" ry="3.2" fill="${ec}" stroke="#0b0d12" stroke-width="1.2"/>
      <ellipse cx="39.5" cy="28" rx="1.2" ry="2.8" fill="#090d16"/>
      <circle cx="38.5" cy="27" r="0.8" fill="#ffffff"/>`;
  }

  // Nose, Smirk, Fang & Whiskers
  svg += `<polygon points="29.5,33.5 34.5,33.5 32,36.5" fill="#fb7185" stroke="#0b0d12" stroke-width="0.9"/>
    <path d="M26.5,38.5 Q29.5,40.5 32,38 Q34.5,40.5 37.5,38.5" fill="none" stroke="#0b0d12" stroke-width="1.4" stroke-linecap="round"/>
    <polygon points="35.5,38.8 36.8,41.6 37.8,38.5" fill="#ffffff" stroke="#0b0d12" stroke-width="0.7"/>
    <g stroke="#e2e8f0" stroke-width="1" stroke-linecap="round" opacity="0.8">
      <line x1="11" y1="33" x2="21" y2="34.5"/><line x1="11" y1="37" x2="21" y2="37"/>
      <line x1="53" y1="33" x2="43" y2="34.5"/><line x1="53" y1="37" x2="43" y2="37"/>
    </g>`;

  if (p.earrings) {
    svg += `<circle cx="48.5" cy="21" r="2.6" fill="none" stroke="${p.acc}" stroke-width="1.4"/>`;
  }

  return `<svg class="px-avatar portrait-svg" viewBox="0 0 64 64" width="${p.size}" height="${p.size}" aria-hidden="true"><defs>${bg.defs}</defs>${svg}<rect x="0.75" y="0.75" width="62.5" height="62.5" rx="6" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/></svg>`;
}

function drawFoxPortrait(p, id) {
  const furDark = hexShade(p.skin, -32);
  const bg = bgLayer(id, p.bg, p.bg2, p.acc, 'diamond');
  let svg = bg.svg + drawSuitTorso(p, 'ascot');

  // Tall Sleek Silver Fox Ears
  svg += `<path d="M17,24 L13,5 L28,15 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M18,20 L16,9 L24,15 Z" fill="#1e293b"/>
    <path d="M47,24 L51,5 L36,15 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M46,20 L48,9 L40,15 Z" fill="#1e293b"/>`;

  // Tapered Vulpine Head
  svg += `<path d="M15,26 C16,16 23,13 32,13 C41,13 48,16 49,26 L53,31 L42,39 L32,45 L22,39 L11,31 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M14,31 L26,33 L32,45 L22,39 Z" fill="#f8fafc" opacity="0.9"/>
    <path d="M50,31 L38,33 L32,45 L42,39 Z" fill="#f8fafc" opacity="0.9"/>
    <path d="M27,15 L32,27 L37,15" fill="${furDark}" opacity="0.4"/>`;

  // Piercing Fox Eyes + Sly Grin
  svg += `<polygon points="20,25.5 29,27.5 26.5,30 21,29" fill="${p.acc}" stroke="#0b0d12" stroke-width="1.1"/>
    <circle cx="25" cy="27.8" r="1.4" fill="#090d16"/><circle cx="24.2" cy="27.2" r="0.6" fill="#ffffff"/>
    <polygon points="44,25.5 35,27.5 37.5,30 43,29" fill="${p.acc}" stroke="#0b0d12" stroke-width="1.1"/>
    <circle cx="39" cy="27.8" r="1.4" fill="#090d16"/><circle cx="38.2" cy="27.2" r="0.6" fill="#ffffff"/>
    <ellipse cx="32" cy="37.5" rx="3.2" ry="2.2" fill="#0f172a"/>
    <path d="M27,40.5 Q32,43 37,40.5" fill="none" stroke="#0b0d12" stroke-width="1.3" stroke-linecap="round"/>`;

  return `<svg class="px-avatar portrait-svg" viewBox="0 0 64 64" width="${p.size}" height="${p.size}" aria-hidden="true"><defs>${bg.defs}</defs>${svg}<rect x="0.75" y="0.75" width="62.5" height="62.5" rx="6" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.2"/></svg>`;
}

function drawSharkPortrait(p, id) {
  const skinDark = hexShade(p.skin, -32);
  const skinHi = hexShade(p.skin, 34);
  const bg = bgLayer(id, p.bg, p.bg2, p.acc, 'shark');
  const species = p.sharkSpecies || 'greatwhite';

  let svg = bg.svg;
  // Menacing dorsal fin behind head
  svg += `<path d="M25,18 Q32,1 42,6 Q37,13 38,20 Z" fill="${skinDark}" stroke="#0b0d12" stroke-width="1.5"/>`;
  svg += drawSuitTorso(p, 'tie');

  if (species === 'hammerhead') {
    // Hammerhead Cephalofoil T-head!
    svg += `<path d="M21,44 L21,28 L6,26 C4,26 4,17 8,16 L24,14 L32,12 L40,14 L56,16 C60,17 60,26 58,26 L43,28 L43,44 C40,48 24,48 21,44 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M24,45 L24,30 L40,30 L40,45 C36,47 28,47 24,45 Z" fill="#e2e8f0" opacity="0.88"/>
      <circle cx="10.5" cy="21" r="3.4" fill="#090d16" stroke="${p.acc}" stroke-width="1.4"/>
      <circle cx="10.5" cy="21" r="1.5" fill="${p.acc}"/>
      <circle cx="53.5" cy="21" r="3.4" fill="#090d16" stroke="${p.acc}" stroke-width="1.4"/>
      <circle cx="53.5" cy="21" r="1.5" fill="${p.acc}"/>`;
  } else if (species === 'mako') {
    // Sleek hydrodynamic pointed Mako Shark
    svg += `<path d="M16,32 C16,18 24,10 32,8 C40,10 48,18 48,32 C48,41 42,46 32,47 C22,46 16,41 16,32 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.6"/>
      <path d="M20,35 C22,43 26,46 32,46 C38,46 42,43 44,35 C38,32 26,32 20,35 Z" fill="#f1f5f9"/>
      <path d="M22,16 Q32,12 42,16" fill="none" stroke="${skinHi}" stroke-width="2" opacity="0.55" stroke-linecap="round"/>
      <polygon points="19,24 28,27 25,30 20,29" fill="#090d16" stroke="${p.acc}" stroke-width="1.2"/>
      <circle cx="24" cy="27.2" r="1.5" fill="${p.acc}"/>
      <polygon points="45,24 36,27 39,30 44,29" fill="#090d16" stroke="${p.acc}" stroke-width="1.2"/>
      <circle cx="40" cy="27.2" r="1.5" fill="${p.acc}"/>
      <path d="M36,19 L43,26" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round"/>`;
  } else {
    // Great White Greg — massive apex predator jaw
    svg += `<path d="M14,31 C14,17 22,11 32,10 C42,11 50,17 50,31 C50,41 43,46 32,47 C21,46 14,41 14,31 Z" fill="${p.skin}" stroke="#0b0d12" stroke-width="1.6"/>
      <path d="M17,33 C19,42 25,46 32,46 C39,46 45,42 47,33 C40,30 24,30 17,33 Z" fill="#f8fafc"/>
      <polygon points="18,24 27.5,26.5 25,29.5 19,28.5" fill="#090d16" stroke="${p.acc}" stroke-width="1.2"/>
      <circle cx="23.5" cy="26.8" r="1.6" fill="${p.acc}"/>
      <polygon points="46,24 36.5,26.5 39,29.5 45,28.5" fill="#090d16" stroke="${p.acc}" stroke-width="1.2"/>
      <circle cx="40.5" cy="26.8" r="1.6" fill="${p.acc}"/>`;
  }

  // Gill slits
  svg += `<g stroke="${skinDark}" stroke-width="1.1" stroke-linecap="round">
    <line x1="17" y1="36" x2="19.5" y2="39"/><line x1="47" y1="36" x2="44.5" y2="39"/>
  </g>`;

  // Razor-sharp serrated shark maw!
  svg += `<path d="M21,36.5 Q32,33 43,36.5 Q41,44 32,44.5 Q23,44 21,36.5 Z" fill="#450a0a" stroke="#0b0d12" stroke-width="1.3"/>
    <polygon points="23,36.5 25.5,41 27.5,36 30,41.5 32,35.8 34,41.5 36.5,36 38.5,41 41,36.5" fill="#ffffff" stroke="#0b0d12" stroke-width="0.6" stroke-linejoin="round"/>
    <polygon points="25,43 27,39.5 29,43.5 32,40 35,43.5 37,39.5 39,43" fill="#ffffff" opacity="0.92"/>`;

  return `<svg class="px-avatar portrait-svg shark" viewBox="0 0 64 64" width="${p.size}" height="${p.size}" aria-hidden="true"><defs>${bg.defs}</defs>${svg}<rect x="0.75" y="0.75" width="62.5" height="62.5" rx="6" fill="none" stroke="#ef4444" stroke-width="1.5"/></svg>`;
}

export function renderCharacterPortrait(spec, size = 36) {
  if (spec && spec.img) {
    const isShark = spec.kind === 'shark' || spec.type === 'shark';
    return `<img class="px-avatar pixel-img ${isShark ? 'shark' : ''}" src="${spec.img}" width="${size}" height="${size}" alt="" decoding="async" />`;
  }
  const id = `p${++_svgSeq}`;
  const p = {
    bg: '#1f2937',
    skin: '#f1c27d',
    hair: '#374151',
    acc: '#fde047',
    suit: '#111827',
    kind: 'human',
    ...(spec || {}),
    size
  };
  if (p.kind === 'shark' || p.type === 'shark') return drawSharkPortrait(p, id);
  if (p.kind === 'cat' || p.type === 'cat' || p.type === 'cat_shades') return drawFelinePortrait(p, id);
  if (p.kind === 'fox' || p.type === 'fox') return drawFoxPortrait(p, id);
  return drawHumanPortrait(p, id);
}
