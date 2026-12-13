// Cloudflare Worker entry: static dist/ assets + Kartu 24 multiplayer.
//   POST /api/rooms   -> reserve a room code, returns { roomCode, hostToken }
//   GET  /ws?room=XX  -> WebSocket upgrade routed to that room's Durable Object
//   everything else   -> static assets (hub, Detektif, Kartu 24, buzzer)
import { makeRoomCode } from '../../server/room.ts';
import { Kartu24Room } from './room-do.ts';
import type { RoomDoEnv } from './room-do.ts';

export { Kartu24Room };

export default {
  async fetch(request: Request, env: RoomDoEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      // Retry on the rare 4-char code collision with a live room.
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = makeRoomCode();
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const res = await stub.fetch(
          new Request(`${url.origin}/__create?room=${code}`, { method: 'POST' })
        );
        if (res.status !== 409) return res;
      }
      return Response.json({ error: 'could not allocate room' }, { status: 503 });
    }

    if (url.pathname === '/ws') {
      const code = (url.searchParams.get('room') || '').toUpperCase().trim();
      if (!code) {
        return Response.json({ error: 'room query parameter required' }, { status: 400 });
      }
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      return stub.fetch(request);
    }

    // html_handling = "none" keeps /buzz.html?room=XX exact for QR links,
    // so map the hub root to its file explicitly.
    if (url.pathname === '/') {
      return env.ASSETS.fetch(new Request(`${url.origin}/index.html`, request));
    }
    return env.ASSETS.fetch(request);
  },
};
