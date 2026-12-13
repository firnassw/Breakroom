// Story content for the three cases. All names and events are fictional.
// Coping strategies come only from the research's valid list.

export type CopingKey =
  | 'jadwal'
  | 'saran'
  | 'olahraga'
  | 'solusi'
  | 'jurnal'
  | 'pelajaran';

export interface CaseClient {
  name: string;
  role: string;
}

export interface CaseAccount {
  handle: string;
  posted: string;
  caption: string;
  second: string;
  photo: string;
}

export interface CaseItem {
  id: string;
  name: string;
  key?: boolean;
}

export interface LabTrait {
  id: string;
  label: string;
}

export interface LabSample {
  id: string;
  source: string;
  values: Record<string, string>;
}

export interface CaseLab {
  evidence: string;
  intro: string;
  traits: LabTrait[];
  values: Record<string, string>;
  samples: LabSample[];
  correct: string;
  tutorialLens?: string;
  result: string;
}

export interface SuspectQA {
  q: string;
  a: string;
  note: string;
}

export interface Suspect {
  id: string;
  name: string;
  role: string;
  qa: SuspectQA[];
}

export interface CopingAnswer {
  correct: CopingKey[];
  options: CopingKey[];
}

export interface RevealLine {
  who: string;
  text: string;
}

export interface CopingCard {
  title: string;
  body: string;
  tip: string;
  stat: string;
}

export interface CaseData {
  id: string;
  no: number;
  title: string;
  place: string;
  time: string;
  tutorial?: boolean;
  client: CaseClient;
  account: CaseAccount;
  request: string;
  startNote: string;
  items: CaseItem[];
  lab: CaseLab;
  suspects: Suspect[];
  culprit: string;
  coping: CopingAnswer;
  wrongSuspect: Record<string, string>;
  wrongCoping: string;
  reveal: RevealLine[];
  card: CopingCard;
}

export interface Difficulty {
  missPenalty: number;
  hintCost: number;
  freeHints: number;
  comboWindow: number;
  firstGlint: boolean;
}

export interface Closing {
  title: string;
  body: string;
  credit: string;
}

export const COPING: Record<CopingKey, string> = {
  jadwal: 'Menyusun jadwal',
  saran: 'Mencari saran',
  olahraga: 'Berolahraga',
  solusi: 'Mencari solusi',
  jurnal: 'Menulis jurnal',
  pelajaran: 'Mengambil pelajaran',
};

export const CASES: CaseData[] = [
  {
    id: 'kos',
    no: 1,
    title: 'Bintang Tengah Malam',
    place: 'Ruang belajar bersama, Kos Melati',
    time: '23.40',
    tutorial: true,
    client: { name: 'Sinta', role: 'Ketua Kos Melati' },
    account: {
      handle: '@bintangkecil.malam',
      posted: 'Diunggah pukul 23.24',
      caption: 'UTS minggu depan, 3 tugas numpuk. Ada yang punya tips bagi waktu? pls',
      second: 'capek banget minggu ini.',
      photo: 'Foto planner penuh stiker bintang, berlatar ruang belajar bersama.',
    },
    request:
      'Akun ini di-follow semua anak kos, tapi nggak ada yang tahu punya siapa. Postingan terakhirnya bikin aku khawatir. Tolong cari tahu siapa dia. Aku cuma mau nemenin, bukan marahin.',
    startNote: 'Foto diunggah pukul 23.24 dari ruang belajar bersama.',
    items: [
      { id: 'kalender', name: 'Kalender penuh deadline' },
      { id: 'stiker', name: 'Lembar stiker bintang', key: true },
      { id: 'catatan', name: "Catatan 'tanya Kak Tio'" },
      { id: 'mug', name: 'Mug kopi' },
      { id: 'charger', name: 'Charger HP' },
      { id: 'kunci', name: 'Kunci berbandul beruang' },
    ],
    lab: {
      evidence: 'Lembar stiker bintang',
      intro: 'Stiker di TKP sama dengan stiker di foto akun misterius. Cocokkan dengan 3 sampel stiker dari kamar-kamar kos.',
      traits: [
        { id: 'bentuk', label: 'Bentuk' },
        { id: 'warna', label: 'Warna' },
        { id: 'ukuran', label: 'Ukuran' },
      ],
      values: { bentuk: 'Bintang 5 sudut', warna: 'Emas', ukuran: '1,5 cm' },
      samples: [
        { id: 'A', source: 'Planner di meja kamar 3', values: { bentuk: 'Bintang 5 sudut', warna: 'Emas', ukuran: '1,5 cm' } },
        { id: 'B', source: 'Binder kuliah dari kamar 5', values: { bentuk: 'Hati', warna: 'Emas', ukuran: '1,5 cm' } },
        { id: 'C', source: 'Laptop di kamar 7', values: { bentuk: 'Bintang 5 sudut', warna: 'Perak', ukuran: '2,5 cm' } },
      ],
      correct: 'A',
      tutorialLens: 'bentuk',
      result: 'Sampel A cocok: stiker dari planner di meja kamar 3.',
    },
    suspects: [
      {
        id: 'rani',
        name: 'Rani',
        role: 'Penghuni kamar 3, Akuntansi',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: 'Di ruang belajar bersama sampai sekitar setengah dua belas. Habis itu balik ke kamar 3.',
            note: 'Rani ada di ruang belajar sampai ±23.30.',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Aku tulis semua deadline di planner, kasih stiker biar kelihatan mana yang udah beres. Kalau mentok, aku tanya kakak tingkat yang udah lulus matkul itu.',
            note: 'Rani: planner berstiker + tanya kakak tingkat.',
          },
          {
            q: 'Tunjukkan bukti: stiker bintang',
            a: 'Itu... um, kayak stiker di planner-ku. Tapi banyak kok yang punya stiker begitu.',
            note: 'Rani mengakui stiker itu mirip milik planner-nya.',
          },
        ],
      },
      {
        id: 'dinda',
        name: 'Dinda',
        role: 'Penghuni kamar 5, Biologi',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: 'Nonton film bareng Maya di kamar 7 sampai jam satu. Ada foto kami berdua jam 00.12 di galeriku.',
            note: 'Dinda di kamar 7 bersama Maya sampai ±01.00 (ada foto).',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Aku tidur cukup dulu. Besok pagi baru dipikirin pelan-pelan.',
            note: 'Dinda: istirahat dulu. Tidak memakai planner.',
          },
          {
            q: 'Tunjukkan bukti: stiker bintang',
            a: 'Stiker bintang? Koleksiku stiker hati, buat binder. Nih, lihat.',
            note: 'Stiker Dinda berbentuk hati.',
          },
        ],
      },
      {
        id: 'maya',
        name: 'Maya',
        role: 'Penghuni kamar 7, DKV',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: 'Sama Dinda di kamarku, nonton. Dia ketiduran duluan, hampir jam satu.',
            note: 'Maya di kamar 7 bersama Dinda sampai ±01.00.',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Dengerin musik kenceng-kenceng sambil gambar.',
            note: 'Maya: musik + menggambar.',
          },
          {
            q: 'Tunjukkan bukti: stiker bintang',
            a: 'Stiker bintangku warna perak, gede-gede, buat laptop. Yang ini kecil banget.',
            note: 'Stiker Maya perak dan besar.',
          },
        ],
      },
    ],
    culprit: 'rani',
    coping: { correct: ['jadwal', 'saran'], options: ['jadwal', 'olahraga', 'saran', 'jurnal'] },
    wrongSuspect: {
      dinda: 'Sampel B (stiker hati) tidak cocok, dan Dinda ada di kamar 7 saat foto diunggah pukul 23.24.',
      maya: 'Sampel C (stiker perak, besar) tidak cocok, dan Maya ada di kamar 7 saat foto diunggah.',
    },
    wrongCoping: "Lihat lagi bukti di TKP: kalender penuh deadline dan catatan 'tanya Kak Tio'.",
    reveal: [
      { who: 'rani', text: 'Iya... itu akunku. Maaf bikin khawatir.' },
      { who: 'rani', text: 'Minggu ini tugasnya numpuk banget. Aku malu nanya di akun utama, takut dikira nggak bisa apa-apa.' },
      { who: 'rani', text: 'Di akun kedua aku susun jadwal, terus minta tips ke kakak tingkat. Banyak yang bales, dan itu ngebantu banget.' },
      { who: 'client', text: 'Mulai besok kita belajar bareng, ya. Kamu nggak sendirian.' },
    ],
    card: {
      title: 'Menyusun jadwal & mencari saran',
      body: 'Dalam riset kami, menyusun jadwal dan mencari saran dari orang lain termasuk strategi coping yang dipakai mahasiswa untuk mengelola stres akademik.',
      tip: 'Coba: tulis 3 deadline terdekatmu, lalu tanya satu orang yang pernah melewatinya.',
      stat: '', // isi dengan angka temuan riset kalian, mis. "xx% responden ..."
    },
  },
  {
    id: 'taman',
    no: 2,
    title: 'Jejak di Taman Pagi',
    place: 'Taman Kampus',
    time: '06.15',
    client: { name: 'Raka', role: 'Ketua kelas' },
    account: {
      handle: '@lari.dulu.aja',
      posted: 'Diunggah pukul 06.02',
      caption: 'IPK turun. Lari dulu biar kepala jernih, abis itu susun rencana.',
      second: 'satu-satu dulu.',
      photo: 'Foto jalan setapak taman kampus yang masih basah.',
    },
    request:
      'Akun ini muncul di explore anak kelas kita. Kayaknya dia lagi down soal nilai. Aku pengin tahu siapa, biar bisa ngajak belajar bareng.',
    startNote: 'Foto diunggah pukul 06.02 dari jalan setapak taman.',
    items: [
      { id: 'jejak', name: 'Jejak sepatu di tanah basah', key: true },
      { id: 'botol', name: 'Botol minum biru' },
      { id: 'earphone', name: 'Earphone putih' },
      { id: 'rencana', name: "Kertas 'rencana perbaikan nilai'" },
      { id: 'handuk', name: 'Handuk kecil' },
      { id: 'daun', name: 'Daun berbentuk hati' },
    ],
    lab: {
      evidence: 'Cetakan jejak sepatu',
      intro: 'Jejak di tanah basah dibuat tepat sebelum foto diunggah. Cocokkan dengan 3 sampel sepatu yang ditemukan di sekitar kampus.',
      traits: [
        { id: 'pola', label: 'Pola sol' },
        { id: 'ukuran', label: 'Ukuran' },
        { id: 'langkah', label: 'Kedalaman jejak' },
      ],
      values: { pola: 'Zigzag', ukuran: '42', langkah: 'Dalam di ujung (berlari)' },
      samples: [
        { id: 'A', source: 'Sepatu dari loker gym No. 12', values: { pola: 'Zigzag', ukuran: '42', langkah: 'Dalam di ujung (berlari)' } },
        { id: 'B', source: 'Sepatu dari tas UKM futsal', values: { pola: 'Pul bulat', ukuran: '42', langkah: 'Rata (berjalan)' } },
        { id: 'C', source: 'Sepatu dari parkiran sepeda', values: { pola: 'Zigzag', ukuran: '39', langkah: 'Rata (berjalan)' } },
      ],
      correct: 'A',
      result: 'Sampel A cocok: sepatu dari loker gym No. 12.',
    },
    suspects: [
      {
        id: 'bima',
        name: 'Bima',
        role: 'Teknik Sipil, semester 5',
        qa: [
          {
            q: 'Tadi pagi kamu di mana?',
            a: 'Keliling taman, kayak biasa. Loker gym nomor 12 itu punyaku, aku ganti baju di situ.',
            note: 'Bima di taman pagi ini; pemilik loker gym No. 12.',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Lari 20 menit dulu biar kepala adem. Habis itu aku tulis langkah-langkah yang bisa aku lakuin. Minggu ini aku udah janjian sama dosen wali.',
            note: 'Bima: lari + menyusun langkah perbaikan, konsultasi dosen wali.',
          },
          {
            q: 'Tunjukkan bukti: cetakan jejak sepatu',
            a: 'Jejak... ya, banyak yang lari di situ, sih.',
            note: 'Bima tidak menyangkal jejak itu.',
          },
        ],
      },
      {
        id: 'fajar',
        name: 'Fajar',
        role: 'Manajemen, anggota UKM futsal',
        qa: [
          {
            q: 'Tadi pagi kamu di mana?',
            a: 'Nginep di sekre UKM futsal. Satpam yang jaga sampai jam setengah tujuh bilang aku belum keluar.',
            note: 'Fajar di sekre UKM sampai ±06.30 (dikonfirmasi satpam).',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Main game sebentar buat reset kepala, terus tidur.',
            note: 'Fajar: main game untuk istirahat.',
          },
          {
            q: 'Tunjukkan bukti: cetakan jejak sepatu',
            a: 'Sepatuku sepatu futsal, solnya bulat-bulat gitu. Bukan zigzag.',
            note: 'Sepatu Fajar bersol pul bulat.',
          },
        ],
      },
      {
        id: 'yoga',
        name: 'Yoga',
        role: 'Sastra Inggris, semester 3',
        qa: [
          {
            q: 'Tadi pagi kamu di mana?',
            a: 'Baru nyampe kampus jam 06.40, naik sepeda. Ada di CCTV parkiran.',
            note: 'Yoga tiba 06.40 (CCTV parkiran sepeda).',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Main gitar. Lumayan bikin tenang.',
            note: 'Yoga: main gitar.',
          },
          {
            q: 'Tunjukkan bukti: cetakan jejak sepatu',
            a: 'Sepatuku ukuran 39. Kakiku kecil, sering diledek.',
            note: 'Sepatu Yoga ukuran 39.',
          },
        ],
      },
    ],
    culprit: 'bima',
    coping: { correct: ['olahraga', 'solusi'], options: ['olahraga', 'jadwal', 'solusi', 'pelajaran'] },
    wrongSuspect: {
      fajar: 'Sampel B (sol pul futsal) tidak cocok, dan Fajar masih di sekre UKM saat foto diunggah pukul 06.02.',
      yoga: 'Sampel C (ukuran 39) tidak cocok, dan Yoga baru tiba pukul 06.40.',
    },
    wrongCoping: "Lihat lagi bukti di TKP: jejak lari, handuk, dan kertas 'rencana perbaikan nilai'.",
    reveal: [
      { who: 'bima', text: 'Iya, itu aku. Nilaiku turun semester ini, dan aku nggak mau anak-anak tahu.' },
      { who: 'bima', text: 'Tiap pagi aku lari dulu. Pas kepala udah jernih, aku cari jalan keluarnya: bikin daftar langkah, terus janjian sama dosen wali.' },
      { who: 'bima', text: 'Akun itu jadi catatan progresku. Biar aku lihat sendiri kalau aku lagi bergerak maju.' },
      { who: 'client', text: 'Besok lari bareng, yuk. Habis itu kita bahas tugas bareng.' },
    ],
    card: {
      title: 'Berolahraga & mencari solusi',
      body: 'Dalam riset kami, berolahraga dan mencari solusi atas masalah termasuk strategi coping yang dipakai mahasiswa untuk mengelola stres akademik.',
      tip: 'Coba: gerak 15 menit, lalu tulis satu langkah kecil yang bisa kamu lakukan hari ini.',
      stat: '',
    },
  },
  {
    id: 'meja',
    no: 3,
    title: 'Halaman yang Hilang',
    place: 'Meja tulis di sekretariat himpunan',
    time: '21.10',
    client: { name: 'Dimas', role: 'Teman sekelompok presentasi' },
    account: {
      handle: '@halaman.sunyi',
      posted: 'Diunggah pukul 20.45',
      caption: 'Presentasi kemarin berantakan. Aku tulis apa yang salah, biar next time lebih siap.',
      second: '3 hal yang aku pelajari.',
      photo: 'Foto sobekan halaman jurnal di atas meja sekretariat.',
    },
    request:
      'Habis presentasi kemarin, akun ini posting sobekan kertas. Akunnya di-follow anak himpunan. Aku khawatir sama salah satu dari kami.',
    startNote: 'Foto diunggah pukul 20.45 dari meja sekretariat himpunan.',
    items: [
      { id: 'halaman', name: 'Halaman jurnal sobek', key: true },
      { id: 'pulpen', name: 'Pulpen tinta hijau' },
      { id: 'pembatas', name: 'Pembatas buku' },
      { id: 'slide', name: 'Slide presentasi penuh coretan' },
      { id: 'teh', name: 'Teh dalam toples kaca' },
      { id: 'klip', name: 'Penjepit kertas bentuk kucing' },
    ],
    lab: {
      evidence: 'Halaman jurnal sobek',
      intro: 'Sobekan ini sama dengan foto akun misterius. Cocokkan dengan 3 buku yang ditemukan.',
      traits: [
        { id: 'kertas', label: 'Pola kertas' },
        { id: 'tinta', label: 'Warna tinta' },
        { id: 'sobekan', label: 'Bentuk sobekan' },
      ],
      values: { kertas: 'Titik-titik (dotted)', tinta: 'Hijau', sobekan: 'Pas dengan bekas sobekan' },
      samples: [
        { id: 'A', source: 'Jurnal bersampul krem di rak sekretariat', values: { kertas: 'Titik-titik (dotted)', tinta: 'Hijau', sobekan: 'Pas dengan bekas sobekan' } },
        { id: 'B', source: 'Buku catatan dari tas presentasi', values: { kertas: 'Bergaris', tinta: 'Hijau', sobekan: 'Tidak ada halaman hilang' } },
        { id: 'C', source: 'Buku sketsa dari loker stadion', values: { kertas: 'Titik-titik (dotted)', tinta: 'Hitam', sobekan: 'Tidak ada halaman hilang' } },
      ],
      correct: 'A',
      result: 'Sampel A cocok: jurnal bersampul krem di rak sekretariat.',
    },
    suspects: [
      {
        id: 'laras',
        name: 'Laras',
        role: 'Sistem Informasi, anggota himpunan',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: 'Di sekre sampai jam sembilan, beresin bahan presentasi kemarin. Jurnalku biasanya kutaruh di rak situ.',
            note: 'Laras di sekretariat sampai ±21.00; jurnalnya di rak sekre.',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Aku nulis. Apa yang kejadian, gimana rasanya, terus apa yang bisa aku pelajari biar besok lebih baik.',
            note: 'Laras: menulis jurnal + mengambil pelajaran.',
          },
          {
            q: 'Tunjukkan bukti: halaman jurnal sobek',
            a: '...Halaman jurnalku memang hilang satu. Aku kira jatuh di jalan.',
            note: 'Laras: satu halaman jurnalnya hilang.',
          },
        ],
      },
      {
        id: 'nadia',
        name: 'Nadia',
        role: 'Sistem Informasi, sekelompok dengan Laras',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: "Pulang jam tujuh. Ada di chat grup: 'aku cabut duluan ya'.",
            note: 'Nadia pulang 19.00 (chat grup).',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Aku bikin jadwal ulang semuanya, biar kerasa terkendali lagi.',
            note: 'Nadia: menyusun jadwal.',
          },
          {
            q: 'Tunjukkan bukti: halaman jurnal sobek',
            a: 'Aku pakai buku bergaris buat catatan kuliah. Itu kertas titik-titik, kan?',
            note: 'Buku Nadia bergaris.',
          },
        ],
      },
      {
        id: 'putri',
        name: 'Putri',
        role: 'Teknik Industri, sering pakai sekre',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: 'Latihan lari di stadion sampai jam sembilan. Pelatih bisa konfirmasi.',
            note: 'Putri di stadion sampai 21.00 (pelatih).',
          },
          {
            q: 'Kalau lagi stres kuliah, biasanya ngapain?',
            a: 'Jogging. Keringetan dikit, pikiran jadi lega.',
            note: 'Putri: berolahraga.',
          },
          {
            q: 'Tunjukkan bukti: halaman jurnal sobek',
            a: 'Buku sketsaku memang titik-titik, tapi aku selalu nulis pakai pulpen hitam.',
            note: 'Buku Putri dotted, tinta hitam.',
          },
        ],
      },
    ],
    culprit: 'laras',
    coping: { correct: ['jurnal', 'pelajaran'], options: ['jurnal', 'saran', 'pelajaran', 'olahraga'] },
    wrongSuspect: {
      nadia: 'Sampel B (buku bergaris) tidak cocok, dan Nadia sudah pulang pukul 19.00.',
      putri: 'Sampel C (tinta hitam) tidak cocok, dan Putri di stadion saat foto diunggah pukul 20.45.',
    },
    wrongCoping: "Lihat lagi bukti di TKP: halaman jurnal dan slide presentasi penuh coretan perbaikan.",
    reveal: [
      { who: 'laras', text: 'Itu halamanku. Presentasi kemarin aku blank di depan dosen, rasanya pengin hilang aja.' },
      { who: 'laras', text: 'Malamnya aku tulis semua: apa yang salah, apa yang aku rasain, dan tiga hal yang bisa aku pelajari.' },
      { who: 'laras', text: 'Aku posting di akun kedua karena di situ nggak ada yang nge-judge. Nulis bikin aku lebih tenang.' },
      { who: 'client', text: 'Presentasi berikutnya kita latihan bareng dulu, ya. Bagian kamu aku temenin.' },
    ],
    card: {
      title: 'Menulis jurnal & mengambil pelajaran',
      body: 'Dalam riset kami, menulis jurnal dan mengambil pelajaran dari pengalaman termasuk strategi coping yang dipakai mahasiswa untuk mengelola stres akademik.',
      tip: 'Coba: tulis satu kejadian hari ini dan satu hal yang kamu pelajari darinya.',
      stat: '',
    },
  },
];

// Difficulty curve (game-feel + level-design: teach where failure is cheap).
export const DIFFICULTY: Difficulty[] = [
  { missPenalty: 0, hintCost: 3, freeHints: 1, comboWindow: 6, firstGlint: true },
  { missPenalty: 2, hintCost: 5, freeHints: 0, comboWindow: 5, firstGlint: false },
  { missPenalty: 3, hintCost: 8, freeHints: 0, comboWindow: 5, firstGlint: false },
];

export const CLOSING: Closing = {
  title: 'Butuh teman cerita?',
  body: 'Stres akademik itu wajar. Kalau mulai terasa berat, ceritakan ke teman, dosen wali, atau layanan konseling kampus.',
  credit: 'Hasil riset MSPD Kelompok 6 SI-C. Semua tokoh dan kejadian dalam game ini fiktif.',
};
