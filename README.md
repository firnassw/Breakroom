<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="logo/final/coping-corner-horizontal-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="logo/final/coping-corner-horizontal-color.svg" />
  <img alt="Coping Corner" src="logo/final/coping-corner-horizontal-color.svg" width="420" />
</picture>

**Arena Game Interaktif Pameran Riset MSPD — Kelompok 6 SI-C**

[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522.18-13412B?style=flat-square&logo=node.js&logoColor=FBF6EA)](#cara-menjalankan)
[![Three.js](https://img.shields.io/badge/Three.js-r187%20Bundled-B8831E?style=flat-square)](#arsitektur--keunggulan-teknis)
[![Zero CDN](https://img.shields.io/badge/External%20CDN-0%20Deps-13412B?style=flat-square)](#arsitektur--keunggulan-teknis)
[![Zero Runtime Deps](https://img.shields.io/badge/Runtime%20Dependencies-Pure%20Node.js-140F0B?style=flat-square)](#arsitektur--keunggulan-teknis)

<br />

<img src="docs/images/hub-overview.png" alt="Tampilan Menu Utama Coping Corner" width="840" />

</div>

---

## Tentang Proyek

**Coping Corner** adalah hub permainan web interaktif untuk stan pameran hasil riset **MSPD Kelompok 6 SI-C** mengenai fenomena *second account* Instagram, strategi *coping* stres akademik, dan kesehatan mental mahasiswa. Dirancang khusus untuk perangkat laptop booth expo dan HP pengunjung tanpa ketergantungan internet/CDN eksternal, hub ini menyatukan dua pengalaman bermain di atas satu meja bertema *walnut* dan *emerald felt*.

---

## Dua Permainan Utama

| Detektif Second Account | Kartu 24 Multiplayer |
| :---: | :---: |
| <img src="docs/images/detektif-tkp.png" alt="TKP 3D Kamar Kos Malam" width="420" /> | <img src="docs/images/game24-table.png" alt="Meja Kartu 24 3D" width="420" /> |
| **Game detektif 3D bergaya investigasi kasus** | **Adu cepat hitung 24 dengan buzzer HP real-time** |

### 1. Detektif Second Account
Pemain berperan sebagai detektif kampus yang mengungkap pemilik *second account* misterius di balik **3 kasus berbeda**—masing-masing mengangkat temuan strategi *coping* akademik yang valid dari riset:
- **Kasus 1 — Bintang Tengah Malam** *(Kamar Kos Malam)*: penjadwalan tugas & mencari saran.
- **Kasus 2 — Jejak Pagi** *(Taman Kampus Pagi)*: olahraga & mencari solusi aktif.
- **Kasus 3 — Halaman Terselip** *(Meja Tulis)*: menulis jurnal & mengambil pelajaran.

Setiap kasus berjalan dalam **4 tahap berurutan** yang saling mengunci (*Penangkapan* baru terbuka setelah semua tahap selesai):
1. **TKP 3D:** eksplorasi ruangan 3D interaktif (Three.js, pencahayaan real-time, bayangan, *raycasting*, dan paralaks kamera) untuk menemukan 6 barang bukti.
2. **Lab Bukti:** mencocokkan bukti kunci dengan 3 sampel pembanding.
3. **Interogasi:** tanya-jawab bersama 3 terduga dengan catatan alibi & petunjuk otomatis.
4. **Ungkap Pelaku:** menuduh pelaku berdasarkan bukti yang terkumpul (skor maksimal total **450**, rating 1–3 bintang).

Seluruh aset, potret karakter, audio prosedural, dan library Three.js dibundle menjadi **1 file HTML mandiri (`< 1 MB`)** sehingga tetap bisa dibuka langsung secara luring.

### 2. Kartu 24 Multiplayer
Permainan kartu klasik untuk **3+ pemain** di mana layar laptop menjadi meja utama 3D dan setiap HP pengunjung berubah menjadi buzzer pribadi:

<p align="center">
  <img src="docs/images/game24-phone.png" alt="Tampilan Buzzer HP Pemain" width="240" />
</p>

- **Selalu Solvable:** setiap pembagian 4 kartu (`1–10`, `1 = AS`) diperiksa terlebih dahulu oleh *brute-force solver* agar dipastikan selalu bisa membentuk angka `24`.
- **Buzzer HP via QR Code:** scan QR dari HP lewat jaringan Wi-Fi lokal atau **Cloudflare Quick Tunnel** (`npm run expo`), langsung terhubung ke server tanpa perlu menginstal aplikasi tambahan.
- **Server-Authoritative:** waktu tekan buzzer dan hitung mundur **60 detik** dicatat langsung di server Node.js lewat WebSocket; pemain yang menekan paling akhir wajib menunjuk pemain lain untuk menjelaskan cara hitungnya.
- **Kalkulator Langkah & Parser Aman:** verifikasi rumus tanpa `eval()`, mendukung mode input bertahap (hitung hasil per langkah tanpa repot menulis tanda kurung) serta memastikan keempat kartu dipakai tepat satu kali.
- **Mode Demo vs Bot:** tersedia mode latihan 1 HP (atau laptop) melawan lawan simulasi saat stan sedang sepi.

---

## Arsitektur & Keunggulan Teknis

- **Zero External CDN:** seluruh HTML hasil build di `dist/` sudah *self-contained* (`esbuild`), aman di jaringan kampus yang memblokir CDN luar.
- **Zero Runtime Dependencies:** server HTTP, server WebSocket (**RFC 6455** kustom di [`server/ws.ts`](server/ws.ts)), dan manajemen room ([`server/room.ts`](server/room.ts)) dibangun memakai modul bawaan Node.js saja—langsung jalan setelah clone.
- **QR Encoder TypeScript:** generator QR Code ISO/IEC 18004 (Byte mode, ECC Level M, Versi 1–10) ditulis dari nol di [`game24/src/qr.ts`](game24/src/qr.ts) lengkap dengan verifikasi Reed-Solomon.
- **TypeScript Strict:** server dan seluruh logika game (`server/`, `src/game.ts`, `src/data.ts`, logika `game24/src/`) bertipe strict dan dicek dengan `npm run typecheck`; sintaksnya erasable sehingga Node menjalankannya langsung tanpa transpiler dan tanpa runtime dependency.
- **Kompresi Brotli/Gzip:** server menyajikan bundle HTML terkompresi dari cache memori (modul `zlib` bawaan) plus ETag, sehingga transfer ke HP pengunjung turun sekitar 75% (mis. Kartu 24: 676 KB → 158 KB).
- **Prosedural Audio & Three.js:** efek suara dan suasana ruangan 3D dirender ringan langsung di browser.

---

## Demo Publik

- **Online penuh (hub + Detektif + Kartu 24 multiplayer):** disiapkan untuk **Cloudflare Workers + Durable Objects** (gratis, tanpa kartu kredit) di folder [`cloudflare/`](cloudflare/). Worker menyajikan bundle statis `dist/` dan setiap room Kartu 24 berjalan di satu Durable Object per kode room, memakai logika room yang sama persis dengan server lokal ([`server/room.ts`](server/room.ts)): token host rahasia, maks 12 pemain, timer server-authoritative, aturan penekan terakhir menunjuk. Live di https://coping-corner.firnaswahid.workers.dev — multiplayer Kartu 24 online jalan di sana dan QR buzzer otomatis mengarah ke URL tersebut. Agar auto-deploy tiap push ke `main`, hubungkan repo ini di dashboard Cloudflare (Workers & Pages > coping-corner > Settings > Build / Workers Builds) dengan build command `npm run build` dan deploy command `npx wrangler deploy -c cloudflare/wrangler.toml`.
- **Hub + Detektif statis:** juga live di https://coping-corner.vercel.app (Vercel, root directory `dist`). Di sana Kartu 24 multiplayer tidak jalan karena Vercel tidak menjalankan server WebSocket; pakai URL Cloudflare untuk main online.
- **Expo offline tetap jalan seperti biasa:** `npm run expo` di laptop booth (server Node lokal + Cloudflare Quick Tunnel), tanpa internet pun LAN tetap bisa.

## Cara Menjalankan

**Prasyarat:** [Node.js](https://nodejs.org/) v22.18 atau lebih baru (server TypeScript dijalankan langsung lewat type stripping bawaan Node, tanpa langkah compile). *(Opsional: [`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) bila ingin membuat link tunnel HTTPS publik untuk QR Kartu 24 tanpa Wi-Fi yang sama.)*

```bash
# 1. Clone repositori
git clone https://github.com/firnassw/Coping-Corner.git
cd Coping-Corner

# 2. Jalankan langsung mode Expo (server lokal + otomatis buka Cloudflare Quick Tunnel)
npm run expo
```

Buka **`http://localhost:3000`** di browser laptop. Untuk **Detektif Second Account**, Anda bahkan bisa langsung membuka [`dist/detektif-second-account.html`](dist/detektif-second-account.html) secara luring tanpa menyalakan server.

### Mode Lain & Pengembangan

```bash
# Jalankan hanya di jaringan lokal / LAN (tanpa tunnel)
npm start

# Ganti port atau tentukan URL publik manual
node server/index.ts --port 8080 --public-url https://contoh-domain.trycloudflare.com

# Pasang devDependencies (esbuild, three, playwright-core) untuk rebuild & testing
npm install

# Build ulang semua bundle HTML ke dist/
npm run build

# Jalankan unit tests (QR encoder, logika Detektif, solver & aturan Kartu 24)
npm test
```

> Pengujian E2E browser lengkap tersedia di `tests/e2e.mjs`, `tests/game24.e2e.mjs`, dan `tests/game24.mp.e2e.mjs` (membutuhkan Chrome/Edge lokal via `playwright-core`).

---

## Struktur Proyek

```text
Coping-Corner/
├── hub/src/          # Menu utama (Dark Walnut & Emerald Felt Hub)
├── src/              # Sumber game Detektif Second Account (Three.js TKP, Lab, Interogasi)
├── game24/src/       # Sumber Kartu 24 (host 3D, buzzer HP, solver, parser, QR encoder)
├── server/           # Server HTTP + WebSocket RFC 6455 + manager room & quick tunnel
├── dist/             # Bundle HTML produksi siap pakai (zero CDN)
├── logo/final/       # Brand kit resmi Coping Corner (SVG, PNG, web-icons, brand guide)
├── tests/            # Unit tests & skrip verifikasi E2E
├── docs/images/      # Cuplikan layar dokumentasi
└── build.mjs         # Skrip bundler single-file HTML berbasis esbuild
```

---

## Identitas Visual

Logo **Sudut Aman** memadukan **C** luar yang bersudut (*Corner*) dan **C** dalam yang melingkar (*Coping*) sebagai simbol ruang jeda yang aman.

| Warna | Kode HEX | Peran |
| :--- | :--- | :--- |
| **Emerald Felt** | `#13412B` | Warna utama simbol terang & latar tile ikon |
| **Brass Gold** | `#B8831E` / `#D5AB48` | Aksen C dalam (latar terang / latar gelap) |
| **Warm Ivory** | `#FBF6EA` | Teks & simbol utama di atas latar gelap |
| **Walnut Deep** | `#140F0B` | Latar meja kayu gelap hub utama |

Lihat aset siap cetak dan aturan pemakaian lengkap di **[Panduan Brand](logo/final/brand-guide.md)** atau buka **[Papan Presentasi Brand](logo/final/presentation.html)**.

---

## Tim & Catatan Riset

Dikembangkan oleh **MSPD Kelompok 6 SI-C** untuk pameran riset kesehatan mental mahasiswa.

Anggota kelompok: Muhammad Fakhir Andito (ketua), Wahid Firnas Atsal, Mahdiya Arkaris Putri, Najwa Alifa Ramadhani, Azizah Azzahra Ramadhani Adnan, dan Deavera Nirwana. Seluruh nama tokoh, akun, dan alur kejadian di dalam *Detektif Second Account* bersifat **fiktif**.
