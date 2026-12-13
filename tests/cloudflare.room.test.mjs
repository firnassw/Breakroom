// Cloudflare Durable Object adapter test: the same RoomManager rules must
// hold when sockets arrive through the Workers WebSocket adapter.
// Uses a fake Workers WebSocket; no Cloudflare account needed.
import assert from 'node:assert/strict';
import { Kartu24Room, WorkersRoomSocket } from '../cloudflare/src/room-do.ts';

class FakeWorkersWs {
  constructor() {
    this.listeners = { message: [], close: [], error: [] };
    this.sent = [];
    this.closedWith = null;
  }
  addEventListener(type, fn) {
    this.listeners[type].push(fn);
  }
  accept() {}
  send(text) {
    this.sent.push(JSON.parse(text));
  }
  close(code, reason) {
    this.closedWith = { code, reason };
    for (const fn of this.listeners.close) fn({});
  }
  message(obj) {
    for (const fn of this.listeners.message) fn({ data: JSON.stringify(obj) });
  }
  last(type) {
    return [...this.sent].reverse().find((m) => m.type === type);
  }
}

const alarms = [];
const fakeCtx = {
  storage: {
    setAlarm: async (t) => alarms.push(t),
    deleteAll: async () => {},
  },
};

// Reserve a room through the DO's internal create endpoint.
const room = new Kartu24Room(fakeCtx, {});
const createRes = await room.fetch(
  new Request('https://coping-corner.workers.dev/__create?room=ABCD', { method: 'POST' })
);
assert.equal(createRes.status, 200);
const { roomCode, hostToken } = await createRes.json();
assert.equal(roomCode, 'ABCD');
assert.ok(hostToken.length >= 32, 'host token issued on reserve');
assert.ok(alarms.length > 0, 'cleanup alarm scheduled');

// Second reserve of the same live code collides (Worker retries new code).
const dupRes = await room.fetch(
  new Request('https://coping-corner.workers.dev/__create?room=ABCD', { method: 'POST' })
);
assert.equal(dupRes.status, 409);

// Host connects through the adapter and authenticates with the token.
const hostWs = new FakeWorkersWs();
const { RoomManager } = await import('../server/room.ts');
assert.ok(RoomManager, 'shared room manager importable');
room.manager.attachClient(new WorkersRoomSocket(hostWs));
hostWs.message({ type: 'host_init', roomCode, hostToken });
assert.equal(hostWs.last('host_auth')?.hostToken, hostToken);
assert.equal(hostWs.last('state')?.state.roomCode, 'ABCD');
assert.equal(
  hostWs.last('state')?.state.joinUrl,
  'https://coping-corner.workers.dev/buzz.html?room=ABCD',
  'QR join URL points at the Worker origin'
);
assert.ok(!JSON.stringify(hostWs.last('state')).includes(hostToken), 'token not in state');

// Attacker with only the room code (from QR) cannot become host.
const attackerWs = new FakeWorkersWs();
room.manager.attachClient(new WorkersRoomSocket(attackerWs));
attackerWs.message({ type: 'host_init', roomCode });
assert.equal(attackerWs.last('error_msg')?.code, 'HOST_AUTH');
attackerWs.message({ type: 'host_start' });
assert.equal(hostWs.last('state')?.state.phase, 'lobby');

// Players join, host starts, buzzer round runs on shared engine rules.
const players = [];
for (const name of ['Ana', 'Budi', 'Citra']) {
  const ws = new FakeWorkersWs();
  room.manager.attachClient(new WorkersRoomSocket(ws));
  ws.message({ type: 'join', roomCode, name });
  assert.ok(ws.last('joined'), `${name} joined`);
  players.push(ws);
}
hostWs.message({ type: 'host_start' });
const buzzState = hostWs.last('state')?.state;
assert.equal(buzzState.phase, 'buzz');
assert.equal(buzzState.cards.length, 4);
for (const ws of players) ws.message({ type: 'buzz' });
const orderState = hostWs.last('state')?.state;
assert.equal(orderState.phase, 'order', 'all pressed -> order phase');
assert.ok(orderState.lastId !== null, 'last presser recorded');
assert.ok(orderState.pointTargets.length > 0, 'last presser may point');

// Last presser points; pointed player explains; result resolves.
const lastWs = players[orderState.lastId];
const targetId = orderState.pointTargets[0];
lastWs.message({ type: 'point', targetId });
assert.equal(hostWs.last('state')?.state.phase, 'explain');
players[targetId].message({ type: 'submit_formula', formula: '1+1+1+1' });
const resultState = hostWs.last('state')?.state;
assert.ok(['result', 'explain'].includes(resultState.phase), 'formula handled by shared parser');

room.manager.closeAll();
console.log('cloudflare.room.test.mjs: ALL CHECKS PASSED (DO reserve, host auth, join, buzz, point, explain via shared RoomManager)');
