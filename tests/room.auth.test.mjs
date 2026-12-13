// Host-auth, player cap, room cleanup, and WS fragment cap tests.
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { RoomManager, MAX_PLAYERS_PER_ROOM, ROOM_IDLE_TTL_MS } from '../server/room.js';
import { WsClient, MAX_MESSAGE_BYTES } from '../server/ws.js';

class FakeWs extends EventEmitter {
  constructor() {
    super();
    this.sent = [];
    this.closedWith = null;
  }
  send(payload) {
    this.sent.push(typeof payload === 'string' ? JSON.parse(payload) : payload);
  }
  close(code, reason) {
    this.closedWith = { code, reason };
    this.emit('close');
  }
  message(obj) {
    this.emit('message', JSON.stringify(obj));
  }
  last(type) {
    return [...this.sent].reverse().find((m) => m.type === type);
  }
}

const rooms = new RoomManager({ getDefaultBaseUrl: () => 'http://127.0.0.1:3000' });

// First host creates a room and receives the secret token.
const host = new FakeWs();
rooms.attachClient(host);
host.message({ type: 'host_init', roomCode: '' });
const auth = host.last('host_auth');
assert.ok(auth?.hostToken?.length >= 32, 'host receives a secret token');
const code = auth.roomCode;
const room = rooms.rooms.get(code);
assert.ok(room.hostSockets.has(host), 'first host attached');
assert.ok(!JSON.stringify(host.last('state')).includes(auth.hostToken), 'token not in state');
assert.ok(!rooms.getJoinUrl(code).includes(auth.hostToken), 'token not in join URL');

// Attacker who only knows the room code (from the QR) cannot become host.
const attacker = new FakeWs();
rooms.attachClient(attacker);
attacker.message({ type: 'host_init', roomCode: code });
assert.equal(attacker.last('error_msg')?.code, 'HOST_AUTH');
assert.ok(!room.hostSockets.has(attacker), 'attacker not attached as host');
attacker.message({ type: 'host_init', roomCode: code, hostToken: 'wrong-token' });
assert.equal(attacker.last('error_msg')?.code, 'HOST_AUTH');
assert.ok(!room.hostSockets.has(attacker), 'wrong token rejected');
// Attacker host actions do nothing (no host meta).
attacker.message({ type: 'host_start' });
assert.equal(room.phase, 'lobby');

// Legitimate host reconnects with the token.
const host2 = new FakeWs();
rooms.attachClient(host2);
host2.message({ type: 'host_init', roomCode: code, hostToken: auth.hostToken });
assert.ok(room.hostSockets.has(host2), 'host reconnect with token works');
assert.equal(host2.last('host_auth')?.hostToken, auth.hostToken);

// Player cap.
for (let i = 0; i < MAX_PLAYERS_PER_ROOM; i++) {
  const p = new FakeWs();
  rooms.attachClient(p);
  p.message({ type: 'join', roomCode: code, name: `P${i}` });
  assert.ok(p.last('joined'), `player ${i} joined`);
}
const extra = new FakeWs();
rooms.attachClient(extra);
extra.message({ type: 'join', roomCode: code, name: 'Extra' });
assert.equal(extra.last('error_msg')?.code, 'ROOM_FULL');
assert.equal(room.roster.length, MAX_PLAYERS_PER_ROOM);

// Cleanup removes empty idle rooms, keeps active ones.
const stale = rooms.createRoom();
stale.lastActivityAt = Date.now() - ROOM_IDLE_TTL_MS - 1000;
assert.equal(rooms.cleanupRooms(), 1);
assert.ok(!rooms.rooms.has(stale.code), 'stale empty room removed');
assert.ok(rooms.rooms.has(code), 'active room kept');
rooms.closeAll();

// WS fragment cap: fragmented message over 1 MB closes the connection.
function maskedFrame(fin, opcode, payload) {
  const mask = Buffer.from([1, 2, 3, 4]);
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([(fin ? 0x80 : 0) | opcode, 0x80 | len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = (fin ? 0x80 : 0) | opcode;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = (fin ? 0x80 : 0) | opcode;
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  const masked = Buffer.from(payload);
  for (let i = 0; i < len; i++) masked[i] ^= mask[i & 3];
  return Buffer.concat([header, mask, masked]);
}

class FakeSocket extends EventEmitter {
  constructor() {
    super();
    this.destroyed = false;
    this.written = [];
  }
  setNoDelay() {}
  write(buf) {
    this.written.push(buf);
  }
  end(buf) {
    if (buf) this.written.push(buf);
    this.destroyed = true;
  }
}

const sock = new FakeSocket();
const client = new WsClient(sock);
let gotMessage = false;
client.on('message', () => {
  gotMessage = true;
});
const chunk = Buffer.alloc(600 * 1024, 0x61);
sock.emit('data', maskedFrame(false, 0x1, chunk));
assert.equal(client.closed, false, 'first fragment under cap accepted');
sock.emit('data', maskedFrame(true, 0x0, chunk));
assert.equal(client.closed, true, 'fragment total over 1 MB closes connection');
assert.equal(gotMessage, false, 'oversized message never emitted');
assert.ok(MAX_MESSAGE_BYTES === 1048576);

console.log('room.auth.test.mjs: ALL CHECKS PASSED (host token auth, player cap, room cleanup, WS fragment cap)');
