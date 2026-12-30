export { TycoonRoom } from './room.js';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ROOM_CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

function makeRoomCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      return Response.json(
        { ok: true, service: 'tycoon-grandbaron-rooms', mode: 'private-code-only' },
        { headers: cors }
      );
    }

    // Create a fresh 6-character private invite code (no public directory / no matchmaking)
    if (request.method === 'POST' && url.pathname === '/api/rooms') {
      const code = makeRoomCode();
      return Response.json({ code }, { headers: cors });
    }

    // Connect to a specific private room by its 6-character code
    const wsMatch = url.pathname.match(/^\/ws\/room\/([A-Za-z0-9]{6})$/);
    if (wsMatch) {
      const code = wsMatch[1].toUpperCase();
      if (!ROOM_CODE_RE.test(code)) {
        return Response.json({ error: 'Invalid room code format.' }, { status: 400, headers: cors });
      }
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return new Response('Expected WebSocket upgrade', { status: 426, headers: cors });
      }
      const id = env.ROOMS.idFromName(code);
      const stub = env.ROOMS.get(id);
      const forwarded = new Request(request.url, request);
      const headers = new Headers(forwarded.headers);
      headers.set('X-Room-Code', code);
      return stub.fetch(new Request(forwarded.url, { method: forwarded.method, headers }));
    }

    return Response.json({ error: 'Not found' }, { status: 404, headers: cors });
  }
};
