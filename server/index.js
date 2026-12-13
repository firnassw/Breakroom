// HTTP + WebSocket server for Expo Hub, Detektif Second Account, and Game Kartu 24 multiplayer.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachWebSocketServer } from './ws.js';
import { RoomManager } from './room.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const ROUTES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/detektif-second-account.html': 'detektif-second-account.html',
  '/game-24.html': 'game-24.html',
  '/buzz.html': 'buzz.html',
};

function getLanIp() {
  const ifaces = os.networkInterfaces();
  const cands = [];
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
  if (cands.length) return cands[0].addr;
  for (const entries of Object.values(ifaces)) {
    for (const info of entries || []) {
      if (info.family === 'IPv4' && !info.internal) return info.address;
    }
  }
  return '127.0.0.1';
}

function resolveCloudflaredBin() {
  const candidates = [
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
    'C:\\Program Files\\cloudflared\\cloudflared.exe',
  ];
  return candidates.find((p) => fs.existsSync(p)) || 'cloudflared';
}

function startQuickTunnel(port, onUrl) {
  let announced = false;
  let activeChild = null;
  let triedFallback = false;

  const launch = (bin) => {
    const child = spawn(bin, ['tunnel', '--url', `http://127.0.0.1:${port}`], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    activeChild = child;
    let buf = '';
    const scan = (chunk) => {
      buf += chunk.toString('utf8');
      const match = buf.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      if (match && !announced) {
        announced = true;
        onUrl(match[0]);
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
    child.on('error', (err) => {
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

export async function startServer({
  port = 3000,
  host = '0.0.0.0',
  publicUrl = process.env.PUBLIC_URL || null,
  tunnel = false,
  testMode = process.env.GAME24_TEST_MODE === '1',
} = {}) {
  const lanIp = getLanIp();
  let actualPort = port;
  let tunnelChild = null;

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

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(filePath).pipe(res);
  });

  const wss = attachWebSocketServer(server, {
    path: '/ws',
    onConnection: (client) => rooms.attachClient(client),
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      actualPort = server.address().port;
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
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const args = process.argv.slice(2);
  let port = Number(process.env.PORT || 3000);
  let publicUrl = process.env.PUBLIC_URL || null;
  let tunnel = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--port' && args[i + 1]) port = Number(args[++i]);
    else if (args[i] === '--public-url' && args[i + 1]) publicUrl = args[++i];
    else if (args[i] === '--tunnel') tunnel = true;
  }

  const srv = await startServer({ port, publicUrl, tunnel });
  console.log('===========================================');
  console.log('Server Coping Corner (MSPD Kelompok 6 SI-C) aktif!');
  console.log(`Menu Utama Laptop : ${srv.localUrl}`);
  console.log(`Jaringan Lokal    : ${srv.lanUrl}`);
  if (publicUrl) console.log(`URL Publik (QR)   : ${publicUrl}`);
  console.log('Tekan Ctrl+C untuk menghentikan server.');
  console.log('===========================================');
}
