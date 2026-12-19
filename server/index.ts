// HTTP + WebSocket server for Breakroom hub, Detektif Breakroom, and Game Kartu 24 multiplayer.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import type { ChildProcess } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachWebSocketServer } from './ws.ts';
import type { WebSocketServerHandle } from './ws.ts';
import { RoomManager } from './room.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

interface PageCacheEntry {
  raw: Buffer;
  br: Buffer;
  gz: Buffer;
  etag: string;
}
const pageCache = new Map<string, PageCacheEntry>();

const ROUTES: Record<string, string> = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/detektif-breakroom.html': 'detektif-breakroom.html',
  '/detektif-second-account.html': 'detektif-second-account.html',
  '/game-24.html': 'game-24.html',
  '/buzz.html': 'buzz.html',
};

function getLanIp(): string {
  const ifaces = os.networkInterfaces();
  const cands: { addr: string; score: number }[] = [];
  for (const [name, entries] of Object.entries(ifaces)) {
    if (/vEthernet|WSL|Hyper-V|Virtual|VMware|Tailscale|ZeroTier/i.test(name)) continue;
    for (const info of entries || []) {
      if (info.family !== 'IPv4' || info.internal) continue;
      let score = 0;
      if (/wi-?fi|wlan/i.test(name)) score += 3;
      if (info.address.startsWith('192.168.')) score += 2;
      else if (info.address.startsWith('10.')) score += 1;
      cands.push({ addr: info.address, score });
    }
  }
  cands.sort((a, b) => b.score - a.score);
  const best = cands[0];
  if (best) return best.addr;
  for (const entries of Object.values(ifaces)) {
    for (const info of entries || []) {
      if (info.family === 'IPv4' && !info.internal) return info.address;
    }
  }
  return '127.0.0.1';
}

function resolveCloudflaredBin(): string {
  const candidates = [
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
    'C:\\Program Files\\cloudflared\\cloudflared.exe',
  ];
  return candidates.find((p) => fs.existsSync(p)) || 'cloudflared';
}

interface QuickTunnelHandle {
  kill(): void;
}

function startQuickTunnel(port: number, onUrl: (url: string) => void): QuickTunnelHandle {
  let announced = false;
  let activeChild: ChildProcess | null = null;
  let triedFallback = false;

  const launch = (bin: string): void => {
    const child = spawn(bin, ['tunnel', '--url', `http://127.0.0.1:${port}`], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    activeChild = child;
    let buf = '';
    const scan = (chunk: Buffer): void => {
      buf += chunk.toString('utf8');
      const match = buf.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      const tunnelUrl = match?.[0];
      if (tunnelUrl && !announced) {
        announced = true;
        onUrl(tunnelUrl);
      }
      if (buf.length > 8192) buf = buf.slice(-2048);
    };
    child.stdout.on('data', scan);
    child.stderr.on('data', scan);
    child.on('exit', (code) => {
      if (!announced) {
        console.log(`[tunnel] cloudflared berhenti sebelum terhubung (kode ${code}).`);
      }
    });
    child.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ENOENT' && !triedFallback) {
        triedFallback = true;
        const fallback = resolveCloudflaredBin();
        if (fallback !== bin) {
          launch(fallback);
          return;
        }
      }
      console.log(`[tunnel] cloudflared tidak ditemukan (${err.code || err.message}).`);
      console.log(`[tunnel] Jalankan manual: cloudflared tunnel --url http://127.0.0.1:${port}`);
    });
  };

  launch('cloudflared');
  return {
    kill() {
      activeChild?.kill();
    },
  };
}

export interface StartServerOptions {
  port?: number;
  host?: string;
  publicUrl?: string | null;
  tunnel?: boolean;
  testMode?: boolean;
}

export interface StartedServer {
  server: http.Server;
  wss: WebSocketServerHandle;
  rooms: RoomManager;
  port: number;
  localUrl: string;
  lanUrl: string;
  close(): Promise<void>;
}

export async function startServer({
  port = 3000,
  host = '0.0.0.0',
  publicUrl = process.env.PUBLIC_URL || null,
  tunnel = false,
  testMode = process.env.GAME24_TEST_MODE === '1',
}: StartServerOptions = {}): Promise<StartedServer> {
  const lanIp = getLanIp();
  let actualPort = port;
  let tunnelChild: QuickTunnelHandle | null = null;

  const rooms = new RoomManager({
    testMode,
    getDefaultBaseUrl: () => `http://${lanIp}:${actualPort}`,
  });
  if (publicUrl) rooms.setPublicUrl(publicUrl);

  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');

    if (testMode && req.method === 'POST' && url.pathname === '/__test/expire-round') {
      const code = url.searchParams.get('room') || '';
      const ok = rooms.forceExpireBuzzForTest(code);
      res.writeHead(ok ? 200 : 404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok }));
      return;
    }

    if (testMode && req.method === 'POST' && url.pathname === '/__test/expire-explain') {
      const code = url.searchParams.get('room') || '';
      const ok = rooms.forceExpireExplainForTest(code);
      res.writeHead(ok ? 200 : 404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok }));
      return;
    }

    if (testMode && req.method === 'GET' && url.pathname === '/__test/state') {
      const code = String(url.searchParams.get('room') || '').toUpperCase();
      const room = rooms.rooms.get(code);
      if (!room) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(rooms._buildState(room, { role: 'test', playerId: null })));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/rooms') {
      const room = rooms.createRoom();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ roomCode: room.code, hostToken: room.hostToken }));
      return;
    }

    if (url.pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }

    const fileName = ROUTES[url.pathname];
    if (!fileName) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Halaman tidak ditemukan');
      return;
    }

    const filePath = path.join(DIST_DIR, fileName);
    if (!fs.existsSync(filePath)) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`File ${fileName} belum dibuild. Jalankan "node build.mjs" dulu.`);
      return;
    }

    // Serve pre-compressed (Brotli/Gzip) bytes cached in memory: the single
    // HTML bundles shrink ~75% on the wire to visitor phones, still zero deps.
    const stat = fs.statSync(filePath);
    const cacheKey = `${fileName}:${stat.mtimeMs}:${stat.size}`;
    let entry = pageCache.get(cacheKey);
    if (!entry) {
      const raw = fs.readFileSync(filePath);
      entry = {
        raw,
        br: zlib.brotliCompressSync(raw, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 },
        }),
        gz: zlib.gzipSync(raw, { level: 9 }),
        etag: `"${crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16)}"`,
      };
      if (pageCache.size >= 8) pageCache.clear();
      pageCache.set(cacheKey, entry);
    }
    if (req.headers['if-none-match'] === entry.etag) {
      res.writeHead(304, { ETag: entry.etag, 'Cache-Control': 'no-cache' });
      res.end();
      return;
    }
    const accept = String(req.headers['accept-encoding'] || '');
    const encoding = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
    const body = encoding === 'br' ? entry.br : encoding === 'gzip' ? entry.gz : entry.raw;
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      ETag: entry.etag,
      Vary: 'Accept-Encoding',
      'Content-Length': body.length,
      ...(encoding ? { 'Content-Encoding': encoding } : {}),
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  });

  const wss = attachWebSocketServer(server, {
    path: '/ws',
    onConnection: (client) => rooms.attachClient(client),
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const address = server.address();
      if (address && typeof address === 'object') actualPort = address.port;
      resolve();
    });
  });

  if (tunnel) {
    tunnelChild = startQuickTunnel(actualPort, (tunnelUrl) => {
      rooms.setAutoTunnelUrl(tunnelUrl);
      console.log(`Cloudflare Tunnel aktif: ${tunnelUrl}`);
    });
  }

  const localUrl = `http://localhost:${actualPort}`;
  const lanUrl = `http://${lanIp}:${actualPort}`;

  return {
    server,
    wss,
    rooms,
    port: actualPort,
    localUrl,
    lanUrl,
    async close() {
      tunnelChild?.kill();
      rooms.closeAll();
      wss.closeAll();
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

const entryPoint = process.argv[1];
const isMain = entryPoint !== undefined && import.meta.url === pathToFileURL(entryPoint).href;
if (isMain) {
  const args = process.argv.slice(2);
  let port = Number(process.env.PORT || 3000);
  let publicUrl = process.env.PUBLIC_URL || null;
  let tunnel = false;

  for (let i = 0; i < args.length; i++) {
    const next = args[i + 1];
    if (args[i] === '--port' && next) {
      port = Number(next);
      i++;
    } else if (args[i] === '--public-url' && next) {
      publicUrl = next;
      i++;
    } else if (args[i] === '--tunnel') tunnel = true;
  }

  const srv = await startServer({ port, publicUrl, tunnel });
  console.log('===========================================');
  console.log('Server Breakroom aktif!');
  console.log(`Menu Utama Laptop : ${srv.localUrl}`);
  console.log(`Jaringan Lokal    : ${srv.lanUrl}`);
  if (publicUrl) console.log(`URL Publik (QR)   : ${publicUrl}`);
  console.log('Tekan Ctrl+C untuk menghentikan server.');
  console.log('===========================================');
}
