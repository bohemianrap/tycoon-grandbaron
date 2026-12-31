import {
  ONLINE_SERVER_STORAGE_KEY, DEFAULT_ONLINE_SERVER_URL, getLevelInfo
} from './config.js';
import { settings, getPlayerAvatar, isFounderActive } from './state.js';

const ROOM_CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const TOKEN_PREFIX = 'tycoon_gb_room_token_';

let ws = null;
let pingTimer = null;
let reconnectTimer = null;
let reconnectAttempts = 0;
let intentionalClose = false;
let activeRoomCode = null;
let activeMode = 'join';
let activeCreateSettings = null;
let status = 'idle'; // idle | connecting | connected | reconnecting

let handlers = {
  onRoomState: () => {},
  onGameEvent: () => {},
  onError: () => {},
  onStatusChange: () => {},
  onJoined: () => {}
};

export function setMultiplayerHandlers(next) {
  handlers = { ...handlers, ...(next || {}) };
}

export function normalizeServerBaseUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  let urlStr = trimmed;
  if (urlStr.startsWith('wss://')) urlStr = 'https://' + urlStr.slice(6);
  else if (urlStr.startsWith('ws://')) urlStr = 'http://' + urlStr.slice(5);
  else if (!/^https?:\/\//i.test(urlStr)) {
    const isLocal = /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(urlStr);
    urlStr = (isLocal ? 'http://' : 'https://') + urlStr;
  }
  try {
    const u = new URL(urlStr);
    return u.origin;
  } catch {
    return '';
  }
}

export function getCustomServerUrl() {
  try {
    return normalizeServerBaseUrl(localStorage.getItem(ONLINE_SERVER_STORAGE_KEY) || '');
  } catch {
    return '';
  }
}

export function setCustomServerUrl(raw) {
  const norm = normalizeServerBaseUrl(raw);
  try {
    if (norm) localStorage.setItem(ONLINE_SERVER_STORAGE_KEY, norm);
    else localStorage.removeItem(ONLINE_SERVER_STORAGE_KEY);
  } catch {}
  return norm;
}

export function getOnlineServerUrl() {
  const custom = getCustomServerUrl();
  if (custom) return custom;
  const def = normalizeServerBaseUrl(DEFAULT_ONLINE_SERVER_URL);
  if (def) return def;
  if (typeof location !== 'undefined' && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    return 'http://localhost:8787';
  }
  return '';
}

function toWsUrl(httpBase, code) {
  const wsBase = httpBase.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  return `${wsBase}/ws/room/${encodeURIComponent(code)}`;
}

export function cleanRoomCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function isValidRoomCode(code) {
  return ROOM_CODE_RE.test(cleanRoomCode(code));
}

export function buildLocalProfilePayload() {
  const lvInfo = getLevelInfo(settings.profile?.xp || 0);
  return {
    name: settings.names?.[0] || 'YOU',
    avatar: getPlayerAvatar(),
    badgeId: settings.profile?.equippedBadge || null,
    level: lvInfo.level,
    prestige: lvInfo.prestige || 0,
    isFounder: isFounderActive()
  };
}

function saveRoomToken(code, token) {
  try {
    if (code && token) sessionStorage.setItem(TOKEN_PREFIX + code, token);
  } catch {}
}

function readRoomToken(code) {
  try {
    return code ? (sessionStorage.getItem(TOKEN_PREFIX + code) || null) : null;
  } catch {
    return null;
  }
}

function clearRoomToken(code) {
  try {
    if (code) sessionStorage.removeItem(TOKEN_PREFIX + code);
  } catch {}
}

function setStatus(next, detail = '') {
  status = next;
  handlers.onStatusChange(status, detail);
}

export function getConnectionStatus() {
  return status;
}

export function getActiveRoomCode() {
  return activeRoomCode;
}

function stopTimers() {
  if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
}

function startPingLoop() {
  if (pingTimer) clearInterval(pingTimer);
  pingTimer = setInterval(() => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try { ws.send(JSON.stringify({ type: 'ping' })); } catch {}
    }
  }, 25000);
}

function sendRaw(payload) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return false;
  try {
    ws.send(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function openRoomSocket(baseUrl, code, mode, createSettings) {
  stopTimers();
  if (ws) {
    intentionalClose = true;
    try { ws.close(1000, 'Switching room'); } catch {}
    ws = null;
  }

  intentionalClose = false;
  activeRoomCode = code;
  activeMode = mode;
  activeCreateSettings = createSettings || null;
  setStatus(reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

  let socket;
  try {
    socket = new WebSocket(toWsUrl(baseUrl, code));
  } catch {
    setStatus('idle');
    handlers.onError('Could not connect to server. Check the server URL.');
    return;
  }

  ws = socket;

  socket.addEventListener('open', () => {
    if (ws !== socket) return;
    reconnectAttempts = 0;
    setStatus('connected');
    startPingLoop();
    sendRaw({
      type: 'join_room',
      mode: activeMode,
      profile: buildLocalProfilePayload(),
      sessionToken: readRoomToken(code),
      settings: activeCreateSettings
    });
  });

  socket.addEventListener('message', (ev) => {
    if (ws !== socket) return;
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'pong') return;

    if (msg.type === 'joined') {
      saveRoomToken(msg.roomCode, msg.sessionToken);
      activeMode = 'join'; // Subsequent reconnects reclaim existing seat
      handlers.onJoined(msg);
      return;
    }
    if (msg.type === 'room_state') {
      handlers.onRoomState(msg);
      return;
    }
    if (msg.type === 'game_event') {
      handlers.onGameEvent(msg.event);
      return;
    }
    if (msg.type === 'error') {
      if (msg.code === 'ROOM_NOT_FOUND' || msg.code === 'ROOM_FULL' || msg.code === 'IN_PROGRESS') {
        intentionalClose = true;
        activeRoomCode = null;
        clearRoomToken(code);
        setStatus('idle');
      }
      handlers.onError(msg.message || 'Server error', msg.code);
    }
  });

  socket.addEventListener('close', () => {
    if (ws !== socket) return;
    stopTimers();
    ws = null;
    if (intentionalClose || !activeRoomCode) {
      setStatus('idle');
      return;
    }
    // Auto-reconnect for transient mobile drops
    reconnectAttempts++;
    if (reconnectAttempts <= 6) {
      const delay = Math.min(8000, 1000 * Math.pow(1.6, reconnectAttempts - 1));
      setStatus('reconnecting', `Reconnecting (${reconnectAttempts}/6)...`);
      reconnectTimer = setTimeout(() => {
        if (!intentionalClose && activeRoomCode) {
          const urlNow = getOnlineServerUrl();
          if (urlNow) openRoomSocket(urlNow, activeRoomCode, 'join', null);
        }
      }, delay);
    } else {
      activeRoomCode = null;
      setStatus('idle');
      handlers.onError('Disconnected from room. Re-enter the room code to rejoin.');
    }
  });

  socket.addEventListener('error', () => {
    // Error details will be handled on close event
  });
}

export async function createPrivateRoom(initialSettings = {}) {
  const baseUrl = getOnlineServerUrl();
  if (!baseUrl) {
    handlers.onError('No Cloudflare server URL configured yet. Paste your workers.dev URL in Server Setup below.');
    return null;
  }
  setStatus('connecting', 'Creating private room...');
  try {
    const res = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!res.ok) throw new Error(`Server returned ${res.status}`);
    const data = await res.json();
    const code = cleanRoomCode(data.code);
    if (!isValidRoomCode(code)) throw new Error('Invalid room code returned by server');
    reconnectAttempts = 0;
    openRoomSocket(baseUrl, code, 'create', initialSettings);
    return code;
  } catch (err) {
    setStatus('idle');
    handlers.onError(`Could not reach multiplayer server (${err?.message || 'network error'}).`);
    return null;
  }
}

export function joinPrivateRoom(rawCode) {
  const baseUrl = getOnlineServerUrl();
  if (!baseUrl) {
    handlers.onError('No Cloudflare server URL configured yet. Paste your workers.dev URL in Server Setup below.');
    return false;
  }
  const code = cleanRoomCode(rawCode);
  if (!isValidRoomCode(code)) {
    handlers.onError('Enter a valid 6-character room code.');
    return false;
  }
  reconnectAttempts = 0;
  openRoomSocket(baseUrl, code, 'join', null);
  return true;
}

export function syncOnlineProfile() {
  if (ws && ws.readyState === WebSocket.OPEN) {
    sendRaw({ type: 'update_profile', profile: buildLocalProfilePayload() });
  }
}

export function sendLobbySettings(partial) {
  sendRaw({ type: 'update_settings', settings: partial });
}

export function sendToggleReady(ready) {
  sendRaw({ type: 'toggle_ready', ready });
}

export function sendStartOnlineMatch() {
  sendRaw({ type: 'start_match' });
}

export function sendPlayCards(cardUids) {
  sendRaw({ type: 'play_cards', cardUids });
}

export function sendPassTurn() {
  sendRaw({ type: 'pass_turn' });
}

export function sendExchangeCards(cardUids) {
  sendRaw({ type: 'submit_exchange', cardUids });
}

export function sendNextRound() {
  sendRaw({ type: 'next_round' });
}

export function sendBackToLobby() {
  sendRaw({ type: 'back_to_lobby' });
}

export function sendTableReaction(reactionId) {
  return sendRaw({ type: 'send_reaction', reactionId });
}

export function leavePrivateRoom() {
  const code = activeRoomCode;
  intentionalClose = true;
  activeRoomCode = null;
  reconnectAttempts = 0;
  stopTimers();
  if (ws) {
    if (ws.readyState === WebSocket.OPEN) {
      sendRaw({ type: 'leave_room' });
    }
    try { ws.close(1000, 'Left room'); } catch {}
    ws = null;
  }
  clearRoomToken(code);
  setStatus('idle');
}

export function buildInviteLink(code) {
  try {
    const u = new URL(window.location.href);
    u.search = '';
    u.hash = '';
    u.searchParams.set('room', cleanRoomCode(code));
    return u.toString();
  } catch {
    return code;
  }
}
