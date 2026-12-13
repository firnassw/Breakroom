// Minimal zero-dependency RFC 6455 WebSocket server for Node.js http.Server.
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import type http from 'node:http';
import type { Socket } from 'node:net';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
export const MAX_MESSAGE_BYTES = 1048576; // 1 MB, per frame and per fragmented message

function encodeFrame(opcode: number, payloadBuf: Buffer): Buffer {
  const len = payloadBuf.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.allocUnsafe(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.allocUnsafe(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.allocUnsafe(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuf]);
}

export interface WsClient {
  on(event: 'message', listener: (raw: string) => void): this;
  on(event: 'close', listener: () => void): this;
  emit(event: 'message', raw: string): boolean;
  emit(event: 'close'): boolean;
}

export class WsClient extends EventEmitter {
  socket: Socket;
  closed: boolean;
  buffer: Buffer;
  fragChunks: Buffer[];
  fragBytes: number;
  fragOpcode: number;

  constructor(socket: Socket) {
    super();
    this.socket = socket;
    this.closed = false;
    this.buffer = Buffer.alloc(0);
    this.fragChunks = [];
    this.fragBytes = 0;
    this.fragOpcode = 0;

    socket.setNoDelay(true);
    socket.on('data', (chunk: Buffer) => this._onData(chunk));
    socket.on('close', () => this._cleanup());
    socket.on('error', () => this._cleanup());
  }

  send(data: unknown): void {
    if (this.closed || this.socket.destroyed) return;
    const text = typeof data === 'string' ? data : JSON.stringify(data);
    this.socket.write(encodeFrame(0x1, Buffer.from(text, 'utf8')));
  }

  ping(): void {
    if (this.closed || this.socket.destroyed) return;
    this.socket.write(encodeFrame(0x9, Buffer.alloc(0)));
  }

  close(code = 1000, reason = ''): void {
    if (this.closed) return;
    const reasonBuf = Buffer.from(reason, 'utf8');
    const payload = Buffer.allocUnsafe(2 + reasonBuf.length);
    payload.writeUInt16BE(code, 0);
    reasonBuf.copy(payload, 2);
    if (!this.socket.destroyed) {
      this.socket.end(encodeFrame(0x8, payload));
    }
    this._cleanup();
  }

  _cleanup(): void {
    if (this.closed) return;
    this.closed = true;
    this.buffer = Buffer.alloc(0);
    this.fragChunks = [];
    this.fragBytes = 0;
    this.emit('close');
  }

  _onData(chunk: Buffer): void {
    this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : chunk;

    while (this.buffer.length >= 2) {
      const b0 = this.buffer.readUInt8(0);
      const b1 = this.buffer.readUInt8(1);
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this.buffer.length < 4) return;
        payloadLen = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this.buffer.length < 10) return;
        const bigLen = this.buffer.readBigUInt64BE(2);
        if (bigLen > BigInt(MAX_MESSAGE_BYTES)) {
          this.close(1009, 'Payload too large');
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }

      if (payloadLen > MAX_MESSAGE_BYTES) {
        this.close(1009, 'Payload too large');
        return;
      }

      const maskOffset = offset;
      if (masked) offset += 4;
      if (this.buffer.length < offset + payloadLen) return;

      const payload = Buffer.allocUnsafe(payloadLen);
      this.buffer.copy(payload, 0, offset, offset + payloadLen);
      if (masked) {
        const mask = this.buffer.subarray(maskOffset, maskOffset + 4);
        for (let i = 0; i < payloadLen; i++) payload[i] = payload.readUInt8(i) ^ mask.readUInt8(i & 3);
      }

      this.buffer = this.buffer.subarray(offset + payloadLen);

      if (opcode === 0x8) {
        if (!this.socket.destroyed) {
          this.socket.end(encodeFrame(0x8, Buffer.alloc(0)));
        }
        this._cleanup();
        return;
      }
      if (opcode === 0x9) {
        if (!this.socket.destroyed) {
          this.socket.write(encodeFrame(0xa, payload));
        }
        continue;
      }
      if (opcode === 0xa) continue;

      if (opcode !== 0x0) {
        this.fragOpcode = opcode;
        this.fragChunks = [payload];
        this.fragBytes = payload.length;
      } else {
        this.fragChunks.push(payload);
        this.fragBytes += payload.length;
      }

      if (this.fragBytes > MAX_MESSAGE_BYTES) {
        this.close(1009, 'Message too large');
        return;
      }

      if (fin) {
        const full = this.fragChunks.length === 1 ? this.fragChunks[0]! : Buffer.concat(this.fragChunks);
        const op = this.fragOpcode;
        this.fragChunks = [];
        this.fragBytes = 0;
        this.fragOpcode = 0;
        if (op === 0x1) {
          this.emit('message', full.toString('utf8'));
        }
      }
    }
  }
}

export interface AttachWebSocketServerOptions {
  path?: string;
  onConnection?: (client: WsClient, url: URL) => void;
}

export interface WebSocketServerHandle {
  clients: Set<WsClient>;
  closeAll(): void;
}

/** Attaches a WebSocket endpoint on `path` to an existing Node http.Server. */
export function attachWebSocketServer(
  server: http.Server,
  { path = '/ws', onConnection }: AttachWebSocketServerOptions = {}
): WebSocketServerHandle {
  const clients = new Set<WsClient>();

  const heartbeat = setInterval(() => {
    for (const c of clients) {
      if (c.closed) clients.delete(c);
      else c.ping();
    }
  }, 20000);
  heartbeat.unref?.();

  server.on('upgrade', (req, socket) => {
    const reqUrl = new URL(req.url || '/', 'http://localhost');
    if (reqUrl.pathname !== path) {
      socket.destroy();
      return;
    }

    const upgrade = String(req.headers.upgrade || '').toLowerCase();
    const key = req.headers['sec-websocket-key'];
    if (upgrade !== 'websocket' || !key) {
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
      return;
    }

    const accept = crypto.createHash('sha1').update(String(key) + WS_GUID).digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '\r\n',
      ].join('\r\n')
    );

    const client = new WsClient(socket as Socket);
    clients.add(client);
    client.on('close', () => clients.delete(client));
    onConnection?.(client, reqUrl);
  });

  return {
    clients,
    closeAll() {
      clearInterval(heartbeat);
      for (const c of clients) c.close(1001, 'Server shutting down');
      clients.clear();
    },
  };
}
