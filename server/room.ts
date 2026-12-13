// Authoritative Game Kartu 24 multiplayer room manager.
// Reuses the verified pure game engine, solver, and safe formula parser.
import { dealSolvable } from '../game24/src/solver.ts';
import { checkFormula } from '../game24/src/parser.ts';
import { BOT_PROFILES, pickBotTarget, decideBotFormula } from '../game24/src/bots.ts';
import {
  ROUND_MS,
  START_LIVES,
  createGame,
  isActive,
  startRound,
  press,
  allPressed,
  finishPresses,
  pointTargets,
  point,
  resolveExplanation,
  winner,
} from '../game24/src/engine.ts';
/**
 * Transport-agnostic socket the room logic talks to. The Node expo server
 * adapts its RFC 6455 client (server/ws.ts) and the Cloudflare Durable
 * Object adapts a Workers WebSocket; both satisfy this shape.
 */
export interface RoomSocket {
  on(event: 'message', listener: (raw: string) => void): unknown;
  on(event: 'close', listener: () => void): unknown;
  send(payload: unknown): void;
  close(code?: number, reason?: string): void;
}
type WsClient = RoomSocket;
type TimerHandle = ReturnType<typeof setInterval>;

export type RoomPhase = 'lobby' | 'buzz' | 'order' | 'explain' | 'result' | 'over';

export type BotProfile = (typeof BOT_PROFILES)[number];

/** Structural view of the pure engine's game state (see game24/src/engine.ts). */
export interface GameState {
  players: { id: number; name: string; lives: number }[];
  round: number;
  cards: number[];
  solution: string;
  presses: Map<number, number>;
  order: { id: number; ms: number; pressed: boolean }[];
  lastId: number | null;
  pointedId: number | null;
}

export interface RosterEntry {
  token: string;
  name: string;
  connected: boolean;
  isHostPlayer: boolean;
  isBot?: boolean;
  profile?: BotProfile;
  ws: WsClient | null;
}

export interface RoundResult {
  ok: boolean;
  reason: string;
  formulaText: string;
  solution: string;
  loserId: number | null;
  eliminated: boolean;
}

export interface Room {
  code: string;
  hostToken: string;
  createdAt: number;
  lastActivityAt: number;
  phase: RoomPhase;
  roster: RosterEntry[];
  hostSockets: Set<WsClient>;
  game: GameState | null;
  isDemoMatch: boolean;
  roundStartedAt: number;
  simElapsedMs: number;
  explainStartedAt: number;
  buzzTimer: TimerHandle | null;
  explainTimer: TimerHandle | null;
  botPlan: Map<number, number | null>;
  botTimers: TimerHandle[];
  draftFormula: string;
  lastResult: RoundResult | null;
}

export interface Viewer {
  role: 'host' | 'player' | 'test';
  playerId: number | null;
  token?: string;
}

export interface PlayerState {
  id: number;
  name: string;
  lives: number;
  pressed: boolean;
  pressMs: number | null;
  connected: boolean;
  isHostPlayer: boolean;
  isBot: boolean;
  token?: string | undefined;
}

export interface RoomState {
  roomCode: string;
  baseUrl: string;
  joinUrl: string;
  hasCustomUrl: boolean;
  isDemoMatch: boolean;
  phase: RoomPhase;
  round: number;
  cards: number[];
  roundRemainingMs: number;
  explainRemainingMs: number;
  roundMsTotal: number;
  explainMsTotal: number;
  players: PlayerState[];
  order: { id: number; ms: number; pressed: boolean }[];
  lastId: number | null;
  pointedId: number | null;
  pointTargets: number[];
  draftFormula: string;
  result: RoundResult | null;
  winner: { id: number; name: string; lives: number } | null;
  you: Viewer;
}

interface SocketMeta {
  roomCode: string;
  role: 'host' | 'player';
  token?: string;
}

/** Untrusted client payload: every field beyond `type` is validated/coerced at use. */
interface ClientMessage {
  type: string;
  roomCode?: unknown;
  hostToken?: unknown;
  token?: unknown;
  name?: unknown;
  url?: unknown;
  enabled?: unknown;
  targetId?: unknown;
  text?: unknown;
  formula?: unknown;
}

/** Structural view of the formula checker's result (see game24/src/parser.ts). */
interface FormulaResult {
  ok: boolean;
  value?: number;
  reason?: string;
}

export interface RoomManagerOptions {
  getDefaultBaseUrl?: () => string;
  testMode?: boolean;
  /** Skip the periodic cleanup interval (Durable Object uses alarms). */
  disableCleanupTimer?: boolean;
}

export const EXPLAIN_MS = 45000;
export const MAX_PLAYERS_PER_ROOM = 12;
export const ROOM_IDLE_TTL_MS = 10 * 60 * 1000;
export const ROOM_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeRoomCode(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += CODE_CHARS.charAt(b % CODE_CHARS.length);
  return out;
}

function makeHostToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function hostTokenMatches(expected: string | null | undefined, provided: unknown): boolean {
  if (!expected || !provided) return false;
  const a = String(expected);
  const b = String(provided);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function makeUniqueName(baseName: unknown, roster: RosterEntry[], ignoreToken: string | null = null): string {
  const clean = String(baseName || '').trim().slice(0, 12) || 'Pemain';
  const taken = new Set(
    roster
      .filter((r) => r.token !== ignoreToken)
      .map((r) => r.name.toLowerCase())
  );
  if (!taken.has(clean.toLowerCase())) return clean;
  let n = 2;
  while (n < 50) {
    const suffix = ` ${n}`;
    const cand = `${clean.slice(0, Math.max(1, 12 - suffix.length))}${suffix}`;
    if (!taken.has(cand.toLowerCase())) return cand;
    n++;
  }
  return clean;
}

export class RoomManager {
  rooms: Map<string, Room>;
  getDefaultBaseUrl: () => string;
  customPublicUrl: string | null;
  autoTunnelUrl: string | null;
  testMode: boolean;
  socketMeta: WeakMap<WsClient, SocketMeta>;
  cleanupTimer: TimerHandle;

  constructor({ getDefaultBaseUrl, testMode = false, disableCleanupTimer = false }: RoomManagerOptions = {}) {
    this.rooms = new Map();
    this.getDefaultBaseUrl = getDefaultBaseUrl || (() => 'http://127.0.0.1:3000');
    this.customPublicUrl = null;
    this.autoTunnelUrl = null;
    this.testMode = Boolean(testMode);
    this.socketMeta = new WeakMap();
    this.cleanupTimer = disableCleanupTimer
      ? (0 as unknown as TimerHandle)
      : setInterval(() => this.cleanupRooms(), 60 * 1000);
    (this.cleanupTimer as { unref?: () => void }).unref?.();
  }

  setPublicUrl(url: string | null): void {
    this.customPublicUrl = url ? String(url).replace(/\/+$/, '') : null;
    for (const room of this.rooms.values()) {
      this._broadcastState(room);
    }
  }

  setAutoTunnelUrl(url: string | null): void {
    this.autoTunnelUrl = url ? String(url).replace(/\/+$/, '') : null;
    for (const room of this.rooms.values()) {
      this._broadcastState(room);
    }
  }

  getBaseUrl(): string {
    return this.customPublicUrl || this.autoTunnelUrl || this.getDefaultBaseUrl();
  }

  getJoinUrl(code: string): string {
    return `${this.getBaseUrl()}/buzz.html?room=${encodeURIComponent(code)}`;
  }

  createRoom(requestedCode: string | null = null): Room {
    let code = requestedCode ? String(requestedCode).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : '';
    if (!code) {
      do {
        code = makeRoomCode();
      } while (this.rooms.has(code));
    }
    const now = Date.now();
    const room: Room = {
      code,
      hostToken: makeHostToken(),
      createdAt: now,
      lastActivityAt: now,
      phase: 'lobby', // lobby | buzz | order | explain | result | over
      roster: [], // [{ token, name, connected, isHostPlayer, isBot, profile, ws }]
      hostSockets: new Set(),
      game: null,
      isDemoMatch: false,
      roundStartedAt: 0,
      simElapsedMs: 0,
      explainStartedAt: 0,
      buzzTimer: null,
      explainTimer: null,
      botPlan: new Map(),
      botTimers: [],
      draftFormula: '',
      lastResult: null,
    };
    this.rooms.set(code, room);
    return room;
  }

  _touch(room: Room): void {
    room.lastActivityAt = Date.now();
  }

  cleanupRooms(now: number = Date.now()): number {
    let removed = 0;
    for (const [code, room] of this.rooms) {
      const hasHost = room.hostSockets.size > 0;
      const hasConnectedPlayer = room.roster.some((r) => r.connected && !r.isBot);
      const idleExpired = now - room.lastActivityAt > ROOM_IDLE_TTL_MS;
      const tooOld = now - room.createdAt > ROOM_MAX_AGE_MS;
      if ((!hasHost && !hasConnectedPlayer && idleExpired) || (tooOld && !hasHost && !hasConnectedPlayer)) {
        this._clearTimers(room);
        this.rooms.delete(code);
        removed++;
      }
    }
    return removed;
  }

  attachClient(ws: WsClient): void {
    ws.on('message', (raw) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== 'object' || typeof (parsed as { type?: unknown }).type !== 'string') return;
      this._handleMessage(ws, parsed as ClientMessage);
    });

    ws.on('close', () => {
      const meta = this.socketMeta.get(ws);
      if (!meta) return;
      const room = this.rooms.get(meta.roomCode);
      if (!room) return;
      this._touch(room);
      if (meta.role === 'host') {
        room.hostSockets.delete(ws);
      } else if (meta.role === 'player') {
        const entry = room.roster.find((r) => r.token === meta.token && r.ws === ws);
        if (entry) {
          entry.connected = false;
          entry.ws = null;
          this._broadcastState(room);
        }
      }
    });
  }

  _clearTimers(room: Room): void {
    if (room.buzzTimer) {
      clearInterval(room.buzzTimer);
      room.buzzTimer = null;
    }
    if (room.explainTimer) {
      clearInterval(room.explainTimer);
      room.explainTimer = null;
    }
    for (const tid of room.botTimers) clearTimeout(tid);
    room.botTimers = [];
  }

  _addBotTimer(room: Room, fn: () => void, delayMs: number): void {
    const tid = setTimeout(() => {
      room.botTimers = room.botTimers.filter((id) => id !== tid);
      fn();
    }, delayMs);
    (tid as { unref?: () => void }).unref?.();
    room.botTimers.push(tid);
  }

  _allHumansPressed(room: Room): boolean {
    const game = room.game;
    if (!game) return true;
    return room.roster.every(
      (r, idx) => r.isBot || !isActive(game, idx) || game.presses.has(idx)
    );
  }

  _send(ws: WsClient | null | undefined, payload: unknown): void {
    try {
      ws?.send(payload);
    } catch {
      // Ignore closed socket writes
    }
  }

  _roundRemainingMs(room: Room): number {
    if (room.phase !== 'buzz') return 0;
    const elapsed = this._allHumansPressed(room) ? room.simElapsedMs : Date.now() - room.roundStartedAt;
    return Math.max(0, ROUND_MS - elapsed);
  }

  _explainRemainingMs(room: Room): number {
    if (room.phase !== 'explain') return 0;
    return Math.max(0, EXPLAIN_MS - (Date.now() - room.explainStartedAt));
  }

  _buildState(room: Room, viewer: Viewer): RoomState {
    const g = room.game;
    const baseUrl = this.getBaseUrl();
    const joinUrl = this.getJoinUrl(room.code);
    const players = g
      ? g.players.map((p, idx) => {
          const r = room.roster[idx];
          return {
            id: p.id,
            name: p.name,
            lives: p.lives,
            pressed: g.presses.has(p.id),
            pressMs: g.presses.has(p.id) ? (g.presses.get(p.id) ?? null) : null,
            connected: r ? r.connected : false,
            isHostPlayer: r ? r.isHostPlayer : false,
            isBot: Boolean(r?.isBot),
          };
        })
      : room.roster.map((r, idx) => ({
          id: idx,
          name: r.name,
          lives: START_LIVES,
          pressed: false,
          pressMs: null,
          connected: r.connected,
          isHostPlayer: r.isHostPlayer,
          isBot: Boolean(r.isBot),
          token: viewer.role === 'host' ? r.token : undefined,
        }));

    return {
      roomCode: room.code,
      baseUrl,
      joinUrl,
      hasCustomUrl: Boolean(this.customPublicUrl || this.autoTunnelUrl),
      isDemoMatch: Boolean(room.isDemoMatch),
      phase: room.phase,
      round: g ? g.round : 0,
      cards: g ? g.cards.slice() : [],
      roundRemainingMs: this._roundRemainingMs(room),
      explainRemainingMs: this._explainRemainingMs(room),
      roundMsTotal: ROUND_MS,
      explainMsTotal: EXPLAIN_MS,
      players,
      order: g ? g.order.map((o) => ({ ...o })) : [],
      lastId: g ? g.lastId : null,
      pointedId: g ? g.pointedId : null,
      pointTargets: g && room.phase === 'order' ? pointTargets(g) : [],
      draftFormula: room.draftFormula,
      result: room.phase === 'result' ? room.lastResult : null,
      winner: g ? winner(g) : null,
      you: viewer,
    };
  }

  _broadcastState(room: Room): void {
    const hostIdx = room.roster.findIndex((r) => r.isHostPlayer);
    const hostViewer: Viewer = { role: 'host', playerId: hostIdx >= 0 ? hostIdx : null };
    const hostMsg = { type: 'state', state: this._buildState(room, hostViewer) };
    for (const hws of room.hostSockets) {
      this._send(hws, hostMsg);
    }

    for (let i = 0; i < room.roster.length; i++) {
      const r = room.roster[i];
      if (!r || !r.ws || r.isHostPlayer) continue;
      this._send(r.ws, {
        type: 'state',
        state: this._buildState(room, { role: 'player', playerId: i, token: r.token }),
      });
    }
  }

  _broadcastTimer(room: Room): void {
    const payload = {
      type: 'timer',
      phase: room.phase,
      roundRemainingMs: this._roundRemainingMs(room),
      explainRemainingMs: this._explainRemainingMs(room),
    };
    for (const hws of room.hostSockets) this._send(hws, payload);
    for (const r of room.roster) {
      if (r.ws && !r.isHostPlayer) this._send(r.ws, payload);
    }
  }

  _startRound(room: Room): void {
    this._clearTimers(room);
    const game = room.game;
    if (!game) return;
    const deal = dealSolvable();
    startRound(game, deal);
    room.phase = 'buzz';
    room.draftFormula = '';
    room.lastResult = null;
    room.roundStartedAt = Date.now();
    room.simElapsedMs = 0;
    room.botPlan.clear();

    for (let idx = 0; idx < room.roster.length; idx++) {
      const r = room.roster[idx];
      if (!r || !r.isBot || !r.profile || !isActive(game, idx)) continue;
      const prof = r.profile;
      if (Math.random() < prof.timeoutChance) {
        room.botPlan.set(idx, null);
      } else {
        const ms = Math.round(prof.minMs + Math.random() * (prof.maxMs - prof.minMs));
        room.botPlan.set(idx, Math.min(ms, ROUND_MS - 500));
      }
    }

    this._broadcastState(room);

    let lastTickBroadcast = 0;
    let lastSimTick = Date.now();
    room.buzzTimer = setInterval(() => {
      if (room.phase !== 'buzz' || !room.game) return;
      const now = Date.now();
      const realDt = Math.min(250, now - lastSimTick);
      lastSimTick = now;

      const fast = this._allHumansPressed(room);
      room.simElapsedMs = fast
        ? Math.min(ROUND_MS, room.simElapsedMs + realDt * 6)
        : Math.min(ROUND_MS, now - room.roundStartedAt);

      let changed = false;
      for (const [botIdx, pressAt] of room.botPlan.entries()) {
        if (pressAt !== null && room.simElapsedMs >= pressAt && !room.game.presses.has(botIdx)) {
          if (press(room.game, botIdx, pressAt)) {
            changed = true;
          }
        }
      }

      if (allPressed(room.game) || room.simElapsedMs >= ROUND_MS) {
        this._endBuzzPhase(room);
        return;
      }

      if (changed) {
        this._broadcastState(room);
      } else if (now - lastTickBroadcast >= 450) {
        lastTickBroadcast = now;
        this._broadcastTimer(room);
      }
    }, 150);
    (room.buzzTimer as { unref?: () => void }).unref?.();
  }

  _endBuzzPhase(room: Room): void {
    if (room.phase !== 'buzz' || !room.game) return;
    this._clearTimers(room);
    room.phase = 'order';
    finishPresses(room.game);
    this._broadcastState(room);

    const lastId = room.game.lastId;
    const lastEntry = lastId !== null ? room.roster[lastId] : undefined;
    if (lastEntry?.isBot && lastId !== null) {
      this._addBotTimer(room, () => {
        if (room.phase !== 'order' || !room.game) return;
        const targets = pointTargets(room.game);
        if (!targets.length) return;
        const chosenId: number = pickBotTarget(targets);
        point(room.game, lastId, chosenId);
        room.phase = 'explain';
        room.draftFormula = '';
        this._startExplainTimer(room);
        this._broadcastState(room);
      }, 950);
    }
  }

  _startExplainTimer(room: Room): void {
    this._clearTimers(room);
    room.explainStartedAt = Date.now();
    let lastTickBroadcast = 0;
    room.explainTimer = setInterval(() => {
      if (room.phase !== 'explain') return;
      const elapsed = Date.now() - room.explainStartedAt;
      if (elapsed >= EXPLAIN_MS) {
        this._resolveRound(room, { ok: false, reason: 'Waktu penjelasan habis' }, room.draftFormula);
        return;
      }
      const now = Date.now();
      if (now - lastTickBroadcast >= 250) {
        lastTickBroadcast = now;
        this._broadcastTimer(room);
      }
    }, 150);
    (room.explainTimer as { unref?: () => void }).unref?.();
    this._maybeScheduleBotExplain(room);
  }

  _maybeScheduleBotExplain(room: Room): void {
    const pointedId = room.game?.pointedId;
    const pointedEntry = pointedId !== null && pointedId !== undefined ? room.roster[pointedId] : undefined;
    if (!pointedEntry?.isBot || !pointedEntry.profile) return;
    const profile = pointedEntry.profile;
    this._addBotTimer(room, () => {
      if (room.phase !== 'explain' || !room.game) return;
      const cards = room.game.cards;
      let pick: { formula: string; correct: boolean } = decideBotFormula(profile.id, cards, room.game.solution);
      if (!pick.correct && checkFormula(pick.formula, cards).ok) {
        pick = { formula: `${cards[0]} + ${cards[1]}`, correct: false };
      }
      room.draftFormula = pick.formula;
      this._broadcastState(room);
      this._addBotTimer(room, () => {
        if (room.phase !== 'explain' || !room.game) return;
        const res = checkFormula(pick.formula, cards);
        this._resolveRound(room, res, pick.formula);
      }, 450);
    }, 1050);
  }

  _resolveRound(room: Room, res: FormulaResult, formulaText: string): void {
    this._clearTimers(room);
    const g = room.game;
    if (!g) return;
    const { loserId, eliminated } = resolveExplanation(g, res.ok);
    room.phase = 'result';
    room.lastResult = {
      ok: Boolean(res.ok),
      reason: res.reason || '',
      formulaText: String(formulaText || ''),
      solution: g.solution,
      loserId,
      eliminated,
    };
    this._broadcastState(room);
  }

  _handleMessage(ws: WsClient, msg: ClientMessage): void {
    switch (msg.type) {
      case 'host_init': {
        const reqCode = msg.roomCode ? String(msg.roomCode).toUpperCase() : '';
        const existing = reqCode ? this.rooms.get(reqCode) : null;
        let room: Room;
        if (existing && existing.phase === 'over') {
          if (!hostTokenMatches(existing.hostToken, msg.hostToken)) {
            this._send(ws, { type: 'error_msg', code: 'HOST_AUTH', message: 'Token host tidak valid untuk room ini.' });
            return;
          }
          this._clearTimers(existing);
          room = this.createRoom(existing.code);
        } else if (existing) {
          // Reconnecting to an existing room requires the secret host token
          // issued to the first host connection. The room code alone (which
          // is printed in the QR join URL) is not enough.
          if (!hostTokenMatches(existing.hostToken, msg.hostToken)) {
            this._send(ws, {
              type: 'error_msg',
              code: 'HOST_AUTH',
              message: 'Token host tidak valid untuk room ini.',
            });
            return;
          }
          room = existing;
        } else {
          room = this.createRoom();
        }
        this._touch(room);
        room.hostSockets.add(ws);
        this.socketMeta.set(ws, { roomCode: room.code, role: 'host' });
        // Token goes only to this host socket, never into state/joinUrl/QR.
        this._send(ws, { type: 'host_auth', roomCode: room.code, hostToken: room.hostToken });
        const hostIdx = room.roster.findIndex((r) => r.isHostPlayer);
        this._send(ws, {
          type: 'state',
          state: this._buildState(room, { role: 'host', playerId: hostIdx >= 0 ? hostIdx : null }),
        });
        return;
      }

      case 'join': {
        const code = String(msg.roomCode || '').toUpperCase().trim();
        const room = this.rooms.get(code);
        if (!room) {
          this._send(ws, { type: 'error_msg', code: 'NO_ROOM', message: 'Room tidak ditemukan atau sudah ditutup host.' });
          return;
        }
        const tokenIn = msg.token ? String(msg.token) : '';
        const cleanName = String(msg.name || '').trim().slice(0, 12);

        // 1. Reconnect by token in any phase
        let existingIdx = tokenIn ? room.roster.findIndex((r) => r.token === tokenIn && !r.isHostPlayer && !r.isBot) : -1;

        // 2. Reconnect during active match by disconnected exact name
        if (existingIdx < 0 && room.phase !== 'lobby' && cleanName) {
          existingIdx = room.roster.findIndex(
            (r) => !r.isHostPlayer && !r.isBot && !r.connected && r.name.toLowerCase() === cleanName.toLowerCase()
          );
        }

        if (existingIdx >= 0) {
          const entry = room.roster[existingIdx]!;
          if (entry.ws && entry.ws !== ws) {
            entry.ws.close(4001, 'Sesi dibuka di tab lain');
          }
          entry.ws = ws;
          entry.connected = true;
          if (room.phase === 'lobby' && cleanName && cleanName !== entry.name) {
            entry.name = makeUniqueName(cleanName, room.roster, entry.token);
          }
          this.socketMeta.set(ws, { roomCode: room.code, role: 'player', token: entry.token });
          this._send(ws, {
            type: 'joined',
            token: entry.token,
            name: entry.name,
            roomCode: room.code,
          });
          this._broadcastState(room);
          return;
        }

        if (room.phase !== 'lobby') {
          this._send(ws, {
            type: 'error_msg',
            code: 'IN_PROGRESS',
            message: 'Permainan sedang berlangsung. Tunggu ronde baru di lobi.',
          });
          return;
        }

        if (!cleanName) {
          this._send(ws, { type: 'error_msg', code: 'NEED_NAME', message: 'Masukkan nama panggilanmu dulu.' });
          return;
        }

        if (room.roster.length >= MAX_PLAYERS_PER_ROOM) {
          this._send(ws, { type: 'error_msg', code: 'ROOM_FULL', message: 'Room sudah penuh.' });
          return;
        }

        const uniqueName = makeUniqueName(cleanName, room.roster);
        const token = crypto.randomUUID();
        room.roster.push({
          token,
          name: uniqueName,
          connected: true,
          isHostPlayer: false,
          ws,
        });
        this.socketMeta.set(ws, { roomCode: room.code, role: 'player', token });
        this._send(ws, { type: 'joined', token, name: uniqueName, roomCode: room.code });
        this._broadcastState(room);
        return;
      }
    }

    const meta = this.socketMeta.get(ws);
    if (!meta) return;
    const room = this.rooms.get(meta.roomCode);
    if (!room) return;
    this._touch(room);

    const getSenderPlayerIdx = () => {
      if (meta.role === 'host') return room.roster.findIndex((r) => r.isHostPlayer);
      return room.roster.findIndex((r) => r.token === meta.token);
    };

    switch (msg.type) {
      case 'host_set_public_url': {
        if (meta.role !== 'host') return;
        const raw = String(msg.url || '').trim();
        if (!raw) {
          this.setPublicUrl(null);
          return;
        }
        try {
          const parsed = new URL(raw);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('bad protocol');
          this.setPublicUrl(parsed.origin);
        } catch {
          this._send(ws, { type: 'error_msg', message: 'URL tunnel harus diawali http:// atau https://' });
        }
        return;
      }

      case 'host_toggle_laptop_player': {
        if (meta.role !== 'host' || room.phase !== 'lobby') return;
        const enabled = Boolean(msg.enabled);
        const existingIdx = room.roster.findIndex((r) => r.isHostPlayer);
        if (enabled) {
          const name = makeUniqueName(msg.name || 'Laptop', room.roster, 'laptop-host');
          const existingEntry = existingIdx >= 0 ? room.roster[existingIdx] : undefined;
          if (existingEntry) {
            existingEntry.name = name;
          } else {
            room.roster.unshift({
              token: 'laptop-host',
              name,
              connected: true,
              isHostPlayer: true,
              ws: null,
            });
          }
        } else if (existingIdx >= 0) {
          room.roster.splice(existingIdx, 1);
        }
        this._broadcastState(room);
        return;
      }

      case 'host_kick_lobby': {
        if (meta.role !== 'host' || room.phase !== 'lobby') return;
        const idx = room.roster.findIndex((r) => r.token === msg.token);
        if (idx < 0) return;
        const [removed] = room.roster.splice(idx, 1);
        if (removed?.ws) {
          this._send(removed.ws, { type: 'error_msg', code: 'KICKED', message: 'Host mengeluarkanmu dari lobi.' });
          removed.ws.close(4002, 'Removed by host');
        }
        this._broadcastState(room);
        return;
      }

      case 'host_start': {
        if (meta.role !== 'host' || room.phase !== 'lobby') return;
        room.roster = room.roster.filter((r) => !r.isBot);
        if (room.roster.length < 3) {
          this._send(ws, { type: 'error_msg', message: 'Minimal 3 pemain untuk memulai Game 24.' });
          return;
        }
        room.isDemoMatch = false;
        room.game = createGame(room.roster.map((r) => r.name));
        this._startRound(room);
        return;
      }

      case 'host_start_demo': {
        if (meta.role !== 'host' || room.phase !== 'lobby') return;
        room.roster = room.roster.filter((r) => !r.isBot);
        const humanCount = room.roster.length;
        if (humanCount < 1) {
          this._send(ws, {
            type: 'error_msg',
            message: 'Scan QR dari minimal 1 HP dulu (atau centang Ikut main di laptop) untuk mode demo.',
          });
          return;
        }
        const needBots = Math.max(1, 4 - humanCount);
        for (let i = 0; i < needBots; i++) {
          const profile = BOT_PROFILES[i % BOT_PROFILES.length]!;
          const botName = makeUniqueName(`${profile.name} (Bot)`, room.roster);
          room.roster.push({
            token: `bot-${crypto.randomUUID()}`,
            name: botName,
            connected: true,
            isHostPlayer: false,
            isBot: true,
            profile,
            ws: null,
          });
        }
        room.isDemoMatch = true;
        room.game = createGame(room.roster.map((r) => r.name));
        this._startRound(room);
        return;
      }

      case 'buzz': {
        const pid = getSenderPlayerIdx();
        if (pid < 0 || !room.game || room.phase !== 'buzz') {
          this._send(ws, { type: 'buzz_ack', accepted: false, reason: 'Ronde sudah berakhir, klik tidak dihitung.' });
          return;
        }
        const elapsed = Date.now() - room.roundStartedAt;
        if (elapsed > ROUND_MS) {
          this._send(ws, { type: 'buzz_ack', accepted: false, reason: 'Waktu ronde sudah habis, klik tidak dihitung.' });
          this._endBuzzPhase(room);
          return;
        }
        if (!isActive(room.game, pid)) {
          this._send(ws, { type: 'buzz_ack', accepted: false, reason: 'Kamu sudah gugur.' });
          return;
        }
        if (!press(room.game, pid, elapsed)) {
          this._send(ws, {
            type: 'buzz_ack',
            accepted: true,
            ms: room.game.presses.get(pid),
          });
          return;
        }
        const recorded = room.game.presses.get(pid);
        this._send(ws, { type: 'buzz_ack', accepted: true, ms: recorded });
        this._broadcastState(room);
        if (allPressed(room.game)) {
          this._endBuzzPhase(room);
        }
        return;
      }

      case 'point': {
        if (room.phase !== 'order' || !room.game) return;
        const pid = getSenderPlayerIdx();
        if (meta.role !== 'host' && pid !== room.game.lastId) {
          this._send(ws, { type: 'error_msg', message: 'Hanya penekan terakhir yang boleh menunjuk.' });
          return;
        }
        const targetId = Number(msg.targetId);
        const lastId = room.game.lastId;
        if (lastId === null) return;
        try {
          point(room.game, lastId, targetId);
        } catch (err) {
          this._send(ws, { type: 'error_msg', message: err instanceof Error ? err.message : String(err) });
          return;
        }
        room.phase = 'explain';
        room.draftFormula = '';
        this._startExplainTimer(room);
        this._broadcastState(room);
        return;
      }

      case 'formula_draft': {
        if (room.phase !== 'explain' || !room.game) return;
        const pid = getSenderPlayerIdx();
        if (meta.role !== 'host' && pid !== room.game.pointedId) return;
        room.draftFormula = String(msg.text || '').slice(0, 64);
        this._broadcastState(room);
        return;
      }

      case 'submit_formula': {
        if (room.phase !== 'explain' || !room.game) return;
        const pid = getSenderPlayerIdx();
        if (meta.role !== 'host' && pid !== room.game.pointedId) {
          this._send(ws, { type: 'error_msg', message: 'Sekarang giliran pemain yang ditunjuk.' });
          return;
        }
        const raw = String(msg.formula || '').trim();
        if (!raw) {
          this._send(ws, { type: 'formula_error', reason: 'Ketik atau tekan kartu untuk menyusun rumus dulu.' });
          return;
        }
        const res: FormulaResult = checkFormula(raw, room.game.cards);
        const isSyntaxIncomplete =
          !res.ok &&
          res.value === undefined &&
          !/Harus memakai/.test(res.reason || '');
        if (isSyntaxIncomplete) {
          this._send(ws, { type: 'formula_error', reason: res.reason });
          return;
        }
        this._resolveRound(room, res, raw);
        return;
      }

      case 'host_next': {
        if (meta.role !== 'host' || room.phase !== 'result' || !room.game) return;
        if (winner(room.game)) {
          room.phase = 'over';
          this._broadcastState(room);
        } else {
          this._startRound(room);
        }
        return;
      }

      case 'host_play_again': {
        if (meta.role !== 'host' || room.roster.length < 3) return;
        room.game = createGame(room.roster.map((r) => r.name));
        this._startRound(room);
        return;
      }

      case 'host_back_lobby': {
        if (meta.role !== 'host') return;
        this._clearTimers(room);
        room.roster = room.roster.filter((r) => !r.isBot);
        room.isDemoMatch = false;
        room.game = null;
        room.phase = 'lobby';
        room.draftFormula = '';
        room.lastResult = null;
        this._broadcastState(room);
        return;
      }
    }
  }

  // Test-only helper exposed when server starts with testMode: true
  forceExpireBuzzForTest(code: string): boolean {
    if (!this.testMode) return false;
    const room = this.rooms.get(String(code || '').toUpperCase());
    if (!room || room.phase !== 'buzz') return false;
    this._endBuzzPhase(room);
    return true;
  }

  forceExpireExplainForTest(code: string): boolean {
    if (!this.testMode) return false;
    const room = this.rooms.get(String(code || '').toUpperCase());
    if (!room || room.phase !== 'explain' || !room.game) return false;
    this._resolveRound(room, { ok: false, reason: 'Waktu penjelasan habis' }, room.draftFormula);
    return true;
  }

  closeAll(): void {
    clearInterval(this.cleanupTimer);
    for (const room of this.rooms.values()) {
      this._clearTimers(room);
    }
    this.rooms.clear();
  }
}
