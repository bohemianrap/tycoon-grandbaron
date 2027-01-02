import {
  SUITS, DIFF_DESC, ROLE_META, HOUSE_RULES, DEFAULT_HOUSE_RULES, THEMES, FELT_COLORS, BGM_TRACKS,
  LADDER_TIERS, SECRET_TIER_11, LADDER_ACTS, AI_STYLE_META, CARD_BACKS, ACHIEVEMENTS,
  migrateBgmId, normalizePlayerCount, getHouseRuleById, sanitizeHouseRules, getHouseRuleConflicts, toggleHouseRule,
  getActiveHouseRules, formatHouseRulesSummary,
  getLevelInfo, getLadderTierInfo, makePixelAvatar, getBackSVG, getTierCardBack, getAchievementById
} from './config.js';
import { cardStr, is3S, is3D, analyzeCombo, canBeat, getLegalMoves, isFoulFinish, SUIT_SYM } from './rules.js';
import { sfx, music } from './audio.js';
import { CARD_FRONTS, getCardFront, renderFrontPreview } from './cardFronts.js';
import {
  AVATAR_MODES, PLAYER_CHARACTERS, EXPRESSIONS, OUTFIT_PALETTES, HAIR_PALETTES, BG_DESIGNS, BG_COLORS, FRAMES,
  isAvatarItemUnlocked, getCharacterById, getAvatarSummaryLabel, sanitizeAvatar, randomizeAvatar, renderPlayerAvatar
} from './avatar.js';
import { validatePlayerName } from './nameFilter.js';
import {
  settings, state, persistSettings,
  isFounderActive, isFounderXpBoostActive, isFeltUnlocked, isBgmUnlocked,
  isExpertUnlocked, isCardBackUnlocked, getEquippedBadge, getPlayerAvatar, schedule, hasLiveState
} from './state.js';

/* ==================== NULL-SAFE DOM HELPERS ==================== */
export const $ = (id) => document.getElementById(id);
export const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

let moneyTimer = null;
let revBannerTimer = null;
let toastTimer = null;

/* ==================== OVERLAYS, BANNERS & MODALS ==================== */
export function showToast(msg, ms = 1400) {
  const el = $('mini-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

export function showRevolutionBanner(onRev) {
  const bn = $('revolution-banner'), st = $('rev-banner-strip');
  const ti = $('rev-banner-title'), su = $('rev-banner-sub');
  if (!bn || !st || !ti || !su) return;
  st.style.background = onRev ? 'linear-gradient(135deg,#00e5ff,#0369a1)' : 'linear-gradient(135deg,#fde047,#b45309)';
  st.style.color = onRev ? '#03131d' : '#140c00';
  ti.textContent = onRev ? 'REVOLUTION!' : 'COUNTER-REVOLUTION!';
  su.textContent = onRev ? 'RANKS REVERSED: 2 → A → K ... → 3' : 'RANKS RESTORED: 3 → 4 → ... → A → 2';
  bn.classList.remove('show');
  void bn.offsetWidth;
  bn.classList.add('show');
  clearTimeout(revBannerTimer);
  revBannerTimer = setTimeout(() => bn.classList.remove('show'), 2000);
}

export function setRevolution(onRev) {
  state.isRev = onRev;
  document.body.classList.toggle('revolution', onRev);
}

const activeReactionBubbles = new Map();

function getActiveReactionExpr(pid) {
  const entry = state.reactionExprs && state.reactionExprs[pid];
  if (entry && entry.until > Date.now()) return entry.expr;
  return null;
}

export function showSpeech(pid, text) {
  const prev = activeReactionBubbles.get(pid);
  if (prev && prev.timer) { clearTimeout(prev.timer); activeReactionBubbles.delete(pid); }
  document.querySelectorAll(`.sp-${pid}`).forEach(el => {
    el.classList.remove('reaction', 'founder-bubble');
    el.textContent = text;
    el.classList.add('show');
    schedule(() => {
      if (!activeReactionBubbles.has(pid)) el.classList.remove('show');
    }, 1100);
  });
}

export function showReactionBubble(pid, emoji, label, durationMs = 2600, opts = {}) {
  const prev = activeReactionBubbles.get(pid);
  if (prev && prev.timer) clearTimeout(prev.timer);
  const isFounder = !!opts.isFounder;
  const text = `${emoji} ${label}`;
  const until = Date.now() + durationMs;
  const apply = () => {
    document.querySelectorAll(`.sp-${pid}`).forEach(el => {
      el.textContent = text;
      el.classList.add('reaction', 'show');
      el.classList.toggle('founder-bubble', isFounder);
    });
  };
  apply();
  const timer = setTimeout(() => {
    const cur = activeReactionBubbles.get(pid);
    if (cur && cur.timer === timer) {
      activeReactionBubbles.delete(pid);
      document.querySelectorAll(`.sp-${pid}`).forEach(el => {
        el.classList.remove('show', 'reaction', 'founder-bubble');
      });
    }
  }, durationMs);
  activeReactionBubbles.set(pid, { text, until, timer, isFounder });
}

function syncActiveReactionBubbles() {
  const now = Date.now();
  for (const [pid, item] of activeReactionBubbles.entries()) {
    if (item.until <= now) {
      activeReactionBubbles.delete(pid);
      continue;
    }
    document.querySelectorAll(`.sp-${pid}`).forEach(el => {
      el.textContent = item.text;
      el.classList.add('reaction', 'show');
      el.classList.toggle('founder-bubble', !!item.isFounder);
    });
  }
}

export function spawnMoneyWave() {
  const layer = $('money-burst-layer');
  if (!layer) return;
  for (let i = 0; i < 16; i++) {
    const isBill = i % 2 === 0;
    const p = document.createElement('div');
    p.className = `money-particle ${isBill ? 'money-bill' : 'money-coin'}`;
    p.textContent = isBill ? '$' : '♛';
    const a = Math.random() * Math.PI * 2;
    const d = 160 + Math.random() * 240;
    p.style.setProperty('--tx', `${Math.round(Math.cos(a) * d)}px`);
    p.style.setProperty('--ty', `${Math.round(Math.sin(a) * d)}px`);
    p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 720)}deg`);
    p.style.setProperty('--dur', `${(1.35 + Math.random() * 0.7).toFixed(2)}s`);
    layer.appendChild(p);
    setTimeout(() => { try { p.remove(); } catch {} }, 2200);
  }
}

export function startMoneyFountain() {
  stopMoneyFountain();
  spawnMoneyWave();
  moneyTimer = setInterval(spawnMoneyWave, 650);
}

export function stopMoneyFountain() {
  if (moneyTimer) { clearInterval(moneyTimer); moneyTimer = null; }
  const l = $('money-burst-layer');
  if (l) l.innerHTML = '';
  const c = $('standings-card');
  if (c) c.classList.remove('victory-glow');
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const DISMISSIBLE_MODALS = new Set([
  'modal-ladder', 'modal-rules', 'modal-ledger',
  'modal-theme', 'modal-back', 'modal-names', 'modal-last',
  'modal-private-room', 'modal-hr-info', 'modal-founder'
]);
let navDepth = 0;
let suppressNextPop = 0;

export function navInit() {
  try {
    navDepth = 0;
    history.replaceState({ tycoonNav: 'home', depth: 0 }, '');
  } catch {}
}

export function navPush(kind, meta = {}) {
  try {
    navDepth++;
    history.pushState({ tycoonNav: kind, depth: navDepth, ...meta }, '');
  } catch {}
}

export function navReplace(kind, meta = {}) {
  try {
    if (navDepth === 0) navPush(kind, meta);
    else history.replaceState({ tycoonNav: kind, depth: navDepth, ...meta }, '');
  } catch {}
}

export function navPopIf(predicate) {
  try {
    const st = history.state;
    if (st && navDepth > 0 && predicate(st)) {
      navDepth = Math.max(0, navDepth - 1);
      suppressNextPop++;
      history.back();
    }
  } catch {}
}

export function navConsumeSuppressedPop() {
  if (suppressNextPop > 0) {
    suppressNextPop--;
    return true;
  }
  return false;
}

export function navSyncDepthFromState(st) {
  navDepth = (st && typeof st.depth === 'number') ? Math.max(0, st.depth) : 0;
}

export function getOpenDismissibleModals() {
  return Array.from(document.querySelectorAll('.lux-modal.open'))
    .map(el => el.id)
    .filter(id => DISMISSIBLE_MODALS.has(id));
}

export function openModal(id, opts = {}) {
  const m = $(id);
  if (!m) return;
  const wasOpen = m.classList.contains('open');
  m.classList.add('open');
  if (!wasOpen && !opts.skipNav && DISMISSIBLE_MODALS.has(id)) {
    if (opts.replaceNav) navReplace('modal', { modalId: id });
    else navPush('modal', { modalId: id });
  }
}

export function closeModal(id, opts = {}) {
  const m = $(id);
  if (!m) return;
  const wasOpen = m.classList.contains('open');
  m.classList.remove('open');
  if (wasOpen && !opts.fromPop && !opts.skipNav && DISMISSIBLE_MODALS.has(id)) {
    navPopIf(st => st.tycoonNav === 'modal' && st.modalId === id);
  }
}

export function closeAllModals() {
  document.querySelectorAll('.lux-modal').forEach(m => m.classList.remove('open'));
}

export function checkLiveState() {
  const rw = $('resume-wrap');
  if (rw) rw.style.display = hasLiveState() ? 'flex' : 'none';
}

const DIFF_SHORT = { easy: 'Easy', medium: 'Medium', hard: 'Hard', super: 'Super', expert: 'Expert' };

export function renderHomeSummaries() {
  const playMeta = $('home-play-meta');
  if (playMeta) {
    const pc = normalizePlayerCount(settings.playerCount);
    const dLabel = DIFF_SHORT[state.difficulty] || 'Medium';
    const tr = [1, 3, 5].includes(Number(settings.totalRounds)) ? Number(settings.totalRounds) : 3;
    const rLabel = tr === 1 ? '1 Round' : `Bo${tr}`;
    const activeMods = getActiveHouseRules(settings.houseRules);
    const modTag = activeMods.length > 0 ? ` • ${activeMods.length} Mod${activeMods.length > 1 ? 's' : ''}` : '';
    playMeta.textContent = `${pc}P • ${dLabel} • ${rLabel}${modTag}`;
  }
  const ladderMeta = $('home-ladder-meta');
  if (ladderMeta) {
    const lad = settings.ladder || {};
    const cleared = Array.isArray(lad.clearedTiers) ? lad.clearedTiers : [];
    const mainCleared = cleared.filter(t => t <= 10).length;
    if (lad.apexCrown) ladderMeta.textContent = '👑 Apex Crown';
    else if (lad.tier11Unlocked) ladderMeta.textContent = '10/10 • Secret T11';
    else ladderMeta.textContent = `${mainCleared}/10 Cleared`;
  }
  const optMeta = $('home-options-meta');
  if (optMeta) {
    const theme = THEMES.find(t => t.id === settings.theme) || THEMES[0];
    optMeta.textContent = theme.name;
  }
}

export function renderPlayerAvatarSlots() {
  const av = getPlayerAvatar();
  const homeCharAv = $('home-char-btn-avatar');
  if (homeCharAv) homeCharAv.innerHTML = renderPlayerAvatar(av, 52);
  const homeCharMeta = $('home-char-meta');
  if (homeCharMeta) homeCharMeta.textContent = `${getAvatarSummaryLabel(av)} • ${PLAYER_CHARACTERS.length} Cast`;
  const playAv = $('play-avatar-preview');
  if (playAv) playAv.innerHTML = renderPlayerAvatar(av, 38);
  const optAv = $('opt-preview-avatar');
  if (optAv) optAv.innerHTML = renderPlayerAvatar(av, 58);
  const prAv = $('pr-entry-avatar');
  if (prAv) prAv.innerHTML = renderPlayerAvatar(av, 50);
  const prName = $('pr-entry-name');
  if (prName) prName.textContent = settings.names?.[0] || 'YOU';
  const pAv = $('p-avatar');
  if (pAv) {
    const me = state.players[0];
    const roleKey = me ? (me.fouled ? 'foul' : (me.bankrupt ? 'bankrupt' : (me.finished ? me.roundRole : state.prevRoles[0]))) : 'commoner';
    const rxExpr = getActiveReactionExpr(0);
    const liveExpr = rxExpr || ((roleKey === 'bankrupt' || roleKey === 'foul') ? 'sweat' : ((state.isRev !== !!state.is11Back) ? 'fierce' : null));
    pAv.innerHTML = renderPlayerAvatar(av, 34, { role: roleKey, overrideExpr: liveExpr });
    pAv.classList.toggle('role-tycoon-glow', roleKey === 'tycoon');
    pAv.classList.toggle('role-bankrupt-glow', roleKey === 'bankrupt' || roleKey === 'foul');
  }
}

export function renderOptionsPreview() {
  const avEl = $('opt-preview-avatar');
  const frontEl = $('opt-preview-front');
  const backEl = $('opt-preview-back');
  const sumEl = $('opt-preview-summary');
  const av = getPlayerAvatar();
  const curFront = getCardFront(settings.cardFront);
  const curBack = CARD_BACKS.find(b => b.id === settings.cardBack) || CARD_BACKS[0];
  const curTheme = THEMES.find(t => t.id === settings.theme) || THEMES[0];
  const curFelt = FELT_COLORS.find(f => f.id === settings.felt) || FELT_COLORS[0];
  const curBgm = BGM_TRACKS.find(b => b.id === settings.bgm) || BGM_TRACKS[0];
  const use4c = !!settings.fourColor;
  if (avEl) avEl.innerHTML = renderPlayerAvatar(av, 58);
  if (frontEl) frontEl.innerHTML = renderFrontPreview(curFront, { fourColor: use4c });
  if (backEl) backEl.innerHTML = getBackSVG(curBack.id);
  if (sumEl) {
    sumEl.innerHTML = [
      `Avatar: ${getAvatarSummaryLabel(av)}`,
      `Theme: ${curTheme.name}`,
      `Felt: ${curFelt.name}`,
      `Front: ${curFront.name}${use4c && !curFront.alwaysFourColor ? ' (4-Color)' : ''}`,
      `Back: ${curBack.name}`,
      `♪ ${curBgm.name}`
    ].map(t => `<span class="opt-chip">${t}</span>`).join('');
  }
}

export function setTitleView(viewName, opts = {}) {
  const valid = viewName === 'play' || viewName === 'options' ? viewName : 'home';
  const screen = $('title-screen');
  const prev = screen ? (screen.getAttribute('data-title-view') || 'home') : 'home';
  if (screen) {
    screen.setAttribute('data-title-view', valid);
    screen.scrollTop = 0;
  }
  ['home', 'play', 'options'].forEach(v => {
    const el = $(`view-${v}`);
    if (el) el.classList.toggle('active', v === valid);
  });
  if (!opts.fromPop && !opts.skipNav && prev !== valid) {
    if (valid === 'home') navPopIf(st => st.tycoonNav === 'view');
    else if (prev === 'home') navPush('view', { view: valid });
    else navReplace('view', { view: valid });
  }
  renderHomeSummaries();
  renderPlayerAvatarSlots();
  if (valid === 'options') {
    if (prev !== 'options' || !studioDraft) initCharacterStudioDraft();
    renderOptionsPreview();
    renderCharacterStudioUI();
  }
}

export function setOptionsTab(tabName) {
  const valid = ['character', 'cards', 'table', 'audio'].includes(tabName) ? tabName : 'character';
  document.querySelectorAll('.opt-tab').forEach(btn => {
    const isAct = btn.dataset.optTab === valid;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
  });
  ['character', 'cards', 'table', 'audio'].forEach(t => {
    const pane = $(`opt-pane-${t}`);
    if (pane) pane.classList.toggle('active', t === valid);
  });
  if (valid === 'character') renderCharacterStudioUI();
}

/* ==================== CARD & TABLE RENDERING ==================== */
export function renderCard(c, o = {}) {
  const cls = ['p-card'];
  if (o.center) cls.push('center-card');
  if (o.miniRadial) cls.push('mini-radial');
  if (o.selected) cls.push('selected');
  if (o.dimmed) cls.push('dimmed');
  if (o.playableRim) cls.push('playable-rim');
  if (o.hint) cls.push('hint-glow');
  if (o.jokerSparkle) cls.push('joker-sparkle');
  const useSp = settings.specialArt !== false;
  const split = o.selected
    ? (o.canAddMore
      ? `<div class="sel-split-top" data-zone="add">+1</div><div class="sel-split-bot" data-zone="rem">-1</div>`
      : `<div class="sel-split-bot full-height" data-zone="rem">-1</div>`)
    : '';
  if (c.isJoker) {
    const ac = c.jVar === 0 ? '#ff2a85' : '#00e5ff';
    const bg = c.jVar === 0 ? '#1d0726' : '#091129';
    return `<div class="${cls.join(' ')}" data-uid="${c.uid}" style="background:${bg};border-color:${ac};"><div class="card-corner-idx" style="color:${ac};"><span class="rk" style="font-size:10px;">JK</span><span class="st">★</span></div><svg viewBox="0 0 80 116" width="100%" height="100%"><polygon points="40,16 66,58 40,100 14,58" fill="${ac}" opacity="0.2" stroke="${ac}" stroke-width="2"/><circle cx="40" cy="54" r="16" fill="#faf7f0" stroke="#000" stroke-width="2"/><path d="M28 50 L36 53 L30 56Z M52 50 L44 53 L50 56Z" fill="#0d0d11"/><path d="M31 61 Q40 69 49 61" fill="none" stroke="${ac}" stroke-width="3" stroke-linecap="round"/><text x="40" y="96" text-anchor="middle" fill="${ac}" font-size="11" font-weight="900">JOKER</text></svg>${split}</div>`;
  }
  const suit = SUITS.find(s => s.key === c.suit);
  const is8 = c.baseVal === 5, is2 = c.baseVal === 12, is3s = is3S(c), is3d = is3D(c);
  const use4c = !!settings.fourColor;
  const front = getCardFront(settings.cardFront);
  if (front && front.render) {
    cls.push('custom-front');
    if (front.isDark) cls.push('front-dark');
    if (useSp) {
      if (is8) cls.push('sp-eight');
      else if (is2) cls.push('sp-two');
      else if (is3s) cls.push('sp-3s');
      else if (is3d) cls.push('sp-3d');
    }
    const sp = useSp ? { is8, is2, is3s, is3d } : null;
    return `<div class="${cls.join(' ')}" data-uid="${c.uid}">${front.render(c.rank, c.suit, sp, { fourColor: use4c })}${split}</div>`;
  }
  if (use4c) {
    if (c.suit === 'H') cls.push('red');
    else if (c.suit === 'D') cls.push('suit-blue');
    else if (c.suit === 'C') cls.push('suit-green');
  } else if (suit.color === 'red') {
    cls.push('red');
  }
  if (useSp) {
    if (is8) cls.push('sp-eight');
    else if (is2) cls.push('sp-two');
    else if (is3s) cls.push('sp-3s');
    else if (is3d) cls.push('sp-3d');
  }
  let art = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:${o.center ? 22 : 28}px;opacity:0.88;pointer-events:none;">${suit.sym}</div>`;
  if (useSp && is8) art = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;"><svg viewBox="0 0 64 64" width="${o.center ? 32 : 42}" height="${o.center ? 32 : 42}"><polygon points="20,4 44,4 60,20 60,44 44,60 20,60 4,44 4,20" fill="#c8102e" stroke="#fff" stroke-width="3"/><text x="32" y="37" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">STOP</text></svg></div>`;
  else if (useSp && is3s) art = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;"><svg viewBox="0 0 64 64" width="${o.center ? 34 : 44}" height="${o.center ? 34 : 44}"><circle cx="32" cy="32" r="20" fill="none" stroke="#00b4d8" stroke-width="2.5"/><path d="M32 6 V16 M32 48 V58 M6 32 H16 M48 32 H58" stroke="#00b4d8" stroke-width="2.5"/><text x="32" y="39" text-anchor="middle" fill="#0d0d11" font-size="22">${suit.sym}</text></svg></div>`;
  return `<div class="${cls.join(' ')}" data-uid="${c.uid}"><div class="card-corner-idx"><span class="${useSp && is2 ? 'rk sp-two-text' : 'rk'}">${c.rank}</span><span class="st">${suit.sym}</span></div>${art}${split}</div>`;
}

function buildMonogramAvatar(p, size) {
  const words = String(p.name || 'AI').trim().split(/\s+/).filter(Boolean);
  const ini = words.length >= 2
    ? (words[0][0] + words[words.length - 1][0]).toUpperCase()
    : (words[0] || 'AI').slice(0, 2).toUpperCase();
  const c = p.color || '#d4af37';
  return `<svg class="px-avatar" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true" style="border-radius:6px;flex-shrink:0;display:block;box-shadow:0 2px 5px rgba(0,0,0,0.55);">
    <rect width="40" height="40" rx="6" fill="#101820"/>
    <polygon points="20,4 36,20 20,36 4,20" fill="${c}" opacity="0.16"/>
    <rect x="1" y="1" width="38" height="38" rx="5.5" fill="none" stroke="${c}" stroke-width="1.6"/>
    <text x="20" y="25" text-anchor="middle" fill="${c}" font-family="Cinzel, Georgia, serif" font-size="14" font-weight="900">${escapeHtml(ini)}</text>
  </svg>`;
}

export function buildSlimVerticalPod(p, totalOpps, arcCls = '') {
  if (!p) return '';
  const isTurn = state.phase === 'play' && state.turnIdx === p.id && !p.finished && !p.bankrupt;
  const rKey = p.fouled ? 'foul' : (p.bankrupt ? 'bankrupt' : (p.finished ? p.roundRole : state.prevRoles[p.id]));
  const rMeta = ROLE_META[rKey] || ROLE_META.commoner;
  const back = getBackSVG(settings.cardBack);
  const n = typeof p.cardCount === 'number' ? p.cardCount : p.hand.length;
  const avSize = totalOpps >= 5 ? 32 : 36;

  let av = '';
  if (p.avatar) {
    let oppExpr = getActiveReactionExpr(p.id);
    if (!oppExpr) {
      if (p.bankrupt || p.fouled) oppExpr = 'sweat';
      else if (p.finished && p.roundRole === 'tycoon') oppExpr = 'grin';
      else if (state.isRev !== !!state.is11Back) oppExpr = 'fierce';
    }
    av = renderPlayerAvatar(p.avatar, avSize, { role: rKey, overrideExpr: oppExpr });
  } else if (p.px) {
    av = makePixelAvatar(p.px, avSize);
  } else {
    av = buildMonogramAvatar(p, avSize);
  }

  const stMeta = p.aiStyle && p.aiStyle !== 'balanced' ? AI_STYLE_META[p.aiStyle] : null;
  let cornerTag = '';
  if (state.online?.active && p.connected === false) {
    cornerTag = `<span class="slim-micro-corner" style="color:#f87171;" title="Offline">!</span>`;
  } else if (state.online?.active && p.isBot) {
    cornerTag = `<span class="slim-micro-corner" style="color:#7dd3fc;" title="Bot AI">AI</span>`;
  } else if (stMeta) {
    cornerTag = `<span class="slim-micro-corner" style="color:${stMeta.color};" title="${stMeta.label}">${stMeta.icon}</span>`;
  }

  let overlayContent = `<span class="slim-count-num" style="--seat-color:${p.color};">${n}</span>`;
  let deckDimmed = false;
  if (p.fouled) {
    deckDimmed = true;
    overlayContent = `<span class="slim-status-stamp role-bankrupt">FOUL</span>`;
  } else if (p.bankrupt) {
    deckDimmed = true;
    overlayContent = `<span class="slim-status-stamp role-bankrupt">BNK</span>`;
  } else if (p.finished) {
    deckDimmed = true;
    overlayContent = `<span class="slim-status-stamp role-tycoon">OUT</span>`;
  } else if (state.passed[p.id]) {
    deckDimmed = true;
    overlayContent = `<span class="slim-status-stamp role-bankrupt">PASS</span>`;
  }

  return `<div class="ai-pod slim-vert ${arcCls} ${isTurn ? 'active-turn' : ''}" style="border-color:${p.color};" title="${escapeHtml(p.name)} — ${rMeta.label} (${n} cards)">
    <div class="speech-toast sp-${p.id}"></div>
    <div class="slim-name">${escapeHtml(p.name)}</div>
    <div class="slim-portrait-wrap">
      ${av}
      <span class="role-letter-badge ${rMeta.cls}" title="${rMeta.label}">${rMeta.letter || 'C'}</span>
      ${cornerTag}
    </div>
    <div class="slim-deck-wrap ${n > 1 && !deckDimmed ? 'has-stack' : ''}">
      <div class="slim-deck-card ${deckDimmed ? 'dimmed' : ''}">${back}</div>
      <div class="slim-count-overlay">${overlayContent}</div>
    </div>
    <div class="slim-score">${p.score}P</div>
  </div>`;
}

export function buildAIPod(p, compact) {
  if (!p) return '';
  const isTurn = state.phase === 'play' && state.turnIdx === p.id && !p.finished && !p.bankrupt;
  const rKey = p.fouled ? 'foul' : (p.bankrupt ? 'bankrupt' : (p.finished ? p.roundRole : state.prevRoles[p.id]));
  const rMeta = ROLE_META[rKey] || ROLE_META.commoner;
  const back = getBackSVG(settings.cardBack);
  const n = typeof p.cardCount === 'number' ? p.cardCount : p.hand.length;
  const cardW = compact ? 16 : 24;
  const cardH = compact ? 23 : 34;
  const maxRowW = compact ? 86 : 162;
  const idealStep = compact ? 8 : 13;
  const step = n > 1 ? Math.min(idealStep, (maxRowW - cardW) / (n - 1)) : 0;
  const ml = n > 1 ? (step - cardW).toFixed(1) : '0';

  let av = '';
  if (p.avatar) {
    let oppExpr = getActiveReactionExpr(p.id);
    if (!oppExpr) {
      if (p.bankrupt || p.fouled) oppExpr = 'sweat';
      else if (p.finished && p.roundRole === 'tycoon') oppExpr = 'grin';
      else if (state.isRev !== !!state.is11Back) oppExpr = 'fierce';
    }
    av = renderPlayerAvatar(p.avatar, compact ? 28 : 38, { role: rKey, overrideExpr: oppExpr });
  } else if (p.px) {
    av = makePixelAvatar(p.px, compact ? 26 : 36);
  }

  const stMeta = p.aiStyle && p.aiStyle !== 'balanced' ? AI_STYLE_META[p.aiStyle] : null;
  const showStylePill = stMeta && !(compact && state.online?.active && p.isBot);
  const stylePill = showStylePill
    ? `<span class="style-mini-pill" style="border-color:${stMeta.color};color:${stMeta.color};" title="${stMeta.label}: ${stMeta.desc}">${stMeta.icon}${compact ? '' : ` ${stMeta.short}`}</span>`
    : '';
  const onlineTag = state.online?.active
    ? (p.isBot
      ? `<span class="opp-mini-tag bot">BOT</span>`
      : (p.connected === false ? `<span class="opp-mini-tag offline">OFF</span>` : ''))
    : '';
  const status = p.fouled ? `<span class="role-badge role-bankrupt">FOUL OUT</span>`
    : p.bankrupt ? `<span class="role-badge role-bankrupt">BANKRUPT</span>`
    : p.finished ? `<span class="role-badge role-tycoon">OUT</span>`
    : (state.passed[p.id] ? `<span class="role-badge role-bankrupt">PASS</span>` : '');
  const roleFont = compact ? '7px' : '8px';
  const roleExtra = compact ? 'padding:1px 3.5px;letter-spacing:0.02em;' : '';
  return `<div class="ai-pod ${isTurn ? 'active-turn' : ''}" style="border-color:${p.color};">
    <div class="speech-toast sp-${p.id}"></div>
    <div style="display:flex;align-items:center;gap:4px;min-width:0;min-height:${compact ? 28 : 38}px;">
      ${av}
      <span style="font-weight:700;font-size:${compact ? 10.5 : 12.5}px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0;">${escapeHtml(p.name)}</span>
      <span style="font-weight:800;font-size:${compact ? 11 : 12}px;color:${p.color};background:rgba(0,0,0,0.6);padding:0 5px;border-radius:4px;flex-shrink:0;">${n}</span>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:3px;min-width:0;">
      <div style="display:flex;align-items:center;gap:2px;min-width:0;overflow:hidden;flex:1;">
        <span class="role-badge ${rMeta.cls}" style="font-size:${roleFont};${roleExtra}flex-shrink:0;">${rMeta.label}</span>
        ${onlineTag}${stylePill}
      </div>
      <span style="font-size:10px;font-weight:700;color:var(--accent-alt);white-space:nowrap;flex-shrink:0;">${p.score}P</span>
    </div>
    ${status ? `<div style="display:flex;justify-content:center;padding-top:2px;">${status}</div>` : `
    <div style="display:flex;justify-content:center;align-items:center;height:${compact ? 26 : 36}px;overflow:hidden;max-width:100%;">
      ${Array.from({ length: n }).map((_, i) => `<div class="card-back-tile" style="width:${cardW}px;height:${cardH}px;margin-left:${i === 0 ? 0 : ml}px;box-shadow:-1px 0 2px rgba(0,0,0,0.65);border:1px solid rgba(255,255,255,0.22);">${back}</div>`).join('')}
    </div>`}
  </div>`;
}

export function layoutPlayerHand() {
  const h = $('player-hand'), w = $('player-hand-wrap');
  if (!h || !w) return;
  const cs = h.querySelectorAll('.p-card'), n = cs.length;
  if (n <= 1) { if (n === 1) cs[0].style.marginLeft = '0px'; return; }
  const cw = window.innerWidth >= 820 ? 80 : 66;
  const aw = Math.max(240, w.clientWidth - 16);
  const ml = Math.round(Math.max(15, Math.min(cw - 6, (aw - cw) / (n - 1))) - cw);
  cs.forEach((el, i) => { el.style.marginLeft = i === 0 ? '0px' : `${ml}px`; });
}

export function updateButtons() {
  const me = state.players[0];
  if (!me) return;
  const onlineLocked = !!(state.online?.active && state.online?.actionPending);
  const isMyTurn = !onlineLocked && state.phase === 'play' && state.turnIdx === 0 && !me.finished && !me.bankrupt;
  const must3D = state.round === 1 && state.isFirstMoveOfRound;
  const hr = state.houseRules || DEFAULT_HOUSE_RULES;
  const effectiveRev = !!(state.isRev !== !!state.is11Back);
  const selCards = me.hand.filter(c => state.selectedUids.has(c.uid));
  const combo = analyzeCombo(selCards, { sequences: !!hr.sequences, tablePlay: state.tablePlay, rev: effectiveRev });
  const canPlay = isMyTurn && combo && (!must3D || combo.cards.some(is3D)) && canBeat(combo, state.tablePlay, effectiveRev, state.suitLock);
  const willFoul = !!(canPlay && selCards.length === me.hand.length && isFoulFinish(combo, effectiveRev, hr));
  const pb = $('btn-play');
  if (pb) {
    pb.disabled = !canPlay;
    pb.classList.toggle('danger', willFoul);
    pb.classList.toggle('gold', !willFoul);
    pb.textContent = onlineLocked
      ? 'SENDING...'
      : willFoul
      ? '⚠ FOUL FINISH'
      : canPlay
      ? (combo.isSingle3S && state.tablePlay?.isPureJoker && state.tablePlay?.count === 1
        ? '3♠ REVERSAL!'
        : combo.isQuad ? (state.isRev ? 'COUNTER-REV!' : 'REVOLUTION!')
        : combo.isEight ? '8-STOP!'
        : (hr.elevenBack && combo.isJack) ? '🔄 11-BACK!'
        : (hr.fiveSkip && combo.isFive) ? `⏭ 5-SKIP${combo.fiveCount > 1 ? ` ×${combo.fiveCount}` : ''}!`
        : `PLAY ${combo.label}`)
      : 'PLAY';
  }
  const bp = $('btn-pass'); if (bp) bp.disabled = !(isMyTurn && state.tablePlay);
  const bh = $('btn-hint'); if (bh) bh.disabled = !isMyTurn;
  const bc = $('btn-clear'); if (bc) bc.disabled = onlineLocked || state.selectedUids.size === 0;
}

let afterHandRenderHook = null;
export function setAfterHandRender(fn) {
  afterHandRenderHook = typeof fn === 'function' ? fn : null;
}

export function renderPlayerHand() {
  const me = state.players[0], handEl = $('player-hand');
  if (!me || !handEl) return;
  const isMyTurn = state.phase === 'play' && state.turnIdx === 0 && !me.finished && !me.bankrupt;
  const must3D = state.round === 1 && state.isFirstMoveOfRound;
  const hr = state.houseRules || DEFAULT_HOUSE_RULES;
  const effectiveRev = !!(state.isRev !== !!state.is11Back);
  const sorted = me.hand.slice().sort((a, b) => {
    const sa = cardStr(a, effectiveRev), sb = cardStr(b, effectiveRev);
    return sa !== sb ? (state.sortAsc ? sa - sb : sb - sa) : a.suit.localeCompare(b.suit);
  });
  let legal = [];
  const playableUids = new Set();
  if (isMyTurn) {
    legal = getLegalMoves(me.hand, state.tablePlay, effectiveRev, must3D, { houseRules: hr, suitLock: state.suitLock });
    for (const m of legal) {
      for (const c of m.cards) playableUids.add(c.uid);
    }
  }
  const passOnly = isMyTurn && legal.length === 0 && !!state.tablePlay;
  const jOn = state.tablePlay && state.tablePlay.isPureJoker && state.tablePlay.count === 1;
  handEl.innerHTML = sorted.map(c => {
    const sel = state.selectedUids.has(c.uid);
    let ok = true;
    if (isMyTurn && (state.tablePlay || must3D)) ok = passOnly ? false : playableUids.has(c.uid);
    const canAddMore = sel && me.hand.some(o => !state.selectedUids.has(o.uid) && (c.isJoker ? o.isJoker : (!o.isJoker && o.baseVal === c.baseVal)));
    return renderCard(c, {
      selected: sel, canAddMore,
      dimmed: isMyTurn && !ok && !sel,
      playableRim: isMyTurn && ok && !!state.tablePlay && !sel,
      hint: state.hintUids.has(c.uid),
      jokerSparkle: isMyTurn && jOn && is3S(c)
    });
  }).join('');
  layoutPlayerHand();
  handEl.querySelectorAll('.p-card').forEach(el => {
    el.addEventListener('click', (e) => {
      if (state.phase !== 'play') return;
      const uid = Number(el.dataset.uid);
      const card = me.hand.find(c => c.uid === uid);
      if (!card) return;
      sfx.click();
      state.hintUids.clear();
      const z = e.target && e.target.closest ? e.target.closest('[data-zone]') : null;
      if (state.selectedUids.has(uid)) {
        if (z && z.dataset.zone === 'add') {
          const nm = me.hand.find(o => !state.selectedUids.has(o.uid) && (card.isJoker ? o.isJoker : (!o.isJoker && o.baseVal === card.baseVal)));
          if (nm) state.selectedUids.add(nm.uid);
        } else state.selectedUids.delete(uid);
      } else {
        const sc = me.hand.filter(c => state.selectedUids.has(c.uid));
        const nonJs = sc.filter(c => !c.isJoker);
        if (sc.length > 0 && !card.isJoker && nonJs.length > 0) {
          const sameRank = nonJs.every(c => c.baseVal === card.baseVal);
          const sameSuitDistinctRank = !!hr.sequences &&
            nonJs.every(c => c.suit === card.suit && c.baseVal !== card.baseVal);
          if (!sameRank && !sameSuitDistinctRank) {
            state.selectedUids.clear();
          }
        }
        state.selectedUids.add(uid);
      }
      renderPlayerHand();
      updateButtons();
      if (afterHandRenderHook) afterHandRenderHook();
    });
  });
  const bp = $('btn-pass');
  if (bp) bp.classList.toggle('pass-pulse', passOnly);
  if (afterHandRenderHook) afterHandRenderHook();
}

const POLAR_ARENA_SLOTS = {
  3: [
    { x: 50, y: 78, arr: '▲', after: true },
    { x: 24, y: 26, arr: '↘', after: false },
    { x: 76, y: 26, arr: '↙', after: false }
  ],
  5: [
    { x: 50, y: 84, arr: '▲', after: true },
    { x: 15, y: 58, arr: '▶', after: false },
    { x: 28, y: 18, arr: '↘', after: false },
    { x: 72, y: 18, arr: '↙', after: false },
    { x: 85, y: 58, arr: '◀', after: false }
  ],
  6: [
    { x: 50, y: 85, arr: '▲', after: true },
    { x: 15, y: 66, arr: '↗', after: false },
    { x: 17, y: 29, arr: '↘', after: false },
    { x: 50, y: 14, arr: '▼', after: false },
    { x: 83, y: 29, arr: '↙', after: false },
    { x: 85, y: 66, arr: '↖', after: false }
  ]
};

export function renderTable() {
  if (!state.players.length) return;
  const numSeats = state.players.length;
  const gs = $('game-screen');
  if (gs) gs.setAttribute('data-seats', String(numSeats));

  const isOnline = !!(state.online && state.online.active);
  const hr = $('hud-round');
  if (hr) {
    if (state.tutorialMode) {
      hr.textContent = state.tutorialLabel || 'TUTORIAL';
    } else if (isOnline) {
      hr.textContent = `${numSeats}P • R${state.round}/${state.totalRounds}`;
    } else if (state.ladderTier) {
      const tInfo = getLadderTierInfo(state.ladderTier);
      const bo = tInfo.bestOf || 1;
      hr.textContent = bo > 1
        ? `T${state.ladderTier} (${settings.ladder.wins || 0}-${settings.ladder.losses || 0} • Bo${bo}) • R${state.round}/3`
        : `T${state.ladderTier} (Bo1) • R${state.round}/3`;
    } else {
      hr.textContent = numSeats === 4 ? `R${state.round}/${state.totalRounds}` : `${numSeats}P • R${state.round}/${state.totalRounds}`;
    }
  }
  const roomChip = $('hud-room-chip');
  if (roomChip) {
    if (isOnline && state.online.roomCode) {
      roomChip.style.display = 'inline-flex';
      roomChip.textContent = `Room ${state.online.roomCode}`;
    } else {
      roomChip.style.display = 'none';
    }
  }
  const b11 = $('hud-11back');
  if (b11) {
    b11.style.display = state.is11Back ? 'inline-flex' : 'none';
  }
  const bSl = $('hud-suitlock');
  if (bSl) {
    if (Array.isArray(state.suitLock) && state.suitLock.length > 0) {
      bSl.style.display = 'inline-flex';
      const symHtml = state.suitLock.map(k => {
        const sym = SUIT_SYM[k] || k;
        const isRed = k === 'H' || k === 'D';
        return isRed ? `<span class="sl-red">${sym}</span>` : sym;
      }).join('');
      bSl.innerHTML = `🔒 ${symHtml}`;
      bSl.title = `Suit Lock active: must play ${state.suitLock.map(k => SUIT_SYM[k] || k).join(' ')}`;
    } else {
      bSl.style.display = 'none';
      bSl.innerHTML = '';
    }
  }
  const modsChip = $('hud-mods-chip');
  if (modsChip) {
    const activeMods = (!state.ladderTier && !state.tutorialMode) ? getActiveHouseRules(state.houseRules) : [];
    if (activeMods.length > 0) {
      modsChip.style.display = 'inline-flex';
      modsChip.textContent = activeMods.length === 1 ? `⚙ ${activeMods[0].short}` : `⚙ ${activeMods.length} MODS`;
      modsChip.title = `Active House Rules: ${activeMods.map(m => m.name).join(', ')}`;
    } else {
      modsChip.style.display = 'none';
    }
  }

  const opps = state.players.slice(1);
  const mob = $('opp-mobile-strip');
  if (mob) {
    if (numSeats >= 5) {
      const getArcCls = (idx) => {
        if (opps.length === 4) return (idx === 0 || idx === 3) ? 'arc-edge' : '';
        if (opps.length === 5) return (idx === 0 || idx === 4) ? 'arc-edge' : ((idx === 1 || idx === 3) ? 'arc-mid' : '');
        return '';
      };
      mob.innerHTML = opps.map((p, idx) => buildSlimVerticalPod(p, opps.length, getArcCls(idx))).join('');
    } else {
      mob.innerHTML = opps.map(p => buildAIPod(p, true)).join('');
    }
  }

  const dl = $('desk-left'), dt = $('desk-top'), dr = $('desk-right');
  if (numSeats === 3) {
    if (dl) dl.innerHTML = buildAIPod(opps[0], false);
    if (dt) dt.innerHTML = '';
    if (dr) dr.innerHTML = buildAIPod(opps[1], false);
  } else if (numSeats === 4) {
    if (dl) dl.innerHTML = buildAIPod(opps[0], false);
    if (dt) dt.innerHTML = buildAIPod(opps[1], false);
    if (dr) dr.innerHTML = buildAIPod(opps[2], false);
  } else if (numSeats === 5) {
    if (dl) dl.innerHTML = buildAIPod(opps[0], false);
    if (dt) dt.innerHTML = buildAIPod(opps[1], false) + buildAIPod(opps[2], false);
    if (dr) dr.innerHTML = buildAIPod(opps[3], false);
  } else if (numSeats === 6) {
    if (dl) dl.innerHTML = buildAIPod(opps[0], false);
    if (dt) dt.innerHTML = buildAIPod(opps[1], false) + buildAIPod(opps[2], false) + buildAIPod(opps[3], false);
    if (dr) dr.innerHTML = buildAIPod(opps[4], false);
  }

  const guideEl = $('arena-geo-guide');
  const polarSlots = POLAR_ARENA_SLOTS[numSeats] || null;
  if (guideEl) {
    if (polarSlots) {
      const pts = polarSlots.map(pt => `${pt.x},${pt.y}`).join(' ');
      guideEl.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none"><polygon points="${pts}" fill="none" stroke="rgba(255,255,255,0.11)" stroke-width="0.65" stroke-dasharray="2.4 2.2"/><circle cx="50" cy="52" r="11" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="0.6" stroke-dasharray="1.8 1.8"/></svg>`;
    } else {
      guideEl.innerHTML = '';
    }
  }

  const armMeta4 = {
    0: { dir: 'south', arr: '▲', after: true },
    1: { dir: 'west',  arr: '▶', after: false },
    2: { dir: 'north', arr: '▼', after: false },
    3: { dir: 'east',  arr: '◀', after: false }
  };
  const isDesk = window.innerWidth >= 820;
  const miniRadial = numSeats >= 5;
  const cardOverlap = isDesk ? (miniRadial ? -30 : -34) : (miniRadial ? -22 : -26);

  let anyPlay = false;
  for (let pid = 0; pid < 6; pid++) {
    const arm = $(`arm-${pid}`);
    if (!arm) continue;
    if (pid >= numSeats) {
      arm.className = 'cross-arm';
      arm.style.left = '';
      arm.style.top = '';
      arm.innerHTML = '';
      continue;
    }
    const p = state.players[pid], play = state.trickPlays[pid];
    arm.style.setProperty('--arm-color', p.color);

    if (polarSlots) {
      const m = polarSlots[pid];
      arm.className = 'cross-arm arm-polar';
      arm.style.left = `${m.x}%`;
      arm.style.top = `${m.y}%`;
      const shortName = numSeats >= 5 ? String(p.name || '').split(' ')[0] : p.name;
      if (play) {
        anyPlay = true;
        const win = state.lastPlayerId === pid && !!state.tablePlay;
        arm.classList.add(win ? 'is-winning' : 'is-prev');
        const cHTML = play.cards.map((c, i) => `<div style="margin-left:${i === 0 ? 0 : cardOverlap}px;">${renderCard(c, { center: true, miniRadial })}</div>`).join('');
        const tag = `<div style="display:flex;align-items:center;gap:2.5px;${m.after ? 'margin-top:2px;' : 'margin-bottom:2px;'}"><span class="arm-tag" style="background:${p.color};color:#000;">${m.arr} ${escapeHtml(shortName)}</span>${win ? `<span class="to-beat-pill">${numSeats >= 5 ? 'BEAT' : 'TO BEAT'}</span>` : ''}</div>`;
        arm.innerHTML = m.after
          ? `<div class="arm-cards-wrap ${state.lastAnimatedId === pid ? 'fly-polar' : ''}">${cHTML}</div>${tag}`
          : `${tag}<div class="arm-cards-wrap ${state.lastAnimatedId === pid ? 'fly-polar' : ''}">${cHTML}</div>`;
      } else if (state.passed[pid] && state.tablePlay && !p.finished && !p.bankrupt) {
        arm.innerHTML = `<div class="arm-pass-stamp">PASS</div>`;
      } else {
        arm.innerHTML = '';
      }
    } else {
      const m = armMeta4[pid];
      arm.style.left = '';
      arm.style.top = '';
      arm.className = `cross-arm arm-${m.dir}`;
      if (play) {
        anyPlay = true;
        const win = state.lastPlayerId === pid && !!state.tablePlay;
        arm.classList.add(win ? 'is-winning' : 'is-prev');
        const cHTML = play.cards.map((c, i) => `<div style="margin-left:${i === 0 ? 0 : cardOverlap}px;">${renderCard(c, { center: true })}</div>`).join('');
        const tag = `<div style="display:flex;align-items:center;gap:3px;${m.after ? 'margin-top:2px;' : 'margin-bottom:2px;'}"><span class="arm-tag" style="background:${p.color};color:#000;">${m.arr} ${escapeHtml(p.name)}</span>${win ? `<span class="to-beat-pill">TO BEAT</span>` : ''}</div>`;
        arm.innerHTML = m.after
          ? `<div class="arm-cards-wrap ${state.lastAnimatedId === pid ? `fly-${m.dir}` : ''}">${cHTML}</div>${tag}`
          : `${tag}<div class="arm-cards-wrap ${state.lastAnimatedId === pid ? `fly-${m.dir}` : ''}">${cHTML}</div>`;
      } else if (state.passed[pid] && state.tablePlay && !p.finished && !p.bankrupt) {
        arm.innerHTML = `<div class="arm-pass-stamp">PASS</div>`;
      } else {
        arm.innerHTML = '';
      }
    }
  }
  state.lastAnimatedId = null;

  const empty = $('pile-empty'), stPill = $('pile-status'), callout = $('pile-callout');
  if (state.tablePlay) {
    if (empty) empty.style.display = 'none';
    if (stPill) {
      stPill.style.opacity = '1';
      const extra = state.tablePlay.isPureJoker && state.tablePlay.count === 1
        ? ' (3♠ ONLY)'
        : (state.tablePlay.isPureJoker && state.tablePlay.count === 2 ? ' (UNBEATABLE)' : '');
      const slTag = (Array.isArray(state.suitLock) && state.suitLock.length > 0)
        ? ` • 🔒 ${state.suitLock.map(k => SUIT_SYM[k] || k).join('')}`
        : '';
      stPill.textContent = `${state.tablePlay.label} — ${state.players[state.lastPlayerId]?.name || ''}${extra}${slTag}`;
    }
  } else {
    if (empty) empty.style.display = anyPlay ? 'none' : 'flex';
    if (stPill) stPill.style.opacity = '0';
    const ap = state.players[state.turnIdx];
    if (callout) {
      callout.textContent = state.turnIdx === 0
        ? (state.round === 1 && state.isFirstMoveOfRound ? 'YOUR LEAD (3♦)' : 'FREE LEAD')
        : `${ap?.name || '...'} LEADS`;
    }
  }

  const me = state.players[0];
  const mr = ROLE_META[me.fouled ? 'foul' : (me.bankrupt ? 'bankrupt' : (me.finished ? me.roundRole : state.prevRoles[0]))] || ROLE_META.commoner;
  const lvInfo = getLevelInfo(settings.profile?.xp || 0);
  const plv = $('p-lv');
  if (plv) {
    plv.textContent = lvInfo.badgeLabel;
    plv.classList.toggle('max-prestige', lvInfo.isMax);
  }
  const pBadge = $('p-badge');
  const eqBadge = getEquippedBadge();
  if (pBadge) {
    if (eqBadge) {
      pBadge.style.display = 'inline-flex';
      pBadge.className = `hud-badge-pill rarity-${eqBadge.rarity}`;
      pBadge.textContent = `${eqBadge.icon} ${eqBadge.name}`;
      pBadge.title = `${eqBadge.name}: ${eqBadge.desc}`;
    } else {
      pBadge.style.display = 'none';
      pBadge.textContent = '';
    }
  }
  const rb = $('p-role'); if (rb) { rb.className = `role-badge ${mr.cls}`; rb.textContent = mr.label; }
  const pn = $('p-name'); if (pn) pn.textContent = me.name;
  const ps = $('p-score'); if (ps) ps.textContent = `${me.score} PTS`;
  const pf = $('p-pass-flag'); if (pf) pf.style.display = state.passed[0] ? 'inline-block' : 'none';
  const ff = $('btn-fast-fwd');
  if (ff) {
    ff.style.display = (!isOnline && (me.finished || me.bankrupt) && state.phase === 'play') ? 'inline-flex' : 'none';
    ff.textContent = state.fastFwd ? '⏸ 1x SPEED' : '⏩ FAST FORWARD';
  }
  const editNamesBtn = $('btn-edit-names');
  if (editNamesBtn) editNamesBtn.style.display = isOnline ? 'none' : '';

  renderPlayerAvatarSlots();
  renderPlayerHand();
  updateButtons();
  syncActiveReactionBubbles();
}

/* ==================== SETTINGS, XP, LADDER & LEDGER UI ==================== */
export function renderXPUI() {
  const info = getLevelInfo(settings.profile?.xp || 0);
  const eqBadge = getEquippedBadge();
  const unlockedCount = Array.isArray(settings.profile?.achievements) ? settings.profile.achievements.length : 0;
  const tLv = $('title-xp-lv'), tRank = $('title-xp-rank'), tBadge = $('title-xp-badge-btn');
  const tTx = $('title-xp-text'), tFl = $('title-xp-fill'), pLv = $('p-lv'), pBadge = $('p-badge');
  if (tLv) {
    tLv.textContent = info.badgeLabel;
    tLv.classList.toggle('max-prestige', info.isMax);
  }
  if (tRank) {
    tRank.textContent = `${info.rank.icon} ${info.rank.title}`;
    tRank.style.color = info.rank.color;
  }
  if (tBadge) {
    if (eqBadge) {
      tBadge.className = `title-badge-btn equipped rarity-${eqBadge.rarity}`;
      tBadge.textContent = `${eqBadge.icon} ${eqBadge.name}`;
      tBadge.title = `Equipped Badge (${unlockedCount}/${ACHIEVEMENTS.length} unlocked) — Click to manage`;
    } else {
      tBadge.className = 'title-badge-btn';
      tBadge.textContent = `🏅 Badges ${unlockedCount}/${ACHIEVEMENTS.length}`;
      tBadge.title = 'View & Equip Achievements & Badges';
    }
  }
  if (tTx) {
    tTx.textContent = info.isMax
      ? `${info.currentXp} / ${info.neededXp} XP to ★${info.prestige + 1}`
      : `${info.currentXp} / ${info.neededXp} XP`;
  }
  if (tFl) {
    tFl.style.width = `${info.pct}%`;
    tFl.classList.toggle('prestige', info.isMax);
  }
  if (pLv) {
    pLv.textContent = info.badgeLabel;
    pLv.classList.toggle('max-prestige', info.isMax);
  }
  if (pBadge) {
    if (eqBadge) {
      pBadge.style.display = 'inline-flex';
      pBadge.className = `hud-badge-pill rarity-${eqBadge.rarity}`;
      pBadge.textContent = `${eqBadge.icon} ${eqBadge.name}`;
    } else {
      pBadge.style.display = 'none';
      pBadge.textContent = '';
    }
  }
}

export function syncDifficultyUI() {
  const unlocked = isExpertUnlocked();
  const expBtn = $('btn-diff-expert'), devBtn = $('btn-dev-expert'), descEl = $('diff-desc');
  if (!unlocked && state.difficulty === 'expert') state.difficulty = 'super';
  if (expBtn) {
    expBtn.textContent = unlocked ? 'Expert' : '🔒 Expert (Lv 10)';
    expBtn.classList.toggle('diff-locked', !unlocked);
  }
  if (devBtn) {
    const devOn = !!settings.profile?.devExpertUnlocked;
    devBtn.textContent = devOn ? 'DEV: Expert ON' : 'DEV: Unlock Expert';
    devBtn.classList.toggle('cyan', devOn);
  }
  document.querySelectorAll('.diff-btn').forEach(x => x.classList.toggle('gold', x.dataset.diff === state.difficulty));
  if (descEl) descEl.textContent = DIFF_DESC[state.difficulty] || '';
  renderHomeSummaries();
}

export function renderThemeUI() {
  const lbl = $('theme-name-label');
  if (lbl) lbl.textContent = (THEMES.find(t => t.id === settings.theme) || THEMES[0]).name;
  const h = THEMES.map(t => `<button type="button" class="swatch-btn ${t.id === settings.theme ? 'active' : ''}" data-tp="${t.id}"><span class="swatch-dot" style="background:linear-gradient(135deg,${t.c1} 50%,${t.c2} 50%);"></span><span>${t.name}</span></button>`).join('');
  const tt = $('title-themes'), mt = $('modal-themes');
  if (tt) tt.innerHTML = h;
  if (mt) mt.innerHTML = h;
  document.querySelectorAll('[data-tp]').forEach(b => b.addEventListener('click', () => {
    sfx.unlock(); sfx.click();
    settings.theme = b.dataset.tp;
    document.body.setAttribute('data-theme', settings.theme);
    persistSettings();
    renderThemeUI();
  }));
  renderHomeSummaries();
  renderOptionsPreview();
}

export function renderFeltUI() {
  const lbl = $('felt-name-label');
  const curFelt = FELT_COLORS.find(f => f.id === settings.felt) || FELT_COLORS[0];
  if (lbl) lbl.textContent = curFelt.founder ? `${curFelt.name} ★` : curFelt.name;
  const h = FELT_COLORS.map(f => {
    const unlocked = isFeltUnlocked(f);
    const isAct = f.id === settings.felt;
    const isF = !!f.founder;
    const cls = ['felt-chip', isAct ? 'active' : '', isF ? 'founder-chip' : '', unlocked ? '' : 'locked'].filter(Boolean).join(' ');
    const swBg = f.id === 'starlight'
      ? `radial-gradient(rgba(250,204,21,0.55) 1px, transparent 0) 0 0 / 6px 6px, radial-gradient(circle at 35% 35%,${f.mid},${f.edge})`
      : `radial-gradient(circle at 35% 35%,${f.mid},${f.edge})`;
    const tag = isF ? `<span class="founder-mini-star">${unlocked ? '★' : '🔒'}</span>` : '';
    return `<button type="button" class="${cls}" data-fp="${f.id}" title="${unlocked ? f.name : `${f.name} — Founder Pack ($1.99)`}"><span class="felt-swatch" style="background:${swBg};"></span><span>${f.name}</span>${tag}</button>`;
  }).join('');
  const tf = $('title-felts'), mf = $('modal-felts');
  if (tf) tf.innerHTML = h;
  if (mf) mf.innerHTML = h;
  document.querySelectorAll('[data-fp]').forEach(b => b.addEventListener('click', () => {
    sfx.unlock(); sfx.click();
    const chosen = FELT_COLORS.find(x => x.id === b.dataset.fp);
    if (!chosen) return;
    if (!isFeltUnlocked(chosen)) {
      syncFounderUI();
      openModal('modal-founder');
      showToast(`★ ${chosen.name} is part of the $1.99 Founder Pack`, 2200);
      return;
    }
    settings.felt = chosen.id;
    document.body.setAttribute('data-felt', settings.felt);
    persistSettings();
    renderFeltUI();
  }));
  renderOptionsPreview();
}

export function syncVolumeUI() {
  const pct = Math.round((typeof settings.musicVol === 'number' ? settings.musicVol : 0.6) * 100);
  ['title-bgm-vol', 'modal-bgm-vol'].forEach(id => { const el = $(id); if (el) el.value = String(pct); });
  ['title-bgm-vol-pct', 'modal-bgm-vol-pct'].forEach(id => { const el = $(id); if (el) el.textContent = `${pct}%`; });
}

export function renderBGMUI() {
  const lbl = $('bgm-name-label');
  const curBgm = BGM_TRACKS.find(b => b.id === settings.bgm) || BGM_TRACKS[0];
  if (lbl) lbl.textContent = curBgm.founder ? `${curBgm.name} ★` : curBgm.name;
  const h = BGM_TRACKS.map(b => {
    const unlocked = isBgmUnlocked(b);
    const isAct = b.id === settings.bgm;
    const isF = !!b.founder;
    const cls = ['lux-btn', isAct ? 'gold' : '', isF ? 'bgm-founder-btn' : '', unlocked ? '' : 'locked'].filter(Boolean).join(' ');
    const prefix = isF ? (unlocked ? '★ ' : '🔒 ') : '';
    return `<button type="button" class="${cls}" style="padding:6px 8px;font-size:10px;" data-bp-bgm="${b.id}" title="${unlocked ? b.name : `${b.name} — Founder Pack ($1.99)`}">${prefix}${b.name}</button>`;
  }).join('');
  const tb = $('title-bgm'), mb = $('modal-bgm');
  if (tb) tb.innerHTML = h;
  if (mb) mb.innerHTML = h;
  document.querySelectorAll('[data-bp-bgm]').forEach(b => b.addEventListener('click', () => {
    sfx.unlock(); sfx.click();
    const id = migrateBgmId(b.dataset.bpBgm);
    const chosen = BGM_TRACKS.find(x => x.id === id);
    if (chosen && !isBgmUnlocked(chosen)) {
      syncFounderUI();
      openModal('modal-founder');
      showToast(`★ ${chosen.name} is part of the $1.99 Founder Pack`, 2200);
      return;
    }
    settings.bgm = id;
    music.setTrack(settings.bgm);
    if (music.enabled && !music.running) music.start();
    persistSettings();
    renderBGMUI();
  }));
  syncVolumeUI();
  renderOptionsPreview();
}

export function renderFrontUI() {
  const cur = getCardFront(settings.cardFront);
  ['front-name-label', 'modal-front-name-label'].forEach(id => {
    const el = $(id);
    if (el) el.textContent = cur.name;
  });
  const use4c = !!settings.fourColor;
  const ffn = f => `<button type="button" class="front-pick ${f.id === cur.id ? 'active' : ''}" data-fp-front="${f.id}"><div class="card-front-tile preview">${renderFrontPreview(f, { fourColor: use4c })}</div><span>${f.name}</span><span class="front-grp">${f.group}</span></button>`;
  const tf = $('title-fronts'), mf = $('modal-fronts');
  const prevT = tf ? tf.scrollLeft : 0;
  const prevM = mf ? mf.scrollLeft : 0;
  const html = CARD_FRONTS.map(ffn).join('');
  if (tf) { tf.innerHTML = html; tf.scrollLeft = prevT; }
  if (mf) { mf.innerHTML = html; mf.scrollLeft = prevM; }
  document.querySelectorAll('[data-fp-front]').forEach(b => b.addEventListener('click', () => {
    sfx.unlock(); sfx.click();
    settings.cardFront = b.dataset.fpFront;
    persistSettings();
    renderFrontUI();
    if (state.players.length) renderTable();
  }));
  renderOptionsPreview();
}

export function renderBackUI() {
  const curBack = CARD_BACKS.find(b => b.id === settings.cardBack) || CARD_BACKS[0];
  const backText = curBack.specialEdition
    ? `${curBack.name} ★ T${curBack.unlockTier}`
    : (curBack.founder ? `${curBack.name} ★ FOUNDER` : curBack.name);
  ['back-name-label', 'modal-back-name-label'].forEach(id => {
    const el = $(id);
    if (el) el.textContent = backText;
  });
  const devBtn = $('btn-dev-backs');
  if (devBtn) {
    const devOn = !!settings.profile?.devBacksUnlocked;
    devBtn.textContent = devOn ? 'DEV: All Backs ON ✓' : 'DEV: Unlock All Backs';
    devBtn.classList.toggle('cyan', devOn);
  }
  // Show all standard + unlocked Ladder SE backs + always show the 2 Founder backs (with lock badge when not owned)
  const visibleBacks = CARD_BACKS.filter(b => b.founder || isCardBackUnlocked(b));
  const bfn = b => {
    const isSE = !!b.specialEdition;
    const isFounder = !!b.founder;
    const isApex = b.unlockTier === 11;
    const unlocked = isCardBackUnlocked(b);
    const cls = [
      'back-pick',
      b.id === settings.cardBack ? 'active' : '',
      isSE ? 'se-back' : '',
      isFounder ? 'founder-back' : '',
      isApex ? 'apex' : '',
      unlocked ? '' : 'locked'
    ].filter(Boolean).join(' ');
    const badge = isFounder
      ? `<span class="back-se-pill founder">${unlocked ? '★ FOUNDER' : '🔒 FOUNDER'}</span>`
      : (isSE ? `<span class="back-se-pill ${isApex ? 'apex' : ''}">★ T${b.unlockTier}</span>` : '');
    const sub = isFounder
      ? `<span class="back-sub" style="color:#e9d5ff;">FOUNDER</span>`
      : (isSE ? `<span class="back-sub">${isApex ? 'APEX' : 'SPECIAL'}</span>` : '');
    return `<button type="button" class="${cls}" data-bp="${b.id}" title="${unlocked ? b.name : `${b.name} — Founder Pack ($1.99)`}"><div class="card-back-tile preview">${b.svg}${badge}</div><span>${b.name}</span>${sub}</button>`;
  };
  const tb = $('title-backs'), mb = $('modal-backs');
  const prevScroll = tb ? tb.scrollLeft : 0;
  const html = visibleBacks.map(bfn).join('');
  if (tb) { tb.innerHTML = html; tb.scrollLeft = prevScroll; }
  if (mb) mb.innerHTML = html;
  document.querySelectorAll('[data-bp]').forEach(b => b.addEventListener('click', () => {
    sfx.unlock(); sfx.click();
    const chosen = CARD_BACKS.find(x => x.id === b.dataset.bp);
    if (!chosen) return;
    if (!isCardBackUnlocked(chosen)) {
      if (chosen.founder) {
        syncFounderUI();
        openModal('modal-founder');
        showToast(`★ ${chosen.name} is part of the $1.99 Founder Pack`, 2200);
      }
      return;
    }
    settings.cardBack = chosen.id;
    persistSettings();
    renderBackUI();
    if (state.players.length) renderTable();
  }));
  renderOptionsPreview();
}

export function syncFounderUI() {
  const owned = isFounderActive();
  const boostOn = isFounderXpBoostActive();
  const homeBtn = $('btn-title-founder');
  if (homeBtn) {
    homeBtn.textContent = owned ? '★ FOUNDER' : '★ Founder Pack';
    homeBtn.classList.toggle('is-owned', owned);
  }
  const optXpBtn = $('btn-title-founder-xp');
  if (optXpBtn) {
    if (!owned) {
      optXpBtn.textContent = '🔒 Founder ($1.99)';
      optXpBtn.classList.remove('cyan', 'gold');
    } else {
      optXpBtn.textContent = boostOn ? 'ON (1.5× XP)' : 'OFF (1.0× XP)';
      optXpBtn.classList.toggle('cyan', boostOn);
      optXpBtn.classList.toggle('gold', false);
    }
  }
  const heroStatus = $('founder-hero-status');
  if (heroStatus) {
    heroStatus.textContent = owned
      ? '★ Thank you, Founder! All Founder Pack perks are unlocked.'
      : '100% Ad-Free Passion Project • One-Time Unlock';
  }
  const pricePill = $('founder-price-pill');
  if (pricePill) {
    pricePill.textContent = owned ? '✓ FOUNDER ACTIVE' : '$1.99 ONE-TIME';
    pricePill.classList.toggle('owned', owned);
  }
  const ownedRow = $('founder-owned-actions');
  if (ownedRow) ownedRow.style.display = owned ? 'flex' : 'none';
  const eqBtn = $('btn-founder-equip-badge');
  if (eqBtn) {
    const isEq = settings.profile?.equippedBadge === 'founder_sovereign';
    eqBtn.textContent = isEq ? '✓ ★ FOUNDER Equipped' : '★ Equip FOUNDER Badge';
    eqBtn.disabled = isEq;
  }
  const modalXpBtn = $('btn-founder-modal-xp');
  if (modalXpBtn) {
    modalXpBtn.textContent = boostOn ? '⚡ 1.5× XP Boost: ON' : '⚡ 1.5× XP Boost: OFF';
    modalXpBtn.classList.toggle('gold', boostOn);
    modalXpBtn.classList.toggle('cyan', !boostOn);
  }
  const devBtn = $('btn-dev-founder');
  if (devBtn) {
    devBtn.textContent = owned
      ? 'DEV: Founder Pack ON ✓ (Tap to Lock)'
      : 'DEV: Unlock Founder Pack ($1.99 Test)';
    devBtn.classList.toggle('cyan', owned);
    devBtn.classList.toggle('gold', !owned);
  }
}

export function showCardBackUnlockPopup(back, onDone) {
  const modal = $('modal-back-unlock');
  if (!modal || !back) {
    if (typeof onDone === 'function') onDone();
    return;
  }
  const isApex = back.unlockTier === 11;
  const card = $('back-unlock-modal-card');
  const kicker = $('back-unlock-kicker');
  const title = $('back-unlock-title');
  const sub = $('back-unlock-sub');
  const preview = $('back-unlock-preview');
  const eqBtn = $('btn-back-unlock-equip');
  const okBtn = $('btn-back-unlock-continue');
  const closeBtn = $('btn-close-back-unlock');

  if (card) card.classList.toggle('apex', isApex);
  if (kicker) kicker.textContent = isApex ? '★ APEX TROPHY UNLOCKED ★' : `★ TIER ${back.unlockTier} SPECIAL EDITION ★`;
  if (title) title.textContent = `${back.name} Card Back Unlocked!`;
  if (sub) sub.textContent = 'Now available in your Card Back Design collection.';
  if (preview) preview.innerHTML = back.svg;

  const finish = () => {
    closeModal('modal-back-unlock');
    if (typeof onDone === 'function') onDone();
  };

  if (eqBtn) {
    const already = settings.cardBack === back.id;
    eqBtn.textContent = already ? '✓ EQUIPPED' : 'EQUIP NOW';
    eqBtn.classList.toggle('gold', !already);
    eqBtn.classList.toggle('cyan', already);
    eqBtn.disabled = already;
    eqBtn.onclick = () => {
      sfx.unlock(); sfx.click();
      settings.cardBack = back.id;
      persistSettings();
      renderBackUI();
      if (state.players.length) renderTable();
      eqBtn.textContent = '✓ EQUIPPED';
      eqBtn.classList.remove('gold');
      eqBtn.classList.add('cyan');
      eqBtn.disabled = true;
      showToast(`Equipped ${back.name}!`);
    };
  }
  if (okBtn) okBtn.onclick = () => { sfx.unlock(); sfx.click(); finish(); };
  if (closeBtn) closeBtn.onclick = () => { sfx.unlock(); sfx.click(); finish(); };
  openModal('modal-back-unlock');
}

export function renderLadderModal(onSelectTier) {
  const lad = settings.ladder;
  const cleared = Array.isArray(lad.clearedTiers) ? lad.clearedTiers : [];
  const mainCleared = cleared.filter(t => t <= 10).length;
  const lpl = $('ladder-progress-label'), lpf = $('ladder-prog-fill'), ll = $('ladder-list');
  if (lpl) lpl.textContent = `${mainCleared}/10 CLEARED • BO1 → BO3 → BO5 GAUNTLET`;
  if (lpf) lpf.style.width = `${Math.round((mainCleared / 10) * 100)}%`;

  const allTiers = lad.tier11Unlocked ? [...LADDER_TIERS, SECRET_TIER_11] : LADDER_TIERS;
  const actsToShow = LADDER_ACTS.filter(a => a.id !== 4 || lad.tier11Unlocked);

  if (ll) ll.innerHTML = actsToShow.map(act => {
    const actTiers = act.tiers.map(num => allTiers.find(x => x.tier === num)).filter(Boolean);
    const actHeader = `<div class="ladder-act-head ${act.id === 4 ? 'secret' : ''}">
      <span class="ladder-act-title">${act.title}</span>
      <span class="ladder-act-sub">${act.sub}</span>
    </div>`;

    const rowsHTML = actTiers.map(t => {
      const unlocked = t.tier === 11 ? !!lad.tier11Unlocked : t.tier <= (lad.highestUnlocked || 1);
      const isCleared = cleared.includes(t.tier);
      const isCur = lad.tier === t.tier;
      const bo = t.bestOf || 1;
      const pips = (isCur && bo > 1)
        ? Array.from({ length: bo }).map((_, i) => `<span class="ladder-pip ${i < (lad.wins || 0) ? 'w' : (i < (lad.wins || 0) + (lad.losses || 0) ? 'l' : '')}"></span>`).join('')
        : '';

      const diffBadge = t.secret
        ? `<span class="role-badge role-bankrupt">SECRET • APEX</span>`
        : (t.finale
          ? `<span class="role-badge role-tycoon">FINALE • EXPERT</span>`
          : `<span class="role-badge role-commoner">${t.diffLabel || t.diff.toUpperCase()}</span>`);

      const fmtBadge = `<span class="ladder-fmt-pill bo-${bo}">${bo === 1 ? 'BEST OF 1' : `BEST OF ${bo}`}</span>`;

      let styleBadge = '';
      if (t.styleTag === 'mixed') {
        styleBadge = `<span class="ladder-style-pill mixed">✦ 3 MIXED STYLES</span>`;
      } else if (t.styleTag && AI_STYLE_META[t.styleTag]) {
        const sm = AI_STYLE_META[t.styleTag];
        styleBadge = `<span class="ladder-style-pill" style="border-color:${sm.color};color:${sm.color};">${sm.icon} ${sm.label.toUpperCase()}</span>`;
      }

      const botsHTML = t.bots.map((bn, i) => {
        const botStyleKey = t.styles ? t.styles[i] : 'balanced';
        const sm = AI_STYLE_META[botStyleKey];
        let subTag = '';
        if (t.styleTag === 'mixed' && sm) {
          subTag = `<span class="ladder-bot-sub" style="color:${sm.color};">${sm.icon} ${sm.label}</span>`;
        } else if (t.botDiffs && t.botDiffs[i]) {
          subTag = `<span class="ladder-bot-sub">${t.botDiffs[i].toUpperCase()}</span>`;
        }
        return `<div class="ladder-bot-chip">
          ${makePixelAvatar(t.px[i], 42)}
          <div class="ladder-bot-info">
            <span class="ladder-bot-name">${bn}</span>
            ${subTag}
          </div>
        </div>`;
      }).join('');

      const rewardBack = getTierCardBack(t.tier);
      let rewardHTML = '';
      if (rewardBack && isCardBackUnlocked(rewardBack)) {
        const isEquipped = settings.cardBack === rewardBack.id;
        const pillHTML = isEquipped
          ? `<span class="ladder-reward-pill equipped">★ EQUIPPED</span>`
          : `<button type="button" class="ladder-reward-pill unlocked" data-ladder-equip="${rewardBack.id}">✓ EQUIP</button>`;
        rewardHTML = `<div class="ladder-reward-row unlocked ${t.secret ? 'apex' : ''}">
          <div class="ladder-reward-left">
            <div class="ladder-reward-card">${rewardBack.svg}</div>
            <div style="min-width:0;">
              <div class="ladder-reward-name">${rewardBack.name}</div>
              <div class="ladder-reward-sub">${t.secret ? 'Apex Trophy Card Back' : 'Unlocked Card Back'}</div>
            </div>
          </div>
          ${pillHTML}
        </div>`;
      }

      return `<div class="ladder-row ${t.secret ? 'secret-tier' : (isCleared ? 'cleared' : (unlocked ? 'unlocked' : ''))}" style="opacity:${unlocked ? 1 : 0.45};">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <strong style="font-size:13.5px;color:#fff;">Tier ${t.tier}: ${t.name}${t.tier === 11 && lad.apexCrown ? ' 👑' : ''}</strong>
            ${fmtBadge}
            ${diffBadge}
            ${styleBadge}
            ${isCleared ? `<span class="role-badge role-rich">CLEARED</span>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${pips ? `<div style="display:flex;gap:3px;">${pips}</div>` : ''}
            <button type="button" class="lux-btn ${t.secret ? 'danger' : (unlocked ? 'gold' : '')}" style="padding:4px 10px;font-size:10px;" data-ladder-go="${t.tier}" ${unlocked ? '' : 'disabled'}>${unlocked ? 'PLAY ▶' : 'LOCKED'}</button>
          </div>
        </div>
        ${t.blurb ? `<div class="ladder-blurb">${t.blurb}</div>` : ''}
        <div class="ladder-avatars">${botsHTML}</div>
        ${rewardHTML}
      </div>`;
    }).join('');

    return actHeader + rowsHTML;
  }).join('');

  if (typeof onSelectTier === 'function') {
    document.querySelectorAll('[data-ladder-go]').forEach(btn =>
      btn.addEventListener('click', () => onSelectTier(Number(btn.dataset.ladderGo)))
    );
  }
  document.querySelectorAll('[data-ladder-equip]').forEach(btn =>
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      const back = CARD_BACKS.find(x => x.id === btn.dataset.ladderEquip);
      if (!back || !isCardBackUnlocked(back)) return;
      settings.cardBack = back.id;
      persistSettings();
      renderBackUI();
      if (state.players.length) renderTable();
      renderLadderModal(onSelectTier);
      showToast(`Equipped ${back.name}!`);
    })
  );
}

let activeLedgerTab = 'stats';

export function renderLedger(tab) {
  if (tab === 'stats' || tab === 'badges') activeLedgerTab = tab;
  const l = settings.ledger;
  const wr = l.matches ? Math.round((l.wins / l.matches) * 100) : 0;
  const top2Count = Math.max((l.wins || 0) + (l.secondPlace || 0), l.top2 || 0);
  const top2Rate = l.matches ? Math.round((top2Count / l.matches) * 100) : 0;
  const xpInfo = getLevelInfo(settings.profile?.xp || 0);
  const unlockedIds = new Set(Array.isArray(settings.profile?.achievements) ? settings.profile.achievements : []);
  const eqBadge = getEquippedBadge();
  const lb = $('ledger-body');
  if (!lb) return;

  const tabsHTML = `<div class="ledger-tabs">
    <button type="button" class="ledger-tab ${activeLedgerTab === 'stats' ? 'active' : ''}" data-ledger-tab="stats">📊 Stats &amp; Prestige</button>
    <button type="button" class="ledger-tab ${activeLedgerTab === 'badges' ? 'active' : ''}" data-ledger-tab="badges">🏅 Achievements &amp; Badges (${unlockedIds.size}/${ACHIEVEMENTS.length})</button>
  </div>`;

  const nextText = xpInfo.isMax
    ? `${xpInfo.currentXp} / ${xpInfo.neededXp} XP to Prestige ★${xpInfo.prestige + 1}`
    : `${xpInfo.currentXp} / ${xpInfo.neededXp} XP to Level ${xpInfo.level + 1}`;
  const peakText = xpInfo.isMax
    ? `Total XP: ${(settings.profile?.xp || 0).toLocaleString()} • Prestige ★${xpInfo.prestige}`
    : `Total XP: ${(settings.profile?.xp || 0).toLocaleString()} • Peak LV ${settings.profile?.bestLevel || 1}`;

  let contentHTML = '';
  if (activeLedgerTab === 'stats') {
    contentHTML = `<div style="padding:9px 10px;margin-bottom:8px;border-radius:8px;background:rgba(212,175,55,0.12);border:1px solid rgba(212,175,55,0.38);">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="xp-lv-pill ${xpInfo.isMax ? 'max-prestige' : ''}">${xpInfo.badgeLabel}</span>
          <span style="font-size:11px;font-weight:800;color:${xpInfo.rank.color};">${xpInfo.rank.icon} ${xpInfo.rank.title}</span>
          ${eqBadge ? `<span class="hud-badge-pill rarity-${eqBadge.rarity}">${eqBadge.icon} ${eqBadge.name}</span>` : ''}
        </div>
        <span style="font-size:10.5px;color:var(--accent-hi);font-weight:700;">${peakText}</span>
      </div>
      <div class="xp-bar-track"><div class="xp-bar-fill ${xpInfo.isMax ? 'prestige' : ''}" style="width:${xpInfo.pct}%;"></div></div>
      <div style="font-size:10px;color:var(--muted);margin-top:4px;">${nextText}</div>
    </div>
    <div style="padding:8px 10px;margin-bottom:8px;border-radius:7px;background:linear-gradient(135deg,rgba(11,22,40,0.88),rgba(19,38,66,0.78));border:1px solid rgba(186,230,253,0.45);display:flex;align-items:center;justify-content:space-between;">
      <span><span style="color:#7dd3fc;margin-right:5px;">◆</span>Perfect Games (3R/5R Sweep)</span>
      <strong style="color:#bae6fd;font-size:13px;">${l.perfectGames || 0}</strong>
    </div>
    <div class="grid-2" style="margin-bottom:8px;">
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Matches: <strong>${l.matches}</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Wins (1st): <strong>${l.wins} (${wr}%)</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Top-2 Rate: <strong>${top2Count} (${top2Rate}%)</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">2nd Places: <strong>${l.secondPlace || 0}</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Streak: <strong>${l.curStreak}</strong> <span style="color:var(--muted);font-size:10px;">(Best ${l.bestStreak} • 2nd holds)</span></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Beggar→Tycoon: <strong>${l.comebacks || 0}</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">3♠ Snipes: <strong>${l.snipes}</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">8-Stops: <strong>${l.stops8}</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Revolutions: <strong>${l.revolutions}</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Bankrupts Caused: <strong>${l.bankruptCaused}</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Bankrupts Suffered: <strong>${l.bankruptSuffered}</strong></div>
      <div style="padding:7px;background:rgba(0,0,0,0.35);border-radius:6px;">Badges Unlocked: <strong>${unlockedIds.size} / ${ACHIEVEMENTS.length}</strong></div>
    </div>
    <div style="padding:8px;background:rgba(0,0,0,0.35);border-radius:6px;font-size:11px;"><strong>By Difficulty:</strong> Easy ${l.byDiff.easy.w}/${l.byDiff.easy.m} • Med ${l.byDiff.medium.w}/${l.byDiff.medium.m} • Hard ${l.byDiff.hard.w}/${l.byDiff.hard.m} • Super ${l.byDiff.super.w}/${l.byDiff.super.m} • Expert ${(l.byDiff.expert?.w || 0)}/${(l.byDiff.expert?.m || 0)}</div>`;
  } else {
    const equippedBar = eqBadge
      ? `<div class="equipped-badge-bar rarity-${eqBadge.rarity}">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <span class="badge-icon-box rarity-${eqBadge.rarity}">${eqBadge.icon}</span>
            <div style="min-width:0;">
              <div style="font-size:9.5px;font-weight:800;letter-spacing:0.12em;color:var(--accent-hi);">EQUIPPED PLAYER BADGE</div>
              <div style="font-size:13px;font-weight:800;color:#fff;">${eqBadge.name}</div>
            </div>
          </div>
          <button type="button" id="btn-unequip-badge" class="lux-btn" style="padding:4px 10px;font-size:10px;">UNEQUIP</button>
        </div>`
      : `<div class="equipped-badge-bar empty">
          <span style="font-size:11px;color:var(--muted);">Unlock achievements for big XP bumps &amp; equip any earned badge to display next to your name.</span>
        </div>`;

    const cardsHTML = ACHIEVEMENTS.map(ach => {
      const unlocked = unlockedIds.has(ach.id);
      const isEq = eqBadge && eqBadge.id === ach.id;
      const isFounderBadge = !!ach.founder;
      const [cur, target] = ach.progress(settings);
      const progPct = target > 0 ? Math.min(100, Math.round((cur / target) * 100)) : 0;
      const actionHTML = unlocked
        ? `<button type="button" class="lux-btn ${isEq ? 'cyan' : 'gold'} btn-ledger-equip" data-badge-id="${ach.id}" style="padding:3px 9px;font-size:9.5px;" ${isEq ? 'disabled' : ''}>${isEq ? '✓ EQUIPPED' : 'EQUIP'}</button>`
        : (isFounderBadge
          ? `<button type="button" class="lux-btn gold btn-ledger-open-founder" style="padding:3px 9px;font-size:9.5px;">★ VIEW PACK</button>`
          : `<span class="badge-prog-label">${cur} / ${target}</span>`);
      const pillHTML = isFounderBadge
        ? `<span class="ach-xp-pill founder-tag">★ FOUNDER</span>`
        : `<span class="ach-xp-pill ${unlocked ? 'claimed' : ''}">+${ach.xp} XP</span>`;
      return `<div class="badge-card rarity-${ach.rarity} ${unlocked ? 'unlocked' : 'locked'} ${isEq ? 'equipped' : ''}">
        <div style="display:flex;align-items:flex-start;gap:8px;">
          <div class="badge-icon-box rarity-${ach.rarity}">${unlocked ? ach.icon : '🔒'}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
              <strong style="font-size:12px;color:${unlocked ? '#fff' : 'var(--muted)'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ach.name}</strong>
              ${pillHTML}
            </div>
            <div style="font-size:10px;color:var(--muted);line-height:1.35;margin-top:2px;">${ach.desc}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">
              <div class="badge-prog-track"><div class="badge-prog-fill ${unlocked ? 'done' : ''}" style="width:${unlocked ? 100 : progPct}%;"></div></div>
              ${actionHTML}
            </div>
          </div>
        </div>
      </div>`;
    }).join('');

    contentHTML = `${equippedBar}<div class="badge-gallery">${cardsHTML}</div>`;
  }

  lb.innerHTML = tabsHTML + contentHTML;

  lb.querySelectorAll('[data-ledger-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      renderLedger(btn.dataset.ledgerTab);
    });
  });
  const unEqBtn = $('btn-unequip-badge');
  if (unEqBtn) {
    unEqBtn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      settings.profile.equippedBadge = null;
      persistSettings();
      renderXPUI();
      syncFounderUI();
      if (state.players.length) renderTable();
      renderLedger('badges');
      showToast('Badge unequipped');
    });
  }
  lb.querySelectorAll('.btn-ledger-open-founder').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      syncFounderUI();
      openModal('modal-founder');
    });
  });
  lb.querySelectorAll('.btn-ledger-equip').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock(); sfx.click();
      const bid = btn.dataset.badgeId;
      const ach = getAchievementById(bid);
      if (!ach || !unlockedIds.has(bid)) return;
      settings.profile.equippedBadge = bid;
      persistSettings();
      renderXPUI();
      syncFounderUI();
      if (state.players.length) renderTable();
      renderLedger('badges');
      showToast(`Equipped Badge: ${ach.icon} ${ach.name}!`);
    });
  });
}

export function syncSpeedUI() {
  document.querySelectorAll('.spd-btn').forEach(b => b.classList.toggle('gold', b.dataset.spd === settings.speed));
}

export function syncRoundsUI() {
  const tr = [1, 3, 5].includes(Number(settings.totalRounds)) ? Number(settings.totalRounds) : 3;
  settings.totalRounds = tr;
  state.totalRounds = tr;
  document.querySelectorAll('.rnd-btn').forEach(b => b.classList.toggle('gold', Number(b.dataset.rounds) === tr));
  const sm = $('btn-start-match');
  if (sm) sm.textContent = tr === 1 ? 'PLAY 1 ROUND ▶' : `PLAY ${tr} ROUNDS ▶`;
  renderHomeSummaries();
}

const SEATS_DESCS = {
  3: '3 Players • 18 cards each • Tycoon / Commoner / Beggar',
  4: '4 Players (TR Default) • 14/14/13/13 cards • Standard Rules',
  5: '5 Players • 11/11/11/11/10 cards • Curved Arc',
  6: '6 Players • 9 cards each • Curved Arc'
};

export function syncSeatsUI() {
  const pc = normalizePlayerCount(settings.playerCount);
  settings.playerCount = pc;
  document.querySelectorAll('.seats-btn').forEach(b => b.classList.toggle('gold', Number(b.dataset.seats) === pc));
  const sd = $('seats-desc');
  if (sd) sd.textContent = SEATS_DESCS[pc] || SEATS_DESCS[4];
  document.querySelectorAll('[data-roster-slot]').forEach(el => {
    const idx = Number(el.dataset.rosterSlot);
    el.style.display = idx < pc ? '' : 'none';
  });
  renderHomeSummaries();
}

export function openHouseRuleInfo(ruleId, currentRules = settings.houseRules) {
  const rule = getHouseRuleById(ruleId);
  if (!rule) return;
  const isOn = !!(currentRules && currentRules[rule.id]);
  const kicker = $('hr-info-kicker');
  const title = $('hr-info-title');
  const body = $('hr-info-body');
  if (kicker) kicker.textContent = isOn ? 'HOUSE RULE • CURRENTLY ON' : 'HOUSE RULE • OPTIONAL MOD';
  if (title) title.textContent = `${rule.icon} ${rule.name}`;
  if (body) {
    body.innerHTML = `
      <div class="hr-info-card">
        <div class="hr-info-label">How It Works</div>
        <div>${escapeHtml(rule.howItWorks || rule.desc)}</div>
      </div>
      ${rule.example ? `<div class="hr-info-card example">
        <div class="hr-info-label">Example</div>
        <div>${escapeHtml(rule.example)}</div>
      </div>` : ''}
      ${rule.notes ? `<div class="hr-info-card notes">
        <div class="hr-info-label">Interactions &amp; Notes</div>
        <div>${escapeHtml(rule.notes)}</div>
      </div>` : ''}
    `;
  }
  openModal('modal-hr-info');
}

export function openActiveHouseRulesInfo(currentRules = state.houseRules) {
  const active = getActiveHouseRules(currentRules);
  if (!active.length) return;
  if (active.length === 1) {
    openHouseRuleInfo(active[0].id, currentRules);
    return;
  }
  const kicker = $('hr-info-kicker');
  const title = $('hr-info-title');
  const body = $('hr-info-body');
  if (kicker) kicker.textContent = `${active.length} ACTIVE MODS THIS MATCH`;
  if (title) title.textContent = '⚙ Active House Rules';
  if (body) {
    body.innerHTML = active.map(rule => `
      <div class="hr-info-card">
        <div class="hr-info-label">${rule.icon} ${escapeHtml(rule.name)}</div>
        <div>${escapeHtml(rule.howItWorks || rule.desc)}</div>
      </div>
    `).join('');
  }
  openModal('modal-hr-info');
}

export function syncHouseRulesUI() {
  settings.houseRules = sanitizeHouseRules(settings.houseRules);
  const hr = settings.houseRules;
  const active = getActiveHouseRules(hr);
  const pill = $('hr-summary-pill');
  if (pill) {
    pill.textContent = formatHouseRulesSummary(hr);
    pill.classList.toggle('active', active.length > 0);
  }
  const resetBtn = $('btn-hr-reset');
  if (resetBtn) {
    resetBtn.style.display = active.length > 0 ? 'inline-flex' : 'none';
  }
  const list = $('hr-checklist');
  if (list) {
    list.innerHTML = HOUSE_RULES.map(rule => {
      const checked = !!hr[rule.id];
      const conflicts = !checked ? getHouseRuleConflicts(rule.id, hr) : [];
      const blocked = conflicts.length > 0;
      const stateLbl = blocked ? 'LOCKED' : (checked ? 'ON' : 'OFF');
      const checkGlyph = blocked ? '🔒' : (checked ? '✓' : '');
      const conflictNote = blocked
        ? `<div class="hr-conflict-note">Incompatible with ${conflicts.map(c => escapeHtml(c.name)).join(', ')}</div>`
        : '';
      return `<div class="hr-row-wrap">
        <button type="button" class="hr-item ${checked ? 'checked' : ''} ${blocked ? 'blocked' : ''}" data-hr-toggle="${rule.id}" role="checkbox" aria-checked="${checked}" aria-disabled="${blocked}">
          <span class="hr-check" aria-hidden="true">${checkGlyph}</span>
          <span class="hr-body">
            <span class="hr-title-row">
              <span class="hr-name"><span>${rule.icon}</span><span>${escapeHtml(rule.name)}</span></span>
              <span class="hr-state-pill">${stateLbl}</span>
            </span>
            <div class="hr-desc">${escapeHtml(rule.desc)}</div>
            ${conflictNote}
          </span>
        </button>
        <button type="button" class="hr-help-btn" data-hr-help="${rule.id}" title="Read ${escapeHtml(rule.name)} rules" aria-label="Read ${escapeHtml(rule.name)} rules">?</button>
      </div>`;
    }).join('');
    list.querySelectorAll('[data-hr-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.unlock();
        sfx.click();
        const id = btn.dataset.hrToggle;
        const res = toggleHouseRule(settings.houseRules, id);
        if (res.blockedBy && res.blockedBy.length > 0) {
          showToast(`Cannot enable with ${res.blockedBy.map(c => c.name).join(', ')}`, 2200);
          return;
        }
        settings.houseRules = res.rules;
        persistSettings();
        syncHouseRulesUI();
      });
    });
    list.querySelectorAll('[data-hr-help]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.unlock();
        sfx.click();
        openHouseRuleInfo(btn.dataset.hrHelp, settings.houseRules);
      });
    });
  }
  renderHomeSummaries();
}

export function syncSpecialArtUI() {
  const onArt = settings.specialArt !== false;
  ['btn-title-special', 'btn-modal-special'].forEach(id => {
    const el = $(id);
    if (el) { el.textContent = onArt ? 'ON' : 'OFF'; el.classList.toggle('cyan', onArt); }
  });
}

export function syncFourColorUI() {
  const on4c = !!settings.fourColor;
  ['btn-title-fourcolor', 'btn-modal-fourcolor'].forEach(id => {
    const el = $(id);
    if (el) { el.textContent = on4c ? 'ON' : 'OFF'; el.classList.toggle('cyan', on4c); }
  });
}

export function syncSfxUI() {
  const ts = $('btn-title-sfx'), gs = $('btn-game-sfx');
  if (ts) ts.textContent = sfx.muted ? 'SFX: OFF' : 'SFX: ON';
  if (gs) gs.textContent = sfx.muted ? 'MUTE' : 'SFX';
}

export function syncMusicUI() {
  const b = $('music-toggle-btn');
  if (!b) return;
  b.classList.toggle('music-off', !music.enabled);
  const ic = $('music-toggle-icon'), lb = $('music-toggle-label');
  if (ic) ic.textContent = music.enabled ? '♪' : '♪̸';
  if (lb) lb.textContent = music.enabled ? 'ON' : 'OFF';
}

export function syncNamesUI() {
  const activeCount = state.players.length || normalizePlayerCount(settings.playerCount);
  for (let i = 0; i < 6; i++) {
    const t = $(`name-${i}`), m = $(`m-name-${i}`);
    const val = settings.names[i] || (i === 0 ? 'YOU' : `Bot ${i}`);
    if (t) t.value = val;
    if (m) m.value = val;
  }
  document.querySelectorAll('[data-modal-roster-slot]').forEach(el => {
    const idx = Number(el.dataset.modalRosterSlot);
    el.style.display = idx < activeCount ? '' : 'none';
  });
  const cInp = $('char-name-input');
  if (cInp && document.activeElement !== cInp) {
    cInp.value = studioDraftName !== null ? studioDraftName : (settings.names[0] || 'YOU');
  }
}

/* ==================== CHARACTER STUDIO UI ==================== */
let activeCharCat = 'cast';
let studioDraft = null;
let studioDraftName = null;
let studioBrowseMode = 'man';

const AVATAR_FIELDS = ['charId', 'mode', 'expr', 'outfitColor', 'hairColor', 'bg', 'bgPattern', 'frame'];

function ensureStudioDraft() {
  const saved = getPlayerAvatar();
  if (!studioDraft) {
    studioDraft = { ...saved };
    studioBrowseMode = studioDraft.mode;
  }
  if (studioDraftName === null) {
    studioDraftName = settings.names[0] || 'YOU';
  }
  return studioDraft;
}

function isStudioDirty() {
  if (!studioDraft) return false;
  const saved = getPlayerAvatar();
  const avDirty = AVATAR_FIELDS.some(k => studioDraft[k] !== saved[k]);
  const savedName = (settings.names[0] || 'YOU').trim();
  const draftName = String(studioDraftName ?? savedName).trim();
  return avDirty || draftName !== savedName;
}

function syncStudioSaveBar() {
  const saveBtn = $('btn-char-save');
  const revertBtn = $('btn-char-revert');
  const dirtyBadge = $('char-dirty-badge');
  const nameInp = $('char-name-input');
  const nameErr = $('char-name-error');
  const dirty = isStudioDirty();
  const nameCheck = validatePlayerName(studioDraftName ?? (settings.names[0] || 'YOU'), 16);

  if (nameInp) nameInp.classList.toggle('invalid', !nameCheck.ok);
  if (nameErr) {
    nameErr.style.display = nameCheck.ok ? 'none' : 'block';
    nameErr.textContent = nameCheck.ok ? '' : `⚠ ${nameCheck.reason}`;
  }
  if (dirtyBadge) dirtyBadge.style.display = dirty ? 'inline-flex' : 'none';
  if (saveBtn) {
    saveBtn.disabled = !dirty || !nameCheck.ok;
    saveBtn.textContent = !nameCheck.ok
      ? '⚠ Fix Name to Save'
      : (dirty ? '💾 Save Character' : '✓ Saved');
  }
  if (revertBtn) {
    revertBtn.disabled = !dirty;
  }
}

export function initCharacterStudioDraft() {
  const saved = getPlayerAvatar();
  studioDraft = { ...saved };
  studioDraftName = settings.names[0] || 'YOU';
  studioBrowseMode = studioDraft.mode;
}

export function setCharacterStudioNameDraft(val) {
  ensureStudioDraft();
  studioDraftName = String(val ?? '');
  syncStudioSaveBar();
}

export function syncStudioDraftUnlocks() {
  if (!studioDraft) return;
  const lvInfo = getLevelInfo(settings.profile?.xp || 0);
  studioDraft = sanitizeAvatar(studioDraft, settings, lvInfo);
}

export function saveCharacterStudioDraft() {
  const draft = ensureStudioDraft();
  const nameCheck = validatePlayerName(studioDraftName, 16);
  if (!nameCheck.ok) {
    syncStudioSaveBar();
    showToast(`⚠ ${nameCheck.reason}`, 2400);
    const inp = $('char-name-input');
    if (inp) inp.focus();
    return false;
  }
  const lvInfo = getLevelInfo(settings.profile?.xp || 0);
  const clean = sanitizeAvatar(draft, settings, lvInfo);
  if (!settings.profile) settings.profile = {};
  settings.profile.avatar = clean;
  const nameChanged = (settings.names[0] || 'YOU').trim() !== nameCheck.cleaned;
  settings.names[0] = nameCheck.cleaned;
  if (state.players[0]) state.players[0].name = nameCheck.cleaned;
  studioDraft = { ...clean };
  studioDraftName = nameCheck.cleaned;
  studioBrowseMode = clean.mode;
  persistSettings();
  syncNamesUI();
  renderCharacterStudioUI();
  renderPlayerAvatarSlots();
  renderOptionsPreview();
  if (state.players.length) renderTable();
  showToast(nameChanged ? '✓ Character & name saved!' : '✓ Character saved!');
  return true;
}

export function revertCharacterStudioDraft() {
  initCharacterStudioDraft();
  const inp = $('char-name-input');
  if (inp) inp.value = studioDraftName;
  renderCharacterStudioUI();
  showToast('Reverted to saved character');
}

export function randomizeCharacterStudioDraft(keepMode = true) {
  const lvInfo = getLevelInfo(settings.profile?.xp || 0);
  const base = { ...ensureStudioDraft() };
  if (keepMode) base.mode = studioBrowseMode;
  studioDraft = randomizeAvatar(base, settings, lvInfo, keepMode);
  studioBrowseMode = studioDraft.mode;
  renderCharacterStudioUI();
}

export function setCharacterStudioCat(cat) {
  activeCharCat = ['cast', 'outfit', 'scene'].includes(cat) ? cat : 'cast';
  document.querySelectorAll('.char-cat-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.charCat === activeCharCat);
  });
  renderCharacterStudioUI();
}

export function renderCharacterStudioUI() {
  const stage = $('char-stage-portrait');
  const nameInp = $('char-name-input');
  const subEl = $('char-stage-sub');
  const modeBar = $('char-mode-bar');
  const controls = $('char-studio-controls');
  const devBtn = $('btn-dev-avatar');
  if (!stage || !controls) return;

  const av = ensureStudioDraft();
  const lvInfo = getLevelInfo(settings.profile?.xp || 0);
  const curChar = getCharacterById(av.charId);

  stage.innerHTML = renderPlayerAvatar(av, 98);
  if (nameInp && document.activeElement !== nameInp) {
    nameInp.value = studioDraftName ?? (settings.names[0] || 'YOU');
  }
  if (subEl) subEl.textContent = getAvatarSummaryLabel(av);
  syncStudioSaveBar();
  if (devBtn) {
    const onDev = !!settings.profile?.devAvatarUnlocked;
    devBtn.textContent = onDev ? 'DEV: All Cast Unlocked ✓' : 'DEV: Unlock Cast';
    devBtn.classList.toggle('cyan', onDev);
  }

  if (modeBar) {
    modeBar.innerHTML = AVATAR_MODES.map(m => {
      const cnt = PLAYER_CHARACTERS.filter(c => c.mode === m.id).length;
      const isBrowse = studioBrowseMode === m.id;
      const hasDraft = av.mode === m.id;
      return `
        <button type="button" class="char-mode-btn ${isBrowse ? 'active' : ''} ${hasDraft ? 'has-draft' : ''}" data-av-mode="${m.id}">
          <span>${m.icon}</span><span>${m.label} (${cnt})</span>
        </button>
      `;
    }).join('');
    modeBar.querySelectorAll('[data-av-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.unlock(); sfx.click();
        const nextMode = btn.dataset.avMode;
        if (nextMode === studioBrowseMode) return;
        const ts = $('title-screen');
        const scrollY = ts ? ts.scrollTop : 0;
        studioBrowseMode = nextMode;
        renderCharacterStudioUI();
        if (ts) ts.scrollTop = scrollY;
      });
    });
  }

  const applyDraftField = (field, val) => {
    sfx.unlock(); sfx.click();
    const ts = $('title-screen');
    const scrollY = ts ? ts.scrollTop : 0;
    const draft = ensureStudioDraft();
    draft[field] = val;
    if (field === 'charId') {
      const picked = getCharacterById(val);
      draft.mode = picked.mode;
      studioBrowseMode = picked.mode;
      if (!picked.outfitSwap) draft.outfitColor = 'orig';
      if (!picked.hairSwap) draft.hairColor = 'orig';
    }
    renderCharacterStudioUI();
    if (ts) ts.scrollTop = scrollY;
  };

  const makeTileSection = (title, field, items, previewMutator, tileSize = 56, opts = {}) => {
    const curItem = items.find(x => x.id === av[field]);
    const sec = document.createElement('div');
    sec.className = 'setup-block';
    sec.innerHTML = `
      <div class="char-section-head">
        <span class="section-label">${title}</span>
        <span class="char-section-val">${curItem ? curItem.name : (opts.emptyVal || '')}</span>
      </div>
      <div class="char-tile-grid"></div>
    `;
    const grid = sec.querySelector('.char-tile-grid');
    items.forEach(item => {
      const unlocked = isAvatarItemUnlocked(item, settings, lvInfo);
      const isAct = av[field] === item.id;
      const isPrem = !!item.premium;
      const isFreeAnim = !!item.animated && !isPrem;
      const previewAv = previewMutator ? previewMutator(av, item) : { ...av, [field]: item.id };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `char-tile ${isAct ? 'active' : ''} ${unlocked ? '' : 'locked'} ${isPrem ? 'premium-tile' : ''}`;
      btn.title = unlocked ? item.name : `${item.name} — ${item.unlock.label}`;
      const badgeHtml = isPrem
        ? (unlocked
          ? `<span class="char-prem-tag unlocked">★ FOUNDER</span>`
          : `<span class="char-prem-tag">★ FOUNDER</span>`)
        : (isFreeAnim
          ? (unlocked
            ? `<span class="char-free-anim-tag">✨ LIVE</span>`
            : `<span class="char-lock-tag">🔒</span>`)
          : (unlocked ? '' : `<span class="char-lock-tag">🔒</span>`));
      btn.innerHTML = `
        ${renderPlayerAvatar(previewAv, tileSize)}
        <span class="char-tile-label">${item.name}</span>
        ${badgeHtml}
      `;
      btn.addEventListener('click', () => {
        if (!unlocked) {
          sfx.unlock(); sfx.click();
          if (item.unlock?.type === 'premium') {
            syncFounderUI();
            openModal('modal-founder');
            showToast(`★ ${item.name} is part of the $1.99 Founder Pack`, 2200);
          } else {
            showToast(`🔒 ${item.name}: ${item.unlock.label}`, 2000);
          }
          return;
        }
        applyDraftField(field, item.id);
      });
      grid.appendChild(btn);
    });
    return sec;
  };

  controls.innerHTML = '';
  if (activeCharCat === 'cast') {
    const modeMeta = AVATAR_MODES.find(m => m.id === studioBrowseMode) || AVATAR_MODES[0];
    const castList = PLAYER_CHARACTERS.filter(c => c.mode === studioBrowseMode);
    controls.appendChild(makeTileSection(
      `${modeMeta.label} Cast (${castList.length})`,
      'charId',
      castList,
      (cur, item) => ({
        ...cur,
        charId: item.id,
        mode: item.mode,
        outfitColor: item.outfitSwap ? cur.outfitColor : 'orig',
        hairColor: item.hairSwap ? cur.hairColor : 'orig'
      }),
      58,
      { emptyVal: `Selected: ${curChar.name}` }
    ));
    controls.appendChild(makeTileSection('Default Expression (Reactive In-Game)', 'expr', EXPRESSIONS, null, 52));
  } else if (activeCharCat === 'outfit') {
    if (!curChar.outfitSwap) {
      const note = document.createElement('div');
      note.className = 'setup-block';
      note.innerHTML = `<div style="font-size:12px;color:var(--muted);padding:6px 2px;">${curChar.name} wears a signature locked outfit. Switch characters to browse Outfit Color swaps!</div>`;
      controls.appendChild(note);
    } else {
      const stdOutfits = OUTFIT_PALETTES.filter(o => !o.specialOutfit);
      const spOutfits = OUTFIT_PALETTES.filter(o => o.specialOutfit);
      controls.appendChild(makeTileSection(`Outfit Color (${stdOutfits.length} Solid Palettes)`, 'outfitColor', stdOutfits, null, 56));
      if (spOutfits.length) {
        controls.appendChild(makeTileSection(`★ Founder Animated Outfits (${spOutfits.length} — Live Effects)`, 'outfitColor', spOutfits, null, 56, { emptyVal: 'Founder Pack ($1.99)' }));
      }
    }
    if (curChar.hairSwap) {
      const hairLbl = curChar.mode === 'animal' ? 'Fur Color' : 'Hair Color';
      controls.appendChild(makeTileSection(`${hairLbl} (${HAIR_PALETTES.length} Palettes)`, 'hairColor', HAIR_PALETTES, null, 54));
    }
  } else if (activeCharCat === 'scene') {
    const stdFrames = FRAMES.filter(f => !f.animated && !f.premium);
    const freeAnimFrames = FRAMES.filter(f => f.animated && !f.premium);
    const founderFrames = FRAMES.filter(f => f.premium);
    controls.appendChild(makeTileSection(`Background Design (${BG_DESIGNS.length} Patterns)`, 'bgPattern', BG_DESIGNS, null, 52));

    // Dual-tone Background Color swatch grid (recolors all 12 designs live!)
    const curBgCol = BG_COLORS.find(c => c.id === av.bg) || BG_COLORS[0];
    const colSec = document.createElement('div');
    colSec.className = 'setup-block';
    colSec.innerHTML = `
      <div class="char-section-head">
        <span class="section-label">Background Color (${BG_COLORS.length} Palettes — Mix with Any Design)</span>
        <span class="char-section-val">${curBgCol.name}</span>
      </div>
      <div class="char-bg-color-grid"></div>
    `;
    const colGrid = colSec.querySelector('.char-bg-color-grid');
    BG_COLORS.forEach(item => {
      const unlocked = isAvatarItemUnlocked(item, settings, lvInfo);
      const isAct = av.bg === item.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `char-bg-swatch ${isAct ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      btn.title = unlocked ? item.name : `${item.name} — ${item.unlock.label}`;
      btn.innerHTML = `
        <span class="char-bg-chip" style="background:linear-gradient(135deg, ${item.c1} 48%, ${item.c2} 52%);">
          <span class="char-bg-chip-dot" style="background:${item.accent};"></span>
        </span>
        <span class="char-tile-label">${item.name}</span>
        ${unlocked ? '' : '<span class="char-lock-tag">🔒</span>'}
      `;
      btn.addEventListener('click', () => {
        if (!unlocked) {
          sfx.unlock(); sfx.click();
          showToast(`🔒 ${item.name}: ${item.unlock.label}`, 2000);
          return;
        }
        applyDraftField('bg', item.id);
      });
      colGrid.appendChild(btn);
    });
    controls.appendChild(colSec);

    controls.appendChild(makeTileSection(`Character Frames (${stdFrames.length} — Levels, Holidays & Bosses)`, 'frame', stdFrames, null, 52));
    controls.appendChild(makeTileSection(`✨ Animated Frames (${freeAnimFrames.length} — Free Gameplay Unlocks)`, 'frame', freeAnimFrames, null, 52, { emptyVal: 'Earn via Levels & Revs' }));
    controls.appendChild(makeTileSection(`★ Founder Animated Frames (${founderFrames.length} — Supporter Exclusive)`, 'frame', founderFrames, null, 52, { emptyVal: 'Founder Pack ($1.99)' }));
  }
}


