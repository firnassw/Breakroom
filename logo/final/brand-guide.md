# Panduan Singkat Logo — Coping Corner

Identitas visual resmi stan pameran riset **MSPD Kelompok 6 SI-C**. Simbol **Sudut Aman** memadukan huruf **C** luar yang bersudut (*Corner*) dengan huruf **C** dalam yang melingkar (*Coping*) sebagai ruang jeda yang aman dan hangat.

---

## 1. Palet Warna Resmi

| Nama Warna | Kode HEX | Penggunaan Utama |
|---|---|---|
| **Emerald Felt** | `#13412B` | Warna utama C luar di latar terang & latar tile app-icon/favicon |
| **Brass Gold (Latar Terang)** | `#B8831E` | C dalam di atas kertas putih/krem agar kontras tetap tinggi |
| **Brass Gold (Latar Gelap)** | `#D5AB48` | Aksen C dalam di atas latar gelap (*Walnut Deep* / *Emerald Felt*) |
| **Warm Ivory** | `#FBF6EA` | C luar & wordmark di latar gelap |
| **Walnut Deep** | `#140F0B` | Latar gelap meja expo / presentasi / spanduk gelap |
| **Hitam / Putih Solid** | `#000000` / `#FFFFFF` | Cetak dokumen hitam-putih, stempel, atau sablon satu warna |

---

## 2. Daftar File & Kegunaan

- **Simbol master:**
  - `coping-corner-symbol-color.svg` — simbol berwarna untuk latar putih/krem.
  - `coping-corner-symbol-dark.svg` — simbol berwarna untuk latar gelap (*Walnut* / *Emerald*).
  - `coping-corner-symbol-small-dark.svg` — potongan lebih tebal khusus ukuran kecil (`<= 32 px`, dipakai untuk favicon & tile ikon).
- **Lockup (Simbol + Nama):**
  - `coping-corner-horizontal-color.svg` / `coping-corner-horizontal-dark.svg` — header website, slide presentasi, kop dokumen, spanduk memanjang.
  - `coping-corner-stacked-color.svg` / `coping-corner-stacked-dark.svg` — poster stan expo, stiker kotak/bulat, kaos panitia, layar pembuka.
- **Varian siap pakai (`variants/`):**
  - `coping-corner-black.svg`, `coping-corner-white.svg`, `coping-corner-mono-13412B.svg`, `coping-corner-mono-D5AB48.svg`
  - `coping-corner-app-icon.svg` + PNG `512` & `1024 px`
  - `coping-corner-horizontal-black.svg`, `-white.svg`, `-mono-13412B.svg` (`1200 px` PNG)
  - Set web & PWA: `favicon.ico`, `favicon-16/32/48.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `site.webmanifest`.

---

## 3. Aturan Pakai (Biar Tetap Rapi)

- **Ruang Kosong (*Clear Space*):** sisakan jarak kosong di sekeliling logo minimal selebar **1× ketebalan batang C luar** (kira-kira `15%` lebar simbol) dari teks, foto, atau tepi kartu.
- **Ukuran Minimum:**
  - Digital: minimal **`16 px`** untuk simbol saja (wajib pakai varian `favicon` / `small-dark` di `<= 32 px`), minimal **`120 px`** lebar untuk lockup horizontal.
  - Cetak: minimal **`12 mm`** untuk simbol, **`35 mm`** lebar untuk lockup horizontal.
- **Jangan Dilakukan:** jangan memanjangkan/memipihkan proporsi logo, jangan mengubah sudut putar, jangan menaruh warna `#13412B` langsung di atas latar gelap, dan jangan menambah efek drop-shadow/outline tebal baru di luar master.

---

## 4. Catatan Teknis Cetak (*Handover*)

- Seluruh **simbol** (`*-symbol-*.svg`) sudah 100% path vektor tertutup tanpa `<text>`, mask, atau filter sehingga langsung siap cetak/cutting stiker.
- Teks **"Coping Corner"** pada file SVG lockup masih memakai font sistem (`Georgia`) agar ringan dan mudah diedit; sebelum dikirim ke mesin *cutting sticker* atau percetakan offset yang meminta file vektor murni, jalankan **Convert Text to Path / Outline** di Inkscape (`Path > Object to Path`) atau Illustrator (`Type > Create Outlines`).
