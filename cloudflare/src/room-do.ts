// Durable Object hosting exactly one Kartu 24 room (one DO per room code).
// All game rules live in the shared, transport-agnostic RoomManager
// (server/room.ts) — the same code the offline Node expo server runs.
// This file only adapts Workers WebSockets to the RoomSocket shape and
// schedules idle cleanup via alarms instead of a periodic interval.
import { RoomManager, ROOM_IDLE_TTL_MS } from '../../server/room.ts';
import type { RoomSocket } from '../../server/room.ts';

/** Adapts a Workers server WebSocket to the RoomManager socket shape. */
export class WorkersRoomSocket implements RoomSocket {
  private ws: WebSocket;
  private messageListeners: ((raw: string) => void)[] = [];
  private closeListeners: (() => void)[] = [];

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener('message', (event) => {
      const raw = typeof event.data === 'string' ? event.data : '';
      if (!raw) return;
      for (const listener of this.messageListeners) listener(raw);
    });
    const onClose = () => {
      for (const listener of this.closeListeners) listener();
    };
    ws.addEventListener('close', onClose);
    ws.addEventListener('error', onClose);
  }

  on(event: 'message', listener: (raw: string) => void): this;
  on(event: 'close', listener: () => void): this;
  on(event: 'message' | 'close', listener: ((raw: string) => void) | (() => void)): this {
    if (event === 'message') this.messageListeners.push(listener as (raw: string) => void);
    else this.closeListeners.push(listener as () => void);
    return this;
  }

  send(payload: unknown): void {
    try {
      this.ws.send(typeof payload === 'string' ? payload : JSON.stringify(payload));
    } catch {
      // Ignore writes to a closing socket; close handler cleans up.
    }
  }

  close(code = 1000, reason = ''): void {
    try {
      this.ws.close(code, reason);
    } catch {
      // Already closed.
    }
  }
}

export interface RoomDoEnv {
  ROOMS: DurableObjectNamespace;
  ASSETS: Fetcher;
}

export class Kartu24Room {
  private ctx: DurableObjectState;
  private manager: RoomManager;
  private origin = '';
  private roomCode = '';

  constructor(ctx: DurableObjectState, _env: RoomDoEnv) {
    this.ctx = ctx;
    this.manager = new RoomManager({
      getDefaultBaseUrl: () => this.origin || 'https://coping-corner.workers.dev',
      disableCleanupTimer: true,
    });
  }

  private async scheduleCleanup(): Promise<void> {
    await this.ctx.storage.setAlarm(Date.now() + ROOM_IDLE_TTL_MS + 60_000);
  }

  async alarm(): Promise<void> {
    const removed = this.manager.cleanupRooms();
    if (removed > 0 || this.manager.rooms.size === 0) {
      this.roomCode = '';
      await this.ctx.storage.deleteAll();
    } else {
      await this.scheduleCleanup();
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    this.origin = url.origin;

    // Internal: reserve this DO's room (called by the Worker for POST /api/rooms).
    if (url.pathname === '/__create' && request.method === 'POST') {
      const code = (url.searchParams.get('room') || '').toUpperCase();
      if (!code) return Response.json({ error: 'room required' }, { status: 400 });
      const existing = this.manager.rooms.get(code);
      const busy =
        existing &&
        (existing.hostSockets.size > 0 ||
          existing.roster.some((r) => r.connected && !r.isBot) ||
          Date.now() - existing.createdAt < ROOM_IDLE_TTL_MS);
      if (busy) return Response.json({ error: 'room code taken' }, { status: 409 });
      const room = this.manager.createRoom(code);
      this.roomCode = code;
      await this.scheduleCleanup();
      return Response.json({ roomCode: room.code, hostToken: room.hostToken });
    }

    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') {
        return new Response('Expected WebSocket upgrade', { status: 426 });
      }
      const code = (url.searchParams.get('room') || '').toUpperCase();
      if (code) this.roomCode = code;
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      // Non-hibernating accept: keeps this DO (and its server-authoritative
      // round/explain timers) alive while sockets are connected.
      server.accept();
      this.manager.attachClient(new WorkersRoomSocket(server));
      await this.scheduleCleanup();
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Not found', { status: 404 });
  }
}
