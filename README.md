<div align="center">

<img src="logo/breakroom/breakroom-horizontal.svg" alt="Breakroom" width="420" />

**Break sebentar, main sebentar.**

Ruang break digital berisi dua game kecil. Buka halamannya, klik layar komputer retro di meja 3D, lalu pilih game. Tanpa install, tanpa akun.

**[Main sekarang](https://coping-corner.firnaswahid.workers.dev)** · [Versi statis](https://coping-corner.vercel.app)

<br />

<img src="docs/images/homepage-meja-3d.svg" alt="Homepage Breakroom: meja retro 3D dengan komputer CRT" width="840" />

</div>

---

## Tentang Breakroom

Breakroom adalah produk game web ringan untuk jeda singkat. Homepage-nya berupa adegan meja retro 3D (Three.js) dengan komputer CRT di tengah; klik layarnya dan kamera masuk ke menu game yang sederhana. Di dalamnya ada dua game:

- **Detektif Breakroom** — game misteri solo, tiga kasus ringan di ruang break kantor.
- **Kartu 24** — game kartu multiplayer, adu cepat menyusun empat kartu jadi angka 24, HP pemain jadi buzzer.

Semua halaman hasil build adalah file HTML mandiri tanpa ketergantungan CDN eksternal, jadi tetap jalan di jaringan yang memblokir CDN luar.

<img src="docs/images/menu-game.svg" alt="Menu game Breakroom" width="840" />

## Fitur

- **Homepage 3D interaktif** — adegan meja retro real-time, geser untuk melihat sekeliling, klik layar CRT untuk zoom masuk ke menu.
- **Empat tema warna** dan mode siang/malam, plus kontrol volume suara.
- **Tanpa install, tanpa akun** — cukup buka link dan main.
- **Bundle mandiri** — setiap halaman di `dist/` adalah satu file HTML self-contained (esbuild), termasuk Three.js di dalamnya.
- **Server tanpa runtime dependency** — server lokal hanya memakai modul bawaan Node.js, termasuk server WebSocket yang ditulis sendiri.
- **Multiplayer online** — Kartu 24 berjalan di Cloudflare Workers + Durable Objects, satu room per kode.

## Dua Game

### Detektif Breakroom

<img src="docs/images/detektif-tkp.svg" alt="TKP 3D Detektif Breakroom, kasus Bintang di Pantry" width="840" />

Pecahkan tiga misteri ringan di ruang break kantor:

1. **Bintang di Pantry** — catatan misterius di kulkas dan stiker bintang.
2. **Jejak di Taman Kantor** — keranjang piknik dan jejak sepatu di tanah basah.
3. **Halaman yang Hilang** — sobekan halaman buku resep camilan.

Setiap kasus berjalan dalam empat tahap berurutan:

1. **TKP 3D** — jelajahi ruangan 3D dan temukan 6 barang bukti.
2. **Lab Bukti** — cocokkan bukti kunci dengan sampel pembanding.
3. **Interogasi** — tanya tiga terduga, catatan alibi dan petunjuk tercatat otomatis.
4. **Ungkap** — tuduh pelaku berdasarkan bukti yang terkumpul.

Skor maksimal total 450 dengan rating 1–3 bintang. Game ini satu file HTML di bawah 1 MB dan bisa dimainkan luring: buka langsung [`dist/detektif-breakroom.html`](dist/detektif-breakroom.html) tanpa server. Seluruh nama tokoh dan alur kejadian bersifat fiktif.

### Kartu 24

<img src="docs/images/kartu-24-meja.svg" alt="Meja Kartu 24 dengan empat kartu dan buzzer" width="840" />

Game kartu untuk 3 pemain atau lebih. Layar laptop jadi meja utama 3D, setiap HP pemain jadi buzzer pribadi lewat QR code.

Cara main singkat:

1. Host membuat room, pemain bergabung dengan scan QR dari HP.
2. Setiap ronde dibuka empat kartu angka 1–10 (AS = 1). Setiap pembagian sudah diperiksa solver, jadi selalu ada cara membentuk angka 24 dengan `+ − × ÷`.
3. Pemain menekan buzzer di HP saat menemukan caranya. Waktu tekan dan hitung mundur 60 detik dicatat server.
4. Pemain yang menekan paling akhir wajib menunjuk satu pemain lain untuk menjelaskan cara hitungnya. Kalau yang ditunjuk tidak bisa, ia kalah; kalau bisa, penekan terakhir yang kalah.
5. Rumus diverifikasi kalkulator langkah di dalam game, tanpa `eval()`, dan keempat kartu harus dipakai tepat satu kali.

Tersedia juga mode demo melawan bot untuk latihan sendiri.

> **Catatan multiplayer:** Kartu 24 online butuh server WebSocket. Di link utama (Cloudflare Workers) multiplayer jalan penuh. Di versi statis Vercel, hub dan Detektif jalan, tetapi Kartu 24 multiplayer tidak, karena Vercel tidak menjalankan server WebSocket.

## Main di Mana

| Versi | Link | Isi |
| :--- | :--- | :--- |
| Online penuh | https://coping-corner.firnaswahid.workers.dev | Hub + Detektif + Kartu 24 multiplayer |
| Statis | https://coping-corner.vercel.app | Hub + Detektif (Kartu 24 multiplayer tidak jalan) |
| Lokal | `npm run tunnel` atau `npm start` | Semua, dari laptop sendiri |

Nama repo dan subdomain masih memakai nama lama proyek ini; produknya sendiri sudah bernama Breakroom.

## Cara Menjalankan Lokal

Prasyarat: [Node.js](https://nodejs.org/) v22.18 atau lebih baru. Server TypeScript dijalankan langsung lewat type stripping bawaan Node, tanpa langkah compile dan tanpa runtime dependency. Opsional: [`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) untuk link tunnel HTTPS publik.

```bash
# Clone repositori
git clone https://github.com/firnassw/Coping-Corner.git
cd Coping-Corner

# Jalankan server lokal + Cloudflare Quick Tunnel
# (QR buzzer Kartu 24 bisa dipindai dari jaringan mana pun)
npm run tunnel
```

Buka `http://localhost:3000` di browser laptop.

Perintah lain:

```bash
# Hanya jaringan lokal / LAN, tanpa tunnel
npm start

# Ganti port atau tentukan URL publik manual
node server/index.ts --port 8080 --public-url https://contoh-domain.trycloudflare.com

# Pasang devDependencies untuk build dan testing
npm install

# Build ulang semua bundle HTML ke dist/
npm run build

# Cek tipe TypeScript (strict)
npm run typecheck

# Unit tests: QR encoder, logika Detektif, solver dan aturan Kartu 24, room
npm test
```

Pengujian E2E browser ada di `tests/e2e.mjs`, `tests/game24.e2e.mjs`, dan `tests/game24.mp.e2e.mjs` (butuh Chrome/Edge lokal lewat `playwright-core`).

## Tech Stack

- **Three.js** — adegan 3D homepage, TKP Detektif, dan meja Kartu 24, dibundle ke dalam HTML.
- **TypeScript strict** — logika game dan server, dijalankan Node langsung tanpa transpiler.
- **Node.js murni** — server HTTP, server WebSocket RFC 6455 kustom ([`server/ws.ts`](server/ws.ts)), manajemen room ([`server/room.ts`](server/room.ts)), kompresi Brotli/Gzip dari cache memori.
- **esbuild** — bundler satu file HTML per halaman ([`build.mjs`](build.mjs)).
- **QR encoder sendiri** — generator QR Code ISO/IEC 18004 ditulis dari nol di [`game24/src/qr.ts`](game24/src/qr.ts).
- **Cloudflare Workers + Durable Objects** — hosting online dan room multiplayer, memakai logika room yang sama dengan server lokal ([`cloudflare/`](cloudflare/)).
- **Vercel** — hosting versi statis dari folder `dist/`.

Audio efek dan suasana dibuat prosedural di browser, tanpa file audio eksternal.

## Struktur Proyek

```text
.
├── hub/src/        # Homepage 3D Breakroom dan menu game
├── src/            # Game Detektif Breakroom (TKP 3D, Lab, Interogasi, Ungkap)
├── game24/src/     # Game Kartu 24 (meja host 3D, buzzer HP, solver, parser, QR)
├── server/         # Server lokal: HTTP, WebSocket, room, quick tunnel
├── cloudflare/     # Worker + Durable Object untuk versi online
├── dist/           # Bundle HTML hasil build, siap disajikan
├── docs/images/    # Gambar dokumentasi README
├── logo/breakroom/ # Logo Breakroom (symbol, horizontal, favicon)
├── tests/          # Unit tests dan skrip E2E
├── build.mjs       # Skrip build bundle HTML
└── package.json
```

## Deploy

**Cloudflare Workers (online penuh).** Push ke `main` ter-deploy otomatis lewat Workers Builds dengan build command `npm run build` dan deploy command `npx wrangler deploy -c cloudflare/wrangler.toml`. Deploy manual:

```bash
npm run deploy:cf
```

**Vercel (statis).** Root directory `dist`, tanpa build command tambahan karena bundle hasil build sudah ada di repo.

## Identitas Visual

Logo Breakroom adalah **Sudut Ruang**: ruangan isometrik geometris hijau hutan, terakota, dan mustard, tanpa objek literal. Aset logo ada di [`logo/breakroom/`](logo/breakroom/) (symbol, horizontal, favicon). Tipografi memakai Plus Jakarta Sans dan IBM Plex Mono.

| Warna | Kode | Peran |
| :--- | :--- | :--- |
| Hijau hutan | `#2E5E43` | Warna utama logo dan menu |
| Terakota | `#C65D3B` | Aksen dan tombol utama |
| Mustard | `#E9B44C` | Aksen kedua |
| Krem | `#FBF6EA` | Latar terang dan teks di atas gelap |

## Lisensi

[ISC](LICENSE) © 2026 Breakroom contributors.
