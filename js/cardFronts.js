/* ==================== 18 CURATED CARD FRONT SUITES ==================== */

const CLASSIC_SUITS = {
  S: 'M50 8 C50 8 14 42 14 62 C14 76 25 83 36 81 C42 80 46 76 48 72 C47 80 43 87 35 92 L65 92 C57 87 53 80 52 72 C54 76 58 80 64 81 C75 83 86 76 86 62 C86 42 50 8 50 8 Z',
  H: 'M50 89 C50 89 12 62 12 36 C12 20 24 11 36 11 C44 11 48 16 50 22 C52 16 56 11 64 11 C76 11 88 20 88 36 C88 62 50 89 50 89 Z',
  D: 'M50 7 Q64 36 87 50 Q64 64 50 93 Q36 64 13 50 Q36 36 50 7 Z',
  C: 'M50 11 C39 11 31 19 31 29 C31 35 34 40 38 43 C35 42 32 41 28 41 C18 41 11 49 11 59 C11 69 19 77 29 77 C37 77 44 72 47 65 C46 76 42 85 34 91 L66 91 C58 85 54 76 53 65 C56 72 63 77 71 77 C81 77 89 69 89 59 C89 49 82 41 72 41 C68 41 65 42 62 43 C66 40 69 35 69 29 C69 19 61 11 50 11 Z'
};

const SHARP_SUITS = {
  S: 'M50 6 L87 56 L72 78 L54 70 L64 93 L36 93 L46 70 L28 78 L13 56 Z',
  H: 'M50 91 L12 42 L26 14 L42 14 L50 28 L58 14 L74 14 L88 42 Z',
  D: 'M50 6 L86 50 L50 94 L14 50 Z',
  C: 'M50 8 L66 28 L57 42 L76 40 L89 58 L74 75 L55 67 L64 92 L36 92 L45 67 L26 75 L11 58 L24 40 L43 42 L34 28 Z'
};

const FOLK_SUITS = {
  S: 'M50 7 C50 7 13 44 13 65 C13 79 25 85 37 83 C43 82 46 78 48 74 C47 82 43 89 33 93 L67 93 C57 89 53 82 52 74 C54 78 57 82 63 83 C75 85 87 79 87 65 C87 44 50 7 50 7 Z',
  H: 'M50 91 C50 91 10 62 10 35 C10 18 23 9 36 9 C44 9 48 15 50 22 C52 15 56 9 64 9 C77 9 90 18 90 35 C90 62 50 91 50 91 Z',
  D: 'M50 6 L84 50 L50 94 L16 50 Z',
  C: 'M50 9 C38 9 29 18 29 29 C29 35 32 40 36 43 C33 41 29 40 25 40 C14 40 7 49 7 60 C7 71 16 79 27 79 C36 79 43 74 47 67 C46 78 42 87 32 93 L68 93 C58 87 54 78 53 67 C57 74 64 79 73 79 C84 79 93 71 93 60 C93 49 86 40 75 40 C71 40 67 41 64 43 C68 40 71 35 71 29 C71 18 62 9 50 9 Z'
};

const FARO_ASSETS = {
  ace:   './assets/cards/faro-ace-spades.webp',
  king:  './assets/cards/faro-king.webp',
  queen: './assets/cards/faro-queen.webp',
  paper: './assets/cards/faro-paper.webp'
};

let svgUid = 0;
const nextUid = (p) => `cf_${p}_${++svgUid}`;
const isRed = (s) => s === 'H' || s === 'D';

/* High-contrast 4-color suit palettes tuned per card surface so Clubs (♣) & Diamonds (♦)
   remain unmistakable on black/dark, emerald, sapphire, burgundy, and vintage parchment decks. */
const FOUR_COLOR_PALETTES = {
  light:      { S: '#111827', H: '#d90429', D: '#1d4ed8', C: '#047857' },
  linen:      { S: '#18181b', H: '#c8102e', D: '#1d4ed8', C: '#15803d' },
  dark:       { S: '#f8fafc', H: '#ff2442', D: '#38bdf8', C: '#22c55e' },
  emerald:    { S: '#fef9e7', H: '#ff5268', D: '#38bdf8', C: '#4ade80' },
  sapphire:   { S: '#ffffff', H: '#ff3b57', D: '#67e8f9', C: '#34d399' },
  burgundy:   { S: '#fff7ed', H: '#ff5c77', D: '#60a5fa', C: '#4ade80' },
  cyber:      { S: '#f8fafc', H: '#ff2a85', D: '#00e5ff', C: '#39ff88' },
  faro:       { S: '#251e18', H: '#d63b2d', D: '#1d4f91', C: '#1b6b42' },
  faro_faded: { S: '#3d342b', H: '#bf4c3f', D: '#345b8a', C: '#34694c' },
  faro_proof: { S: '#1c1611', H: '#db2f22', D: '#17488a', C: '#14663c' }
};

function suitInk(suit, blackInk, redInk, fourColor, paletteKey = 'light') {
  if (fourColor) {
    const pal = FOUR_COLOR_PALETTES[paletteKey] || FOUR_COLOR_PALETTES.light;
    return pal[suit] || blackInk;
  }
  return isRed(suit) ? redInk : blackInk;
}

function suitPath(suit, x, y, size, fill, extra = '', set = 'classic') {
  const map = set === 'sharp' ? SHARP_SUITS : (set === 'folk' ? FOLK_SUITS : CLASSIC_SUITS);
  const scale = size / 100;
  const tx = x - size / 2;
  const ty = y - size / 2;
  return `<g transform="translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${scale.toFixed(4)})"><path d="${map[suit]}" fill="${fill}" ${extra}/></g>`;
}

function cornerIndex(rank, suit, color, opts = {}) {
  const {
    x = 13,
    y = 19,
    rankSize = rank === '10' ? 13.5 : 16,
    suitSize = 11,
    font = 'system-ui, -apple-system, sans-serif',
    weight = 800,
    mirror = true,
    set = 'classic',
    letterSpacing = rank === '10' ? '-1.2' : '0'
  } = opts;
  const top = `
    <text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-family="${font}" font-size="${rankSize}" font-weight="${weight}" letter-spacing="${letterSpacing}">${rank}</text>
    ${suitPath(suit, x, y + 9.5, suitSize, color, '', set)}
  `;
  return mirror ? `${top}<g transform="rotate(180 40 58)">${top}</g>` : top;
}

function specialOverlaySVG(special, cx = 40, isDark = false) {
  if (!special) return '';
  if (special.is8) {
    return `<g transform="translate(${cx - 21},37)">
      <polygon points="13,2 29,2 40,13 40,29 29,40 13,40 2,29 2,13" fill="#c8102e" stroke="#ffffff" stroke-width="2.4"/>
      <text x="21" y="25.5" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="10.5" font-weight="900">STOP</text>
    </g>`;
  }
  if (special.is3s) {
    const col = isDark ? '#00e5ff' : '#00a8cc';
    return `<g transform="translate(${cx - 22},36)" pointer-events="none">
      <circle cx="22" cy="22" r="18" fill="none" stroke="${col}" stroke-width="2.2"/>
      <path d="M22 1 V10 M22 34 V43 M1 22 H10 M34 22 H43" stroke="${col}" stroke-width="2.2"/>
    </g>`;
  }
  if (special.is3d) {
    return `<polygon points="${cx},11 ${cx + 3},15 ${cx},19 ${cx - 3},15" fill="#f59e0b" opacity="0.9"/>`;
  }
  return '';
}

/* ==================== CLASSIC 19TH-CENTURY PIP LAYOUTS (2..10) ==================== */
function drawFaroPips(rank, suit, ink, cxOffset = 0) {
  let sz = 15;
  let pts = [];
  switch (rank) {
    case '2':
      sz = 19;
      pts = [[40, 27], [40, 89, true]];
      break;
    case '3':
      sz = 19;
      pts = [[40, 26], [40, 58], [40, 90, true]];
      break;
    case '4':
      sz = 17.5;
      pts = [[28, 27], [52, 27], [28, 89, true], [52, 89, true]];
      break;
    case '5':
      sz = 17;
      pts = [[28, 27], [52, 27], [40, 58], [28, 89, true], [52, 89, true]];
      break;
    case '6':
      sz = 16.5;
      pts = [[28, 26], [52, 26], [28, 58], [52, 58], [28, 90, true], [52, 90, true]];
      break;
    case '7':
      sz = 16;
      pts = [[28, 26], [52, 26], [40, 42], [28, 58], [52, 58], [28, 90, true], [52, 90, true]];
      break;
    case '8':
      sz = 15.5;
      pts = [[28, 25], [52, 25], [40, 41], [28, 58], [52, 58], [40, 75, true], [28, 91, true], [52, 91, true]];
      break;
    case '9':
      sz = 14.5;
      pts = [
        [28, 24], [52, 24], [28, 46], [52, 46],
        [40, 58],
        [28, 70, true], [52, 70, true], [28, 92, true], [52, 92, true]
      ];
      break;
    case '10':
      sz = 14;
      pts = [
        [28, 23], [52, 23], [40, 35], [28, 46], [52, 46],
        [28, 70, true], [52, 70, true], [40, 81, true], [28, 93, true], [52, 93, true]
      ];
      break;
    default:
      sz = 38;
      pts = [[40, 58]];
      break;
  }
  return pts.map(([px, py, flip]) => {
    const gx = px + cxOffset;
    const body = suitPath(suit, gx, py, sz, ink, '', 'folk');
    return flip ? `<g transform="rotate(180 ${gx} ${py})">${body}</g>` : body;
  }).join('');
}

// Matching 1865 woodcut heraldic court plate for Jack (cohesive with woodblock King & Queen)
function drawFaroJackPlate(suit, cfg, ink) {
  const dx = cfg.ledgerRail ? 9 : 0;
  const x = cfg.ledgerRail ? 23 : 6.5;
  const w = cfg.ledgerRail ? 50 : 67;
  const cx = x + w / 2;
  return `<g>
    <rect x="${x}" y="6.5" width="${w}" height="103" rx="1.5" fill="none" stroke="${cfg.blackInk}" stroke-width="2.1"/>
    <rect x="${x + 2.8}" y="9.3" width="${w - 5.6}" height="97.4" rx="1" fill="none" stroke="${cfg.blackInk}" stroke-width="0.65" opacity="0.65"/>
    <!-- Woodcut colonial blue, vermilion & ochre heraldic diamond crest -->
    <polygon points="${cx},26 ${cx + 20},58 ${cx},90 ${cx - 20},58" fill="#2c689c" stroke="${cfg.blackInk}" stroke-width="1.6"/>
    <polygon points="${cx},32 ${cx + 15.5},58 ${cx},84 ${cx - 15.5},58" fill="#dc3d2f" stroke="${cfg.blackInk}" stroke-width="1.3"/>
    <polygon points="${cx},39 ${cx + 11.5},58 ${cx},77 ${cx - 11.5},58" fill="#dca92a" stroke="${cfg.blackInk}" stroke-width="1.2"/>
    <circle cx="${cx}" cy="58" r="10.5" fill="#f6f1e3" stroke="${cfg.blackInk}" stroke-width="1.3"/>
    <!-- Crossed halberd spears top & bottom -->
    <path d="M${cx} 13 L${cx + 4} 22 L${cx} 26 L${cx - 4} 22 Z M${cx} 103 L${cx + 4} 94 L${cx} 90 L${cx - 4} 94 Z" fill="#dca92a" stroke="${cfg.blackInk}" stroke-width="1.2"/>
    ${suitPath(suit, cx, 58, 15, ink, '', 'folk')}
    ${dx ? '' : `${suitPath(suit, 63, 18, 11, ink, '', 'folk')}${suitPath(suit, 17, 98, 11, ink, '', 'folk')}`}
  </g>`;
}

function renderFaroCard(rank, suit, special, cfg, opts = {}) {
  const isAceSpades = rank === 'A' && suit === 'S';
  const isKing = rank === 'K';
  const isQueen = rank === 'Q';
  const isJack = rank === 'J';
  const isPhotoCourt = isKing || isQueen;
  const imgSrc = isAceSpades ? FARO_ASSETS.ace : (isKing ? FARO_ASSETS.king : (isQueen ? FARO_ASSETS.queen : FARO_ASSETS.paper));
  const ink = suitInk(suit, cfg.blackInk, cfg.redInk, !!opts.fourColor, cfg.fourColorPalette || 'faro');
  const artShift = cfg.ledgerRail ? 'transform: translateX(9px) scale(0.92); transform-origin: center;' : '';

  let centerInk = '';
  if (special && special.is8) {
    centerInk = '';
  } else if (isJack) {
    centerInk = drawFaroJackPlate(suit, cfg, ink);
  } else if (!isAceSpades && !isPhotoCourt) {
    centerInk = drawFaroPips(rank, suit, ink, cfg.ledgerRail ? 9 : 0);
  }

  let indexSVG = '';
  if (cfg.ledgerRail) {
    indexSVG = `
      <rect x="0" y="0" width="19.5" height="116" fill="#ebe3cf" fill-opacity="0.94"/>
      <line x1="19.5" y1="0" x2="19.5" y2="116" stroke="${cfg.blackInk}" stroke-width="1.1" opacity="0.82"/>
      <text x="9.8" y="18.5" text-anchor="middle" fill="${ink}" font-family="Georgia, serif" font-size="${rank === '10' ? 11.5 : 14.5}" font-weight="900" letter-spacing="${rank === '10' ? '-1' : '0'}">${rank}</text>
      ${suitPath(suit, 9.8, 27.5, 9.5, ink, '', 'folk')}
      <text x="9.8" y="103" text-anchor="middle" fill="${ink}" opacity="0.72" font-family="Georgia, serif" font-size="9.5" font-weight="800">${rank}</text>
    `;
  } else {
    const x = (isPhotoCourt || isJack) ? 15.5 : (isAceSpades ? 10.5 : 11);
    const y = (isPhotoCourt || isJack) ? 20 : 16.5;
    const rSize = rank === '10' ? 12.5 : ((isPhotoCourt || isJack) ? 13.5 : 15);
    const sSize = (isPhotoCourt || isJack) ? 9.5 : 10;
    const top = `
      <text x="${x}" y="${y}" text-anchor="middle" fill="${ink}" font-family="Georgia, 'Times New Roman', serif" font-size="${rSize}" font-weight="900" letter-spacing="${rank === '10' ? '-1' : '0'}">${rank}</text>
      ${suitPath(suit, x, y + 8.5, sSize, ink, '', 'folk')}
    `;
    indexSVG = `${top}<g transform="rotate(180 40 58)">${top}</g>`;
  }

  const fadedWash = cfg.faded ? `<ellipse cx="42" cy="48" rx="34" ry="38" fill="#fffdf7" opacity="0.18"/>` : '';
  const proofRule = cfg.proof ? `<rect x="1.8" y="1.8" width="76.4" height="112.4" rx="4.5" fill="none" stroke="#261e17" stroke-width="1" opacity="0.45"/>` : '';
  const spOverlay = specialOverlaySVG(special, cfg.ledgerRail ? 49 : 40, false);

  return `
    <div class="cf-wrap" style="filter:${cfg.filter};">
      <img class="cf-img" src="${imgSrc}" alt="" draggable="false" style="${artShift}" />
      <svg class="cf-svg cf-multiply" viewBox="0 0 80 116" preserveAspectRatio="none">
        ${centerInk}
        ${indexSVG}
      </svg>
      <svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        ${fadedWash}
        ${proofRule}
        ${spOverlay}
        <rect x="0.7" y="0.7" width="78.6" height="114.6" rx="5.5" fill="none" stroke="${cfg.border}" stroke-width="1.1"/>
      </svg>
    </div>
  `;
}

/* ==================== COMPLETE 18-FRONT REGISTRY ==================== */
export const CARD_FRONTS = [
  {
    id: 'classic',
    name: 'Classic Parlour',
    group: 'Classic',
    isDark: false,
    fourColorPalette: 'light',
    render: null // Uses original Golden Master card renderer
  },

  /* ---------- DARK MODE (4 PICKS) ---------- */
  {
    id: 'matte_obsidian',
    name: 'Matte Obsidian',
    group: 'Dark',
    isDark: true,
    fourColorPalette: 'dark',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#f8fafc', '#ef233c', !!opts.fourColor, 'dark');
      const g = nextUid('mobs');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#17191f"/><stop offset="100%" stop-color="#090a0d"/>
          </linearGradient>
        </defs>
        <rect width="80" height="116" fill="url(#${g})"/>
        <rect x="1.2" y="1.2" width="77.6" height="113.6" rx="6" fill="none" stroke="#3b404c" stroke-width="1.4"/>
        ${cornerIndex(rank, suit, ink, { x: 13, y: 19 })}
        ${special?.is8 ? '' : `${suitPath(suit, 40, 59.3, 34, '#000000', 'opacity="0.55"')}${suitPath(suit, 40, 58, 34, ink)}`}
        ${specialOverlaySVG(special, 40, true)}
      </svg>`;
    }
  },
  {
    id: 'dark_ledger',
    name: 'Dark Ledger Rail',
    group: 'Dark',
    isDark: true,
    fourColorPalette: 'dark',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#ffffff', '#ff2442', !!opts.fourColor, 'dark');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <rect width="80" height="116" fill="#08090c"/>
        <rect x="0" y="0" width="23" height="116" fill="#15171f"/>
        <line x1="23" y1="0" x2="23" y2="116" stroke="${ink}" stroke-width="1.2" stroke-opacity="0.7"/>
        <text x="11.5" y="21" text-anchor="middle" fill="${ink}" font-family="system-ui, sans-serif" font-size="${rank === '10' ? 13 : 16}" font-weight="900" letter-spacing="${rank === '10' ? '-1' : '0'}">${rank}</text>
        ${suitPath(suit, 11.5, 31, 11.5, ink)}
        <circle cx="11.5" cy="58" r="1.4" fill="${ink}" opacity="0.35"/>
        <text x="11.5" y="102" text-anchor="middle" fill="${ink}" opacity="0.6" font-family="system-ui, sans-serif" font-size="10" font-weight="800">${rank}</text>
        ${special?.is8 ? '' : suitPath(suit, 51.5, 58, 36, ink)}
        ${specialOverlaySVG(special, 51.5, true)}
        <rect x="1.2" y="1.2" width="77.6" height="113.6" rx="6" fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="1.3"/>
      </svg>`;
    }
  },
  {
    id: 'neon_wireframe',
    name: 'Neon Wireframe',
    group: 'Dark',
    isDark: true,
    fourColorPalette: 'dark',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#ffffff', '#ff2442', !!opts.fourColor, 'dark');
      const f = nextUid('nwf');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <filter id="${f}" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.1" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <rect width="80" height="116" fill="#050508"/>
        <rect x="2.2" y="2.2" width="75.6" height="111.6" rx="5.5" fill="none" stroke="${ink}" stroke-width="1.4" filter="url(#${f})" opacity="0.9"/>
        <rect x="5.5" y="5.5" width="69" height="105" rx="3.8" fill="none" stroke="${ink}" stroke-width="0.6" opacity="0.38"/>
        ${cornerIndex(rank, suit, ink, { x: 14, y: 20, set: 'sharp' })}
        ${special?.is8 ? '' : `${suitPath(suit, 40, 58, 36, 'none', `stroke="${ink}" stroke-width="5.5" filter="url(#${f})"`, 'sharp')}${suitPath(suit, 40, 58, 22, ink, 'opacity="0.2"', 'sharp')}`}
        ${specialOverlaySVG(special, 40, true)}
      </svg>`;
    }
  },
  {
    id: 'noir_spotlight',
    name: 'Noir Spotlight',
    group: 'Dark',
    isDark: true,
    fourColorPalette: 'dark',
    render(rank, suit, special, opts = {}) {
      const fc = !!opts.fourColor;
      const red = isRed(suit);
      const ink = suitInk(suit, '#ffffff', '#ff2442', fc, 'dark');
      const beam = fc ? ink : (red ? '#ef233c' : '#ffffff');
      const borderStroke = fc ? ink : (red ? 'rgba(239,35,60,0.55)' : 'rgba(255,255,255,0.34)');
      const borderOp = fc ? ' stroke-opacity="0.52"' : '';
      const g = nextUid('nsg');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${g}" x1="0" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stop-color="${beam}" stop-opacity="0.34"/>
            <stop offset="55%" stop-color="${beam}" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="${beam}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect width="80" height="116" fill="#040406"/>
        <polygon points="-6,-6 32,-6 88,108 14,122" fill="url(#${g})"/>
        <ellipse cx="44" cy="84" rx="22" ry="5.5" fill="#000000" opacity="0.85"/>
        <ellipse cx="40" cy="84" rx="18" ry="3.5" fill="${beam}" opacity="0.18"/>
        ${special?.is8 ? '' : `${suitPath(suit, 46, 65, 38, '#000000', 'opacity="0.85"')}${suitPath(suit, 40, 57, 38, ink)}`}
        ${cornerIndex(rank, suit, ink, { x: 13.5, y: 19.5, font: 'Georgia, serif', weight: 900 })}
        ${specialOverlaySVG(special, 40, true)}
        <rect x="1.2" y="1.2" width="77.6" height="113.6" rx="6" fill="none" stroke="${borderStroke}"${borderOp} stroke-width="1.4"/>
      </svg>`;
    }
  },

  /* ---------- LIGHT & COLORED (9 PICKS) ---------- */
  {
    id: 'matte_alabaster',
    name: 'Matte Alabaster',
    group: 'Light',
    isDark: false,
    fourColorPalette: 'light',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#111318', '#d90429', !!opts.fourColor, 'light');
      const g = nextUid('mal');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#f1ede3"/>
          </linearGradient>
        </defs>
        <rect width="80" height="116" fill="url(#${g})"/>
        <rect x="1.2" y="1.2" width="77.6" height="113.6" rx="6" fill="none" stroke="#c8c2b4" stroke-width="1.4"/>
        ${cornerIndex(rank, suit, ink, { x: 13, y: 19 })}
        ${special?.is8 ? '' : `${suitPath(suit, 40, 59.4, 34, '#000000', 'opacity="0.12"')}${suitPath(suit, 40, 58, 34, ink)}`}
        ${specialOverlaySVG(special, 40, false)}
      </svg>`;
    }
  },
  {
    id: 'light_ledger',
    name: 'Light Ledger Rail',
    group: 'Light',
    isDark: false,
    fourColorPalette: 'light',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#111318', '#d90429', !!opts.fourColor, 'light');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <rect width="80" height="116" fill="#fbfaf6"/>
        <rect x="0" y="0" width="23" height="116" fill="#ebe7dc"/>
        <line x1="23" y1="0" x2="23" y2="116" stroke="${ink}" stroke-width="1.2" stroke-opacity="0.45"/>
        <text x="11.5" y="21" text-anchor="middle" fill="${ink}" font-family="system-ui, sans-serif" font-size="${rank === '10' ? 13 : 16}" font-weight="900" letter-spacing="${rank === '10' ? '-1' : '0'}">${rank}</text>
        ${suitPath(suit, 11.5, 31, 11.5, ink)}
        <circle cx="11.5" cy="58" r="1.4" fill="${ink}" opacity="0.28"/>
        <text x="11.5" y="102" text-anchor="middle" fill="${ink}" opacity="0.55" font-family="system-ui, sans-serif" font-size="10" font-weight="800">${rank}</text>
        ${special?.is8 ? '' : suitPath(suit, 51.5, 58, 36, ink)}
        ${specialOverlaySVG(special, 51.5, false)}
        <rect x="1.2" y="1.2" width="77.6" height="113.6" rx="6" fill="none" stroke="#b9b3a4" stroke-width="1.3"/>
      </svg>`;
    }
  },
  {
    id: 'warm_linen',
    name: 'Warm Cream Linen',
    group: 'Light',
    isDark: false,
    fourColorPalette: 'linen',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#18181b', '#c8102e', !!opts.fourColor, 'linen');
      const pat = nextUid('wcl');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <pattern id="${pat}" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" fill="#f7f1e3"/>
            <path d="M0 2 H4 M2 0 V4" stroke="#b09f7d" stroke-opacity="0.16" stroke-width="0.6"/>
          </pattern>
        </defs>
        <rect width="80" height="116" fill="url(#${pat})"/>
        <rect x="1.2" y="1.2" width="77.6" height="113.6" rx="6" fill="none" stroke="#c7bba4" stroke-width="1.4"/>
        ${cornerIndex(rank, suit, ink, { x: 13.5, y: 19.5, font: 'Georgia, serif', weight: 700 })}
        ${special?.is8 ? '' : suitPath(suit, 40, 58, 34, ink)}
        ${specialOverlaySVG(special, 40, false)}
      </svg>`;
    }
  },
  {
    id: 'emerald_vault',
    name: 'Emerald Vault',
    group: 'Colored',
    isDark: true,
    fourColorPalette: 'emerald',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#fef9e7', '#ff5268', !!opts.fourColor, 'emerald');
      const g = nextUid('emv');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#114b38"/><stop offset="100%" stop-color="#062218"/>
          </linearGradient>
        </defs>
        <rect width="80" height="116" fill="url(#${g})"/>
        <rect x="1.3" y="1.3" width="77.4" height="113.4" rx="6" fill="none" stroke="#d4af37" stroke-width="1.5"/>
        <rect x="4.8" y="4.8" width="70.4" height="106.4" rx="3.8" fill="none" stroke="#d4af37" stroke-width="0.7" stroke-opacity="0.5"/>
        <polygon points="40,32 59,58 40,84 21,58" fill="#062218" fill-opacity="0.55" stroke="#d4af37" stroke-width="1"/>
        ${cornerIndex(rank, suit, ink, { x: 13.5, y: 19.5, font: 'Georgia, serif', weight: 800 })}
        ${special?.is8 ? '' : suitPath(suit, 40, 58, 27, ink)}
        ${specialOverlaySVG(special, 40, true)}
      </svg>`;
    }
  },
  {
    id: 'royal_sapphire',
    name: 'Royal Sapphire',
    group: 'Colored',
    isDark: true,
    fourColorPalette: 'sapphire',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#ffffff', '#ff3b57', !!opts.fourColor, 'sapphire');
      const g = nextUid('rsd');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#173874"/><stop offset="100%" stop-color="#091838"/>
          </linearGradient>
        </defs>
        <rect width="80" height="116" fill="url(#${g})"/>
        <rect x="1.3" y="1.3" width="77.4" height="113.4" rx="6" fill="none" stroke="#93c5fd" stroke-width="1.4" stroke-opacity="0.7"/>
        <path d="M25 6.5 H65 V11.5 H73.5 V24 M73.5 92 V104.5 H65 V109.5 H55 M55 109.5 H15 V104.5 H6.5 V92 M6.5 24 V11.5 H15 V6.5" fill="none" stroke="#f5c542" stroke-width="0.9" opacity="0.7"/>
        <circle cx="40" cy="58" r="21" fill="#081530" fill-opacity="0.55" stroke="#f5c542" stroke-width="0.9" stroke-opacity="0.65"/>
        ${cornerIndex(rank, suit, ink, { x: 13.5, y: 19.5, font: 'Georgia, serif', weight: 800 })}
        ${special?.is8 ? '' : suitPath(suit, 40, 58, 29, ink)}
        ${specialOverlaySVG(special, 40, true)}
      </svg>`;
    }
  },
  {
    id: 'imperial_burgundy',
    name: 'Imperial Burgundy',
    group: 'Colored',
    isDark: true,
    fourColorPalette: 'burgundy',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#fff7ed', '#fbbf24', !!opts.fourColor, 'burgundy');
      const g = nextUid('ibg');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <radialGradient id="${g}" cx="50%" cy="45%" r="68%">
            <stop offset="0%" stop-color="#6b1529"/><stop offset="100%" stop-color="#29060e"/>
          </radialGradient>
        </defs>
        <rect width="80" height="116" fill="url(#${g})"/>
        <rect x="1.3" y="1.3" width="77.4" height="113.4" rx="6" fill="none" stroke="#f5c542" stroke-width="1.5" stroke-opacity="0.8"/>
        <rect x="5" y="5" width="70" height="106" rx="3.8" fill="none" stroke="#fda4af" stroke-width="0.6" stroke-opacity="0.35"/>
        ${cornerIndex(rank, suit, ink, { x: 13.5, y: 19.5, font: 'Georgia, serif', weight: 800 })}
        ${special?.is8 ? '' : suitPath(suit, 40, 58, 35, ink)}
        ${specialOverlaySVG(special, 40, true)}
      </svg>`;
    }
  },
  {
    id: 'four_color_light',
    name: 'Four-Color Pro',
    group: 'Colored',
    isDark: false,
    alwaysFourColor: true,
    fourColorPalette: 'light',
    render(rank, suit, special) {
      const colors = { S: '#111827', H: '#dc143c', D: '#1d4ed8', C: '#059669' };
      const ink = colors[suit];
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <rect width="80" height="116" fill="#fbfcfd"/>
        <rect x="1.3" y="1.3" width="77.4" height="113.4" rx="6" fill="none" stroke="${ink}" stroke-width="1.5" stroke-opacity="0.5"/>
        <rect x="4.5" y="4.5" width="71" height="107" rx="4" fill="none" stroke="${ink}" stroke-width="0.7" stroke-opacity="0.22"/>
        ${cornerIndex(rank, suit, ink, { x: 13.5, y: 19.5 })}
        ${special?.is8 ? '' : suitPath(suit, 40, 58, 36, ink)}
        ${specialOverlaySVG(special, 40, false)}
      </svg>`;
    }
  },
  {
    id: 'four_color_ledger',
    name: 'Four-Color Rail',
    group: 'Colored',
    isDark: false,
    alwaysFourColor: true,
    fourColorPalette: 'light',
    render(rank, suit, special) {
      const colors = { S: '#111827', H: '#dc143c', D: '#1d4ed8', C: '#047857' };
      const ink = colors[suit];
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <rect width="80" height="116" fill="#faf9f6"/>
        <rect x="0" y="0" width="23" height="116" fill="${ink}"/>
        <text x="11.5" y="21" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="${rank === '10' ? 13 : 16}" font-weight="900" letter-spacing="${rank === '10' ? '-1' : '0'}">${rank}</text>
        ${suitPath(suit, 11.5, 31, 11.5, '#ffffff')}
        <circle cx="11.5" cy="58" r="1.4" fill="#ffffff" opacity="0.45"/>
        <text x="11.5" y="102" text-anchor="middle" fill="#ffffff" opacity="0.82" font-family="system-ui, sans-serif" font-size="10" font-weight="800">${rank}</text>
        ${special?.is8 ? '' : suitPath(suit, 51.5, 58, 36, ink)}
        ${specialOverlaySVG(special, 51.5, false)}
        <rect x="1.2" y="1.2" width="77.6" height="113.6" rx="6" fill="none" stroke="#cbd5e1" stroke-width="1.3"/>
      </svg>`;
    }
  },
  {
    id: 'cyber_wireframe',
    name: 'Cyber Wireframe',
    group: 'Colored',
    isDark: true,
    fourColorPalette: 'cyber',
    render(rank, suit, special, opts = {}) {
      const ink = suitInk(suit, '#00e5ff', '#ff2a85', !!opts.fourColor, 'cyber');
      const f = nextUid('cnwf');
      return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
        <defs>
          <filter id="${f}" x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2.2" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <rect width="80" height="116" fill="#070a1c"/>
        <rect x="2.2" y="2.2" width="75.6" height="111.6" rx="5.5" fill="none" stroke="${ink}" stroke-width="1.5" filter="url(#${f})"/>
        <rect x="5.5" y="5.5" width="69" height="105" rx="3.8" fill="none" stroke="${ink}" stroke-width="0.6" opacity="0.4"/>
        ${cornerIndex(rank, suit, ink, { x: 14, y: 20, set: 'sharp' })}
        ${special?.is8 ? '' : `${suitPath(suit, 40, 58, 36, 'none', `stroke="${ink}" stroke-width="5.5" filter="url(#${f})"`, 'sharp')}${suitPath(suit, 40, 58, 22, ink, 'opacity="0.22"', 'sharp')}`}
        ${specialOverlaySVG(special, 40, true)}
      </svg>`;
    }
  },

  /* ---------- 1865 FULL-ART WOODBLOCK SALOON (4 PICKS) ---------- */
  {
    id: 'faro_classic',
    name: '1865 Faro Classic',
    group: 'Woodblock',
    isDark: false,
    fourColorPalette: 'faro',
    render(rank, suit, special, opts = {}) {
      return renderFaroCard(rank, suit, special, {
        filter: 'none',
        blackInk: '#251e18',
        redInk: '#d63b2d',
        fourColorPalette: 'faro',
        border: 'rgba(145,132,108,0.55)'
      }, opts);
    }
  },
  {
    id: 'faro_faded',
    name: 'Sun-Faded Saloon',
    group: 'Woodblock',
    isDark: false,
    fourColorPalette: 'faro_faded',
    render(rank, suit, special, opts = {}) {
      return renderFaroCard(rank, suit, special, {
        filter: 'saturate(0.68) contrast(0.92) brightness(1.03) sepia(0.1)',
        faded: true,
        blackInk: '#3d342b',
        redInk: '#bf4c3f',
        fourColorPalette: 'faro_faded',
        border: 'rgba(160,148,125,0.55)'
      }, opts);
    }
  },
  {
    id: 'faro_ledger',
    name: 'Woodblock Rail',
    group: 'Woodblock',
    isDark: false,
    fourColorPalette: 'faro',
    render(rank, suit, special, opts = {}) {
      return renderFaroCard(rank, suit, special, {
        filter: 'sepia(0.08)',
        ledgerRail: true,
        blackInk: '#251e18',
        redInk: '#d2382a',
        fourColorPalette: 'faro',
        border: 'rgba(130,115,92,0.6)'
      }, opts);
    }
  },
  {
    id: 'faro_proof',
    name: 'Woodblock Proof',
    group: 'Woodblock',
    isDark: false,
    fourColorPalette: 'faro_proof',
    render(rank, suit, special, opts = {}) {
      return renderFaroCard(rank, suit, special, {
        filter: 'contrast(1.12) saturate(1.14)',
        proof: true,
        blackInk: '#1c1611',
        redInk: '#db2f22',
        fourColorPalette: 'faro_proof',
        border: 'rgba(65,54,42,0.65)'
      }, opts);
    }
  }
];

export function getCardFront(id) {
  return CARD_FRONTS.find(f => f.id === id) || CARD_FRONTS[0];
}

function fourColorStripOverlay(front) {
  const pal = FOUR_COLOR_PALETTES[front?.fourColorPalette || (front?.isDark ? 'dark' : 'light')] || FOUR_COLOR_PALETTES.light;
  const pillBg = front?.isDark ? 'rgba(5,7,12,0.82)' : 'rgba(255,253,248,0.9)';
  const pillStroke = front?.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.18)';
  const suits = ['S', 'H', 'D', 'C'];
  const xs = [19, 33, 47, 61];
  return `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none" style="pointer-events:none;">
    <rect x="8" y="92" width="64" height="17" rx="5" fill="${pillBg}" stroke="${pillStroke}" stroke-width="0.9"/>
    ${suits.map((s, i) => suitPath(s, xs[i], 100.5, 10.5, pal[s])).join('')}
  </svg>`;
}

export function renderFrontPreview(front, opts = {}) {
  const show4c = !!(opts.fourColor || front?.alwaysFourColor);
  const previewSuit = show4c ? 'D' : 'S';
  let baseHtml;
  if (!front || !front.render) {
    const pal = FOUR_COLOR_PALETTES.light;
    const ink = show4c ? pal.D : '#111318';
    baseHtml = `<svg class="cf-svg" viewBox="0 0 80 116" preserveAspectRatio="none">
      <rect width="80" height="116" fill="#faf7f0"/>
      <rect x="1.2" y="1.2" width="77.6" height="113.6" rx="6" fill="none" stroke="#0d0d11" stroke-width="1.6"/>
      ${cornerIndex('A', previewSuit, ink, { x: 13, y: 19, mirror: false })}
      ${suitPath(previewSuit, 40, 56, 32, ink, 'opacity="0.9"')}
    </svg>`;
  } else {
    baseHtml = front.render('A', previewSuit, null, { fourColor: show4c });
  }
  return show4c ? `${baseHtml}${fourColorStripOverlay(front)}` : baseHtml;
}
