// Story content for the three Breakroom cases. All names and events are fictional.
// Each case ends with two deductions: who did it, and the two things they
// were actually doing (the "actions" the evidence points to).

export type ActionKey =
  | 'kejutan'
  | 'label'
  | 'piknik'
  | 'kopi'
  | 'resep'
  | 'hias'
  | 'bersih'
  | 'latihan';

export interface CaseClient {
  name: string;
  role: string;
}

export interface CaseNote {
  label: string;
  found: string;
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

export interface ActionAnswer {
  correct: ActionKey[];
  options: ActionKey[];
}

export interface RevealLine {
  who: string;
  text: string;
}

export interface FindingCard {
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
  note: CaseNote;
  request: string;
  startNote: string;
  items: CaseItem[];
  lab: CaseLab;
  suspects: Suspect[];
  culprit: string;
  answer: ActionAnswer;
  wrongSuspect: Record<string, string>;
  wrongAnswer: string;
  reveal: RevealLine[];
  card: FindingCard;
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

export const ACTIONS: Record<ActionKey, string> = {
  kejutan: 'Menyiapkan kejutan',
  label: 'Memberi label camilan',
  piknik: 'Menyiapkan piknik pagi',
  kopi: 'Membuat kopi untuk tim',
  resep: 'Menyalin resep camilan',
  hias: 'Menghias ruang break',
  bersih: 'Merapikan pantry',
  latihan: 'Latihan lari pagi',
};

export const CASES: CaseData[] = [
  {
    id: 'pantry',
    no: 1,
    title: 'Bintang di Pantry',
    place: 'Ruang break kantor, lantai 3',
    time: '20.40',
    tutorial: true,
    client: { name: 'Sinta', role: 'Pengelola ruang break' },
    note: {
      label: 'Catatan di kulkas',
      found: 'Ditemukan pukul 20.24',
      caption: 'Besok pagi jangan buka kulkas dulu ya. Ada yang lagi disiapkan.',
      second: 'diam-diam aja dulu.',
      photo: 'Foto catatan kecil ditempel stiker bintang emas di pintu kulkas.',
    },
    request:
      'Tadi malam ada yang masuk ruang break diam-diam, nempel catatan ini di kulkas, terus pergi. Besok ulang tahun kantor kita, jadi aku curiga ini kejutan. Tolong cari tahu siapa, biar aku bisa bantu tanpa merusak kejutannya.',
    startNote: 'Catatan ditempel di kulkas pukul 20.24, ruang break sudah sepi.',
    items: [
      { id: 'kalender', name: 'Jadwal piket pantry' },
      { id: 'stiker', name: 'Lembar stiker bintang', key: true },
      { id: 'catatan', name: "Catatan 'tanya Tio soal kue'" },
      { id: 'mug', name: 'Mug kopi masih hangat' },
      { id: 'charger', name: 'Charger HP tertinggal' },
      { id: 'kunci', name: 'Kunci loker berbandul beruang' },
    ],
    lab: {
      evidence: 'Lembar stiker bintang',
      intro: 'Stiker di kulkas sama dengan stiker yang tertinggal di meja pantry. Cocokkan dengan 3 sampel stiker dari laci meja tim.',
      traits: [
        { id: 'bentuk', label: 'Bentuk' },
        { id: 'warna', label: 'Warna' },
        { id: 'ukuran', label: 'Ukuran' },
      ],
      values: { bentuk: 'Bintang 5 sudut', warna: 'Emas', ukuran: '1,5 cm' },
      samples: [
        { id: 'A', source: 'Buku catatan di meja Rani', values: { bentuk: 'Bintang 5 sudut', warna: 'Emas', ukuran: '1,5 cm' } },
        { id: 'B', source: 'Map arsip di meja Dinda', values: { bentuk: 'Hati', warna: 'Emas', ukuran: '1,5 cm' } },
        { id: 'C', source: 'Laptop di meja Maya', values: { bentuk: 'Bintang 5 sudut', warna: 'Perak', ukuran: '2,5 cm' } },
      ],
      correct: 'A',
      tutorialLens: 'bentuk',
      result: 'Sampel A cocok: stiker dari buku catatan di meja Rani.',
    },
    suspects: [
      {
        id: 'rani',
        name: 'Rani',
        role: 'Admin operasional',
        qa: [
          {
            q: 'Tadi malam kamu di mana?',
            a: 'Di ruang break sampai sekitar setengah sembilan. Habis itu pulang, naik ojek online.',
            note: 'Rani di ruang break sampai ±20.30.',
          },
          {
            q: 'Biasanya kamu ngapain di ruang break?',
            a: 'Aku yang paling sering beresin pantry. Camilan di kulkas kukasih label nama dan tanggal, pakai stiker bintang biar kelihatan mana yang buat besok. Kalau soal kue, biasanya aku tanya Tio, dia yang tahu toko langganan kita.',
            note: 'Rani: memberi label camilan berstiker bintang + tanya Tio soal kue.',
          },
          {
            q: 'Tunjukkan bukti: stiker bintang',
            a: 'Itu... mirip stiker di buku catatanku. Tapi banyak kok yang punya stiker begitu.',
            note: 'Rani mengakui stiker itu mirip milik buku catatannya.',
          },
        ],
      },
      {
        id: 'dinda',
        name: 'Dinda',
        role: 'Desainer grafis',
        qa: [
          {
            q: 'Tadi malam kamu di mana?',
            a: 'Nonton bareng Maya di ruang santai sampai jam sembilan lewat. Ada foto kami berdua jam 20.12.',
            note: 'Dinda di ruang santai bersama Maya sampai ±21.00 (ada foto).',
          },
          {
            q: 'Biasanya kamu ngapain di ruang break?',
            a: 'Bikin kopi, terus duduk di pojok dekat jendela. Pantry bukan wilayahku, hehe.',
            note: 'Dinda: membuat kopi. Tidak mengurus pantry.',
          },
          {
            q: 'Tunjukkan bukti: stiker bintang',
            a: 'Stiker bintang? Punyaku stiker hati, buat map arsip. Nih, lihat.',
            note: 'Stiker Dinda berbentuk hati.',
          },
        ],
      },
      {
        id: 'maya',
        name: 'Maya',
        role: 'Editor video',
        qa: [
          {
            q: 'Tadi malam kamu di mana?',
            a: 'Sama Dinda di ruang santai, nonton. Dia ketiduran duluan, hampir jam sembilan.',
            note: 'Maya di ruang santai bersama Dinda sampai ±21.00.',
          },
          {
            q: 'Biasanya kamu ngapain di ruang break?',
            a: 'Dengerin musik kenceng-kenceng sambil ngedit. Kadang bantu pasang dekorasi kalau ada acara.',
            note: 'Maya: musik + membantu dekorasi acara.',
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
    answer: { correct: ['kejutan', 'label'], options: ['kejutan', 'kopi', 'label', 'hias'] },
    wrongSuspect: {
      dinda: 'Sampel B (stiker hati) tidak cocok, dan Dinda ada di ruang santai saat catatan ditempel pukul 20.24.',
      maya: 'Sampel C (stiker perak, besar) tidak cocok, dan Maya ada di ruang santai saat catatan ditempel.',
    },
    wrongAnswer: "Lihat lagi bukti di TKP: catatan di kulkas soal besok pagi, dan camilan berlabel stiker bintang.",
    reveal: [
      { who: 'rani', text: 'Iya... itu aku. Maaf bikin penasaran.' },
      { who: 'rani', text: 'Besok ulang tahun kantor. Aku sudah pesan kue lewat Tio dan kusiapkan di kulkas, makanya kutempel catatan biar nggak ada yang buka duluan.' },
      { who: 'rani', text: 'Camilan buat besok juga sudah kukasih label stiker bintang, biar nggak ketukar sama stok hari ini.' },
      { who: 'client', text: 'Pantesan. Besok aku bantu pasang balonnya pagi-pagi, sebelum yang lain datang.' },
    ],
    card: {
      title: 'Kejutan kecil, rapi dikerjakan',
      body: 'Kejutan yang berhasil biasanya bukan yang paling besar, tapi yang disiapkan diam-diam dan diberi label jelas.',
      tip: 'Coba: tandai camilan bersama di kulkas dengan nama dan tanggal, biar nggak ada yang salah ambil.',
      stat: '',
    },
  },
  {
    id: 'taman',
    no: 2,
    title: 'Jejak di Taman Kantor',
    place: 'Taman belakang kantor',
    time: '06.15',
    client: { name: 'Raka', role: 'Koordinator tim pagi' },
    note: {
      label: 'Catatan di bangku taman',
      found: 'Ditemukan pukul 06.02',
      caption: 'Piknik pagi siap jam tujuh. Jangan bilang-bilang dulu ya.',
      second: 'satu-satu dulu.',
      photo: 'Foto bangku taman yang masih basah, ada keranjang piknik di sampingnya.',
    },
    request:
      'Pagi ini ada keranjang piknik dan catatan misterius di bangku taman. Tim kita masuk jam tujuh, jadi ini pasti kejutan dari salah satu dari kita. Cari tahu siapa, biar kita bisa balas budi.',
    startNote: 'Catatan ditinggalkan di bangku taman pukul 06.02, taman masih sepi.',
    items: [
      { id: 'jejak', name: 'Jejak sepatu di tanah basah', key: true },
      { id: 'botol', name: 'Botol minum biru' },
      { id: 'earphone', name: 'Earphone putih' },
      { id: 'rencana', name: "Kertas 'daftar belanja piknik'" },
      { id: 'handuk', name: 'Handuk kecil' },
      { id: 'daun', name: 'Daun berbentuk hati' },
    ],
    lab: {
      evidence: 'Cetakan jejak sepatu',
      intro: 'Jejak di tanah basah dibuat tepat sebelum catatan ditinggalkan. Cocokkan dengan 3 sampel sepatu yang ditemukan di sekitar kantor.',
      traits: [
        { id: 'pola', label: 'Pola sol' },
        { id: 'ukuran', label: 'Ukuran' },
        { id: 'langkah', label: 'Kedalaman jejak' },
      ],
      values: { pola: 'Zigzag', ukuran: '42', langkah: 'Dalam di ujung (berlari)' },
      samples: [
        { id: 'A', source: 'Sepatu dari loker pantry No. 12', values: { pola: 'Zigzag', ukuran: '42', langkah: 'Dalam di ujung (berlari)' } },
        { id: 'B', source: 'Sepatu dari tas kurir internal', values: { pola: 'Pul bulat', ukuran: '42', langkah: 'Rata (berjalan)' } },
        { id: 'C', source: 'Sepatu dari parkiran sepeda', values: { pola: 'Zigzag', ukuran: '39', langkah: 'Rata (berjalan)' } },
      ],
      correct: 'A',
      result: 'Sampel A cocok: sepatu dari loker pantry No. 12.',
    },
    suspects: [
      {
        id: 'bima',
        name: 'Bima',
        role: 'Staf operasional',
        qa: [
          {
            q: 'Tadi pagi kamu di mana?',
            a: 'Keliling taman, kayak biasa. Loker pantry nomor 12 itu punyaku, aku simpan sepatu lari di situ.',
            note: 'Bima di taman pagi ini; pemilik loker pantry No. 12.',
          },
          {
            q: 'Biasanya kamu ngapain sebelum jam masuk?',
            a: 'Lari 20 menit dulu biar segar. Habis itu aku seduh kopi buat tim, terus kalau lagi ada rezeki aku belikan roti buat piknik pagi di taman.',
            note: 'Bima: lari pagi + membuat kopi dan menyiapkan piknik untuk tim.',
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
        role: 'Kurir internal',
        qa: [
          {
            q: 'Tadi pagi kamu di mana?',
            a: 'Di pos jaga sampai jam setengah tujuh, nunggu paket pertama. Satpam yang jaga bisa konfirmasi.',
            note: 'Fajar di pos jaga sampai ±06.30 (dikonfirmasi satpam).',
          },
          {
            q: 'Biasanya kamu ngapain sebelum jam masuk?',
            a: 'Main game sebentar buat reset kepala, terus cek rute pengiriman hari ini.',
            note: 'Fajar: main game sebelum bekerja.',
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
        role: 'Ilustrator',
        qa: [
          {
            q: 'Tadi pagi kamu di mana?',
            a: 'Baru nyampe kantor jam 06.40, naik sepeda. Ada di CCTV parkiran.',
            note: 'Yoga tiba 06.40 (CCTV parkiran sepeda).',
          },
          {
            q: 'Biasanya kamu ngapain sebelum jam masuk?',
            a: 'Main gitar di ruang break. Lumayan bikin tenang sebelum buka laptop.',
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
    answer: { correct: ['piknik', 'kopi'], options: ['piknik', 'kejutan', 'kopi', 'latihan'] },
    wrongSuspect: {
      fajar: 'Sampel B (sol pul futsal) tidak cocok, dan Fajar masih di pos jaga saat catatan ditinggalkan pukul 06.02.',
      yoga: 'Sampel C (ukuran 39) tidak cocok, dan Yoga baru tiba pukul 06.40.',
    },
    wrongAnswer: "Lihat lagi bukti di TKP: keranjang piknik, daftar belanja piknik, dan botol minum biru.",
    reveal: [
      { who: 'bima', text: 'Iya, itu aku. Kemarin proyek kita kelar, aku pengin ngerayain kecil-kecilan.' },
      { who: 'bima', text: 'Habis lari pagi aku belanja roti dan buah, terus kuseduh kopi buat tim. Keranjangnya kutaruh di bangku taman biar jam tujuh tinggal makan.' },
      { who: 'bima', text: 'Catatannya sengaja misterius, biar kalian penasaran dulu.' },
      { who: 'client', text: 'Berhasil, kami penasaran. Besok gantian kami yang traktir kopi.' },
    ],
    card: {
      title: 'Piknik pagi & kopi untuk tim',
      body: 'Merayakan selesai proyek tidak harus mewah. Roti, buah, dan kopi hangat di taman sudah cukup.',
      tip: 'Coba: ajak tim sarapan di luar ruangan seminggu sekali, sebelum jam masuk.',
      stat: '',
    },
  },
  {
    id: 'meja',
    no: 3,
    title: 'Halaman yang Hilang',
    place: 'Meja komunal ruang break',
    time: '21.10',
    client: { name: 'Dimas', role: 'Penjaga buku resep ruang break' },
    note: {
      label: 'Sobekan di meja komunal',
      found: 'Ditemukan pukul 20.45',
      caption: 'Resep camilan Jumat hilang satu halaman. Siapa yang terakhir buka buku ini?',
      second: '3 bahan yang belum kebaca.',
      photo: 'Foto sobekan halaman buku resep di atas meja komunal.',
    },
    request:
      'Buku resep camilan ruang break kehilangan satu halaman, dan sobekannya ditinggal di meja komunal. Jumat besok giliran kita masak camilan. Tolong cari tahu siapa yang menyobeknya dan kenapa.',
    startNote: 'Sobekan ditemukan pukul 20.45 di meja komunal ruang break.',
    items: [
      { id: 'halaman', name: 'Halaman buku resep sobek', key: true },
      { id: 'pulpen', name: 'Pulpen tinta hijau' },
      { id: 'pembatas', name: 'Pembatas buku' },
      { id: 'slide', name: 'Papan menu penuh coretan' },
      { id: 'teh', name: 'Teh dalam toples kaca' },
      { id: 'klip', name: 'Penjepit kertas bentuk kucing' },
    ],
    lab: {
      evidence: 'Halaman buku resep sobek',
      intro: 'Sobekan ini sama dengan yang difoto di meja komunal. Cocokkan dengan 3 buku yang ditemukan.',
      traits: [
        { id: 'kertas', label: 'Pola kertas' },
        { id: 'tinta', label: 'Warna tinta' },
        { id: 'sobekan', label: 'Bentuk sobekan' },
      ],
      values: { kertas: 'Titik-titik (dotted)', tinta: 'Hijau', sobekan: 'Pas dengan bekas sobekan' },
      samples: [
        { id: 'A', source: 'Buku catatan bersampul krem di rak pantry', values: { kertas: 'Titik-titik (dotted)', tinta: 'Hijau', sobekan: 'Pas dengan bekas sobekan' } },
        { id: 'B', source: 'Buku catatan dari tas belanja', values: { kertas: 'Bergaris', tinta: 'Hijau', sobekan: 'Tidak ada halaman hilang' } },
        { id: 'C', source: 'Buku sketsa dari loker sepeda', values: { kertas: 'Titik-titik (dotted)', tinta: 'Hitam', sobekan: 'Tidak ada halaman hilang' } },
      ],
      correct: 'A',
      result: 'Sampel A cocok: buku catatan bersampul krem di rak pantry.',
    },
    suspects: [
      {
        id: 'laras',
        name: 'Laras',
        role: 'Barista amatir tim',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: 'Di ruang break sampai jam sembilan, nyoba resep camilan buat Jumat. Buku catatanku biasanya kutaruh di rak pantry.',
            note: 'Laras di ruang break sampai ±21.00; buku catatannya di rak pantry.',
          },
          {
            q: 'Biasanya kamu ngapain di ruang break?',
            a: 'Aku yang paling sering nyoba resep baru. Kalau ada resep enak, kusalin ke buku catatanku, terus kuhias papan menu biar tim semangat baca.',
            note: 'Laras: menyalin resep camilan + menghias papan menu.',
          },
          {
            q: 'Tunjukkan bukti: halaman buku resep sobek',
            a: '...Halaman buku catatanku memang hilang satu. Aku kira jatuh di jalan.',
            note: 'Laras: satu halaman buku catatannya hilang.',
          },
        ],
      },
      {
        id: 'nadia',
        name: 'Nadia',
        role: 'Admin keuangan',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: "Pulang jam tujuh. Ada di chat grup: 'aku cabut duluan ya'.",
            note: 'Nadia pulang 19.00 (chat grup).',
          },
          {
            q: 'Biasanya kamu ngapain di ruang break?',
            a: 'Aku yang ngatur jadwal piket dan belanja pantry, biar stok selalu aman.',
            note: 'Nadia: mengatur jadwal piket pantry.',
          },
          {
            q: 'Tunjukkan bukti: halaman buku resep sobek',
            a: 'Aku pakai buku bergaris buat catatan belanja. Itu kertas titik-titik, kan?',
            note: 'Buku Nadia bergaris.',
          },
        ],
      },
      {
        id: 'putri',
        name: 'Putri',
        role: 'Pelatih lari komunitas',
        qa: [
          {
            q: 'Semalam kamu di mana?',
            a: 'Latihan lari di stadion sampai jam sembilan. Pelatih bisa konfirmasi.',
            note: 'Putri di stadion sampai 21.00 (pelatih).',
          },
          {
            q: 'Biasanya kamu ngapain di ruang break?',
            a: 'Ambil air putih, terus stretching. Jarang lama-lama di dalam.',
            note: 'Putri: latihan lari.',
          },
          {
            q: 'Tunjukkan bukti: halaman buku resep sobek',
            a: 'Buku sketsaku memang titik-titik, tapi aku selalu nulis pakai pulpen hitam.',
            note: 'Buku Putri dotted, tinta hitam.',
          },
        ],
      },
    ],
    culprit: 'laras',
    answer: { correct: ['resep', 'hias'], options: ['resep', 'bersih', 'hias', 'latihan'] },
    wrongSuspect: {
      nadia: 'Sampel B (buku bergaris) tidak cocok, dan Nadia sudah pulang pukul 19.00.',
      putri: 'Sampel C (tinta hitam) tidak cocok, dan Putri di stadion saat sobekan ditemukan pukul 20.45.',
    },
    wrongAnswer: "Lihat lagi bukti di TKP: halaman resep sobek dan papan menu penuh coretan hiasan.",
    reveal: [
      { who: 'laras', text: 'Itu halamanku. Maaf, aku yang menyobeknya tanpa sengaja.' },
      { who: 'laras', text: 'Semalam aku menyalin resep camilan Jumat ke buku catatanku. Pas membalik halaman terlalu kencang, halamannya sobek dan tertinggal di meja.' },
      { who: 'laras', text: 'Papan menu juga sudah kuhias buat Jumat. Resepnya aman, sudah kusalin semua.' },
      { who: 'client', text: 'Syukurlah. Halaman sobeknya kita tempel lagi, dan Jumat kita masak bareng.' },
    ],
    card: {
      title: 'Menyalin resep & menghias menu',
      body: 'Buku resep bersama awet kalau yang menyalin juga ikut merawatnya.',
      tip: 'Coba: foto halaman resep favoritmu sebagai cadangan, sebelum bukunya berpindah tangan.',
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
  title: 'Breakroom tutup untuk hari ini',
  body: 'Tiga misteri ruang break terpecahkan, dan semuanya ternyata kejutan baik. Besok ruang break buka lagi seperti biasa.',
  credit: 'Breakroom, break sebentar main sebentar. Semua tokoh dan kejadian dalam game ini fiktif.',
};
