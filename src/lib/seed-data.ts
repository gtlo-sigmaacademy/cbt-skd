// src/lib/seed-data.ts
import {
  ActivityLog,
  Announcement,
  AnswerRecord,
  ExamAttempt,
  ExamPackage,
  OptionKey,
  Question,
  SystemSettings,
  UserProfile,
} from "@/types/cbt";
import { buildTwkQuestions } from "@/lib/bank/twk-30";
import { buildTiuQuestions } from "@/lib/bank/tiu-35";
import { buildTkpQuestions } from "@/lib/bank/tkp-45";
import { evaluateExamAttempt } from "@/lib/scoring";

export const SEED_SETTINGS: SystemSettings = {
  platformName: "Gorontalo Sigma Academy CBT",
  institutionAddress:
    "Perumahan Griya Dulomo Indah Blok AA130, Dulomo Utara, Kecamatan Kota Utara, Kota Gorontalo",
  institutionPhone: "082348380236",
  defaultPassingGrades: {
    TWK: 65,
    TIU: 80,
    TKP: 166,
    TOTAL: 311,
  },
  maintenanceMode: false,
  maxTabSwitches: 3,
};

export const SEED_USERS: UserProfile[] = [
  {
    id: "usr-admin-1",
    email: "admin@sigmaacademy.id",
    password: "admin123",
    fullName: "Admin Gorontalo Sigma Academy",
    role: "ADMIN",
    status: "ACTIVE",
    targetInstansi: "Administrator CBT",
    phone: "082348380236",
    createdAt: "2026-10-01T08:00:00Z",
  },
  {
    id: "usr-peserta-1",
    email: "putri@sigmaacademy.id",
    password: "peserta123",
    fullName: "Putri Rahmawati, S.Pd.",
    role: "PESERTA",
    status: "ACTIVE",
    targetInstansi: "Pemerintah Provinsi Gorontalo",
    phone: "082291004411",
    createdAt: "2026-11-05T09:15:00Z",
  },
  {
    id: "usr-peserta-2",
    email: "budi@sigmaacademy.id",
    password: "peserta123",
    fullName: "Budi Santoso, S.Kom.",
    role: "PESERTA",
    status: "ACTIVE",
    targetInstansi: "Kementerian Keuangan RI",
    phone: "081340229876",
    createdAt: "2026-11-10T10:30:00Z",
  },
  {
    id: "usr-peserta-3",
    email: "siti@sigmaacademy.id",
    password: "peserta123",
    fullName: "Siti Nurhaliza, S.KM.",
    role: "PESERTA",
    status: "ACTIVE",
    targetInstansi: "Kementerian Kesehatan RI",
    phone: "085240881234",
    createdAt: "2026-11-18T14:20:00Z",
  },
];

export const SEED_PACKAGES: ExamPackage[] = [
  {
    id: "pkg-skd-1",
    title: "Try Out SKD CPNS Lengkap #1 — 110 Soal Resmi (TWK, TIU, TKP)",
    description:
      "Paket simulasi penuh sesuai standar CAT BKN: 30 soal TWK, 35 soal TIU (Verbal, Numerik, & 9 soal Figural), dan 45 soal TKP. Durasi 100 menit dengan passing grade resmi PermenPANRB.",
    durationMinutes: 100,
    passingGrades: {
      TWK: 65,
      TIU: 80,
      TKP: 166,
      TOTAL: 311,
    },
    shuffleQuestions: false,
    shuffleOptions: false,
    status: "PUBLISHED",
    accessToken: null,
    isFree: true,
    openAt: "2026-11-01T00:00:00Z",
    closeAt: "2027-06-30T23:59:59Z",
    createdAt: "2026-11-01T08:00:00Z",
    updatedAt: "2026-12-26T10:00:00Z",
  },
  {
    id: "pkg-skd-2",
    title: "Try Out SKD CPNS Intensif #2 — Penalaran & HOTS",
    description:
      "Paket latihan kilat tingkat lanjut fokus pada soal penalaran analitis, integritas ASN, serta studi kasus TKP Anti Radikalisme.",
    durationMinutes: 25,
    passingGrades: {
      TWK: 15,
      TIU: 15,
      TKP: 15,
      TOTAL: 48,
    },
    shuffleQuestions: false,
    shuffleOptions: false,
    status: "PUBLISHED",
    accessToken: "SIGMA2026",
    isFree: false,
    openAt: "2026-12-01T00:00:00Z",
    closeAt: "2027-06-30T23:59:59Z",
    createdAt: "2026-12-01T08:00:00Z",
    updatedAt: "2026-12-22T12:00:00Z",
  },
];

// Paket 1: 110 soal resmi dari 3 berkas PDF Gorontalo Sigma Academy
const PKG1_QUESTIONS: Question[] = [
  ...buildTwkQuestions("pkg-skd-1"),
  ...buildTiuQuestions("pkg-skd-1", 31),
  ...buildTkpQuestions("pkg-skd-1", 66),
];

// Paket 2: 12 soal latihan kilat HOTS (token: SIGMA2026)
const PKG2_QUESTIONS: Question[] = [
  {
    id: "q2-1",
    packageId: "pkg-skd-2",
    number: 1,
    category: "TWK",
    topic: "Pilar Negara",
    scoringType: "binary",
    questionText:
      "Fungsi anggaran DPR dalam UUD NRI Tahun 1945 diwujudkan melalui pembahasan dan persetujuan bersama Presiden atas...",
    options: [
      { key: "A", text: "Peraturan Pemerintah Pengganti Undang-Undang", score: 0 },
      { key: "B", text: "Rancangan Anggaran Pendapatan dan Belanja Negara (RAPBN)", score: 5 },
      { key: "C", text: "Keputusan Presiden tentang pengangkatan menteri", score: 0 },
      { key: "D", text: "Peraturan Daerah Kabupaten/Kota", score: 0 },
      { key: "E", text: "Instruksi Presiden bidang ekonomi", score: 0 },
    ],
    explanation:
      "Sesuai Pasal 20A dan Pasal 23 UUD 1945, fungsi anggaran DPR diwujudkan melalui pembahasan dan persetujuan RAPBN bersama Presiden.",
  },
  {
    id: "q2-2",
    packageId: "pkg-skd-2",
    number: 2,
    category: "TWK",
    topic: "Integritas",
    scoringType: "binary",
    questionText:
      "Nilai dasar BerAKHLAK bagi ASN yang secara langsung menuntut aparatur berani bertanggung jawab atas kepercayaan yang diberikan dan menggunakan kekayaan negara secara efektif serta tidak menyalahgunakan kewenangan adalah...",
    options: [
      { key: "A", text: "Harmonis", score: 0 },
      { key: "B", text: "Akuntabel", score: 5 },
      { key: "C", text: "Adaptif", score: 0 },
      { key: "D", text: "Kolaboratif", score: 0 },
      { key: "E", text: "Kompeten", score: 0 },
    ],
    explanation:
      "Akuntabel berarti melaksanakan tugas dengan jujur, bertanggung jawab, cermat, disiplin, berintegritas tinggi, serta tidak menyalahgunakan kewenangan jabatan.",
  },
  {
    id: "q2-3",
    packageId: "pkg-skd-2",
    number: 3,
    category: "TWK",
    topic: "Nasionalisme",
    scoringType: "binary",
    questionText:
      "Kongres Pemuda II tanggal 28 Oktober 1928 menghasilkan ikrar Sumpah Pemuda yang menjadi tonggak persatuan bangsa. Dampak politik terpenting dari peristiwa tersebut adalah...",
    options: [
      { key: "A", text: "Berakhirnya seluruh organisasi kedaerahan secara paksa", score: 0 },
      { key: "B", text: "Terbentuknya kesadaran identitas kolektif sebagai satu bangsa, satu tanah air, dan satu bahasa persatuan", score: 5 },
      { key: "C", text: "Dibentuknya kabinet pemerintahan pertama Indonesia", score: 0 },
      { key: "D", text: "Dihapuskannya sistem tanam paksa", score: 0 },
      { key: "E", text: "Pengakuan kedaulatan oleh Belanda", score: 0 },
    ],
    explanation:
      "Sumpah Pemuda menyatukan perjuangan yang sebelumnya bersifat kedaerahan menjadi gerakan nasional yang terintegrasi.",
  },
  {
    id: "q2-4",
    packageId: "pkg-skd-2",
    number: 4,
    category: "TWK",
    topic: "Bahasa Negara",
    scoringType: "binary",
    questionText:
      "Penulisan kata serapan baku yang tepat dalam naskah dinas pemerintahan adalah...",
    options: [
      { key: "A", text: "Resiko, aktifitas, apotik", score: 0 },
      { key: "B", text: "Risiko, aktivitas, apotek", score: 5 },
      { key: "C", text: "Risiko, aktifitas, apotek", score: 0 },
      { key: "D", text: "Resiko, aktivitas, apotek", score: 0 },
      { key: "E", text: "Risiko, aktivitas, apotik", score: 0 },
    ],
    explanation:
      "Menurut KBBI dan EYD V, bentuk baku yang benar adalah risiko, aktivitas, dan apotek.",
  },
  {
    id: "q2-5",
    packageId: "pkg-skd-2",
    number: 5,
    category: "TIU",
    topic: "Deret Angka",
    scoringType: "binary",
    questionText: "Tentukan nilai yang tepat untuk melengkapi deret: 2, 3, 5, 8, 13, 21, ...",
    options: [
      { key: "A", text: "30", score: 0 },
      { key: "B", text: "32", score: 0 },
      { key: "C", text: "34", score: 5 },
      { key: "D", text: "35", score: 0 },
      { key: "E", text: "36", score: 0 },
    ],
    explanation: "Pola deret Fibonacci: setiap suku merupakan jumlah dua suku sebelumnya. 13 + 21 = 34.",
  },
  {
    id: "q2-6",
    packageId: "pkg-skd-2",
    number: 6,
    category: "TIU",
    topic: "Perbandingan Kuantitatif",
    scoringType: "binary",
    questionText:
      "Harga sebuah buku modul CPNS setelah diskon 20% adalah Rp96.000. Berapakah harga buku tersebut sebelum diskon?",
    options: [
      { key: "A", text: "Rp110.000", score: 0 },
      { key: "B", text: "Rp115.200", score: 0 },
      { key: "C", text: "Rp120.000", score: 5 },
      { key: "D", text: "Rp125.000", score: 0 },
      { key: "E", text: "Rp130.000", score: 0 },
    ],
    explanation:
      "80% × Harga Awal = Rp96.000 => Harga Awal = 96.000 / 0,8 = Rp120.000.",
  },
  {
    id: "q2-7",
    packageId: "pkg-skd-2",
    number: 7,
    category: "TIU",
    topic: "Silogisme",
    scoringType: "binary",
    questionText:
      "Jika hari hujan, maka apel pagi dilaksanakan di aula. Hari ini apel pagi tidak dilaksanakan di aula. Kesimpulan yang sah adalah...",
    options: [
      { key: "A", text: "Hari ini hujan gerimis", score: 0 },
      { key: "B", text: "Hari ini tidak hujan", score: 5 },
      { key: "C", text: "Apel pagi dibatalkan", score: 0 },
      { key: "D", text: "Aula sedang direnovasi", score: 0 },
      { key: "E", text: "Sebagian pegawai tidak hadir apel", score: 0 },
    ],
    explanation:
      "Aturan Modus Tollens: P -> Q dan ~Q menghasilkan kesimpulan sah ~P (Hari ini tidak hujan).",
  },
  {
    id: "q2-8",
    packageId: "pkg-skd-2",
    number: 8,
    category: "TIU",
    topic: "Analogi Verbal",
    scoringType: "binary",
    questionText: "TERMOMETER : SUHU = BAROMETER : ...",
    options: [
      { key: "A", text: "Kelembapan", score: 0 },
      { key: "B", text: "Kecepatan angin", score: 0 },
      { key: "C", text: "Tekanan udara", score: 5 },
      { key: "D", text: "Curah hujan", score: 0 },
      { key: "E", text: "Intensitas cahaya", score: 0 },
    ],
    explanation:
      "Termometer adalah alat pengukur suhu, sedangkan barometer adalah alat pengukur tekanan udara.",
  },
  {
    id: "q2-9",
    packageId: "pkg-skd-2",
    number: 9,
    category: "TKP",
    topic: "Pelayanan Publik",
    scoringType: "weighted",
    questionText:
      "Seorang pemohon datang 5 menit sebelum jam istirahat dengan berkas mendesak untuk keperluan pengobatan darurat. Apa yang Anda lakukan?",
    options: [
      { key: "A", text: "Menutup loket lebih cepat agar bisa segera istirahat", score: 1 },
      { key: "B", text: "Memintanya datang kembali esok hari", score: 2 },
      { key: "C", text: "Menyuruhnya menunggu sampai jam istirahat selesai tanpa memeriksa berkas", score: 3 },
      { key: "D", text: "Menerima berkasnya untuk diproses sore hari", score: 4 },
      { key: "E", text: "Memprioritaskan pemeriksaan dan penyelesaian layanannya terlebih dahulu karena bersifat kemanusiaan dan darurat", score: 5 },
    ],
    explanation:
      "Pelayanan publik yang humanis dan responsif menempatkan kebutuhan darurat masyarakat sebagai prioritas utama.",
  },
  {
    id: "q2-10",
    packageId: "pkg-skd-2",
    number: 10,
    category: "TKP",
    topic: "Profesionalisme",
    scoringType: "weighted",
    questionText:
      "Anda menerima dua penugasan mendesak secara bersamaan dari atasan langsung dan ketua panitia kegiatan kantor. Tindakan terbaik adalah...",
    options: [
      { key: "A", text: "Mengabaikan keduanya karena merasa terbebani", score: 1 },
      { key: "B", text: "Mengerjakan tugas yang paling mudah saja", score: 2 },
      { key: "C", text: "Menolak tugas panitia secara sepihak tanpa penjelasan", score: 3 },
      { key: "D", text: "Mengerjakan keduanya secara terburu-buru meski hasilnya kurang teliti", score: 4 },
      { key: "E", text: "Mengomunikasikan skala prioritas dan estimasi waktu kepada atasan agar kedua tugas terselesaikan dengan kualitas terjaga", score: 5 },
    ],
    explanation:
      "Komunikasi prioritas yang transparan mencerminkan manajemen beban kerja profesional.",
  },
  {
    id: "q2-11",
    packageId: "pkg-skd-2",
    number: 11,
    category: "TKP",
    topic: "TIK",
    scoringType: "weighted",
    questionText:
      "Anda menerima surel mencurigakan yang mengatasnamakan sistem kepegawaian meminta kata sandi akun ASN Anda. Tindakan Anda adalah...",
    options: [
      { key: "A", text: "Segera mengisi tautan tersebut agar akun tidak diblokir", score: 1 },
      { key: "B", text: "Meneruskannya ke grup rekan kerja untuk menanyakan kebenarannya sambil mengklik tautan", score: 2 },
      { key: "C", text: "Menghapus surel tanpa memberi tahu siapa pun", score: 3 },
      { key: "D", text: "Membalas surel tersebut untuk mengonfirmasi pengirimnya", score: 4 },
      { key: "E", text: "Tidak mengklik tautan, menandai sebagai phishing, dan melaporkannya kepada tim keamanan TI instansi", score: 5 },
    ],
    explanation:
      "Keamanan siber ASN mengharuskan pencegahan phishing dan pelaporan insiden agar pegawai lain terlindungi.",
  },
  {
    id: "q2-12",
    packageId: "pkg-skd-2",
    number: 12,
    category: "TKP",
    topic: "Anti Radikalisme",
    scoringType: "weighted",
    questionText:
      "Ketika mengikuti diskusi publik, seorang peserta menuduh kebijakan pemerintah tidak sah dan mengajak menolak Pancasila. Sikap Anda sebagai ASN adalah...",
    options: [
      { key: "A", text: "Mendukung pernyataannya demi kebebasan berekspresi", score: 1 },
      { key: "B", text: "Diam saja dan meninggalkan ruangan", score: 2 },
      { key: "C", text: "Menyerangnya secara pribadi dengan kata-kata kasar", score: 3 },
      { key: "D", text: "Merekam video lalu mengunggahnya untuk mempermalukan peserta tersebut", score: 4 },
      { key: "E", text: "Menyampaikan argumen konstitusional secara tenang, objektif, dan elegan mengenai kedudukan Pancasila sebagai dasar negara", score: 5 },
    ],
    explanation:
      "ASN wajib menjaga ideologi Pancasila secara tegas namun tetap menjunjung etika diskusi yang elegan dan berbasis konstitusi.",
  },
];

export const SEED_QUESTIONS: Question[] = [...PKG1_QUESTIONS, ...PKG2_QUESTIONS];

// Helper deterministik untuk membangkitkan riwayat jawaban 110 soal agar grafik & SWOT akurat
function buildSimulatedAnswers(
  questions: Question[],
  opts: {
    timestamp: string;
    twkCorrectCount: number;
    tiuCorrectCount: number;
    tkpFiveCount: number;
    tkpFourCount: number;
    limitCount?: number;
  }
): Record<string, AnswerRecord> {
  const answers: Record<string, AnswerRecord> = {};
  let twkSeen = 0;
  let tiuSeen = 0;
  let tkpSeen = 0;

  const list = opts.limitCount ? questions.slice(0, opts.limitCount) : questions;

  for (const q of list) {
    const sorted = [...q.options].sort((a, b) => b.score - a.score);
    let chosenKey: OptionKey = sorted[0].key;
    let isDoubtful = false;
    let timeSpentSeconds = 46;

    if (q.category === "TWK") {
      twkSeen += 1;
      const shouldCorrect = twkSeen <= opts.twkCorrectCount;
      chosenKey = shouldCorrect ? sorted[0].key : sorted[sorted.length - 1].key;
      isDoubtful = !shouldCorrect && twkSeen % 3 === 0;
      timeSpentSeconds = shouldCorrect ? 42 : 64;
    } else if (q.category === "TIU") {
      tiuSeen += 1;
      const shouldCorrect = tiuSeen <= opts.tiuCorrectCount;
      chosenKey = shouldCorrect ? sorted[0].key : sorted[sorted.length - 1].key;
      isDoubtful = !shouldCorrect && tiuSeen % 4 === 0;
      timeSpentSeconds = shouldCorrect ? 52 : 76;
    } else {
      tkpSeen += 1;
      if (tkpSeen <= opts.tkpFiveCount) {
        chosenKey = sorted[0].key; // poin 5
        timeSpentSeconds = 44;
      } else if (tkpSeen <= opts.tkpFiveCount + opts.tkpFourCount) {
        chosenKey = sorted[1].key; // poin 4
        timeSpentSeconds = 49;
      } else {
        chosenKey = sorted[2].key; // poin 3
        timeSpentSeconds = 54;
      }
    }

    answers[q.id] = {
      selectedKey: chosenKey,
      isDoubtful,
      timeSpentSeconds,
      updatedAt: opts.timestamp,
    };
  }

  return answers;
}

const pkg1 = SEED_PACKAGES[0];
const pkg2 = SEED_PACKAGES[1];

const putriAttempt1Answers = buildSimulatedAnswers(PKG1_QUESTIONS, {
  timestamp: "2026-12-05T09:35:00Z",
  twkCorrectCount: 19, // 95 (Lulus PG 65)
  tiuCorrectCount: 15, // 75 (Belum Lulus PG 80 — memicu SWOT Weakness & Threat)
  tkpFiveCount: 18,
  tkpFourCount: 18, // 18*5 + 18*4 + 9*3 = 189 (Lulus PG 166)
});
function summarizeEval(pkg: ExamPackage, questions: Question[], answers: Record<string, AnswerRecord>) {
  const res = evaluateExamAttempt(pkg, questions, answers);
  return {
    scores: {
      TWK: res.categories.TWK.score,
      TIU: res.categories.TIU.score,
      TKP: res.categories.TKP.score,
      TOTAL: res.totalScore,
    },
    passed: {
      TWK: res.categories.TWK.passed,
      TIU: res.categories.TIU.passed,
      TKP: res.categories.TKP.passed,
      ALL: res.passedAll,
    },
  };
}

const putriAttempt1Eval = summarizeEval(pkg1, PKG1_QUESTIONS, putriAttempt1Answers);

const putriAttempt2Answers: Record<string, AnswerRecord> = {
  "q2-1": { selectedKey: "B", isDoubtful: false, timeSpentSeconds: 40, updatedAt: "2026-12-15T09:02:00Z" },
  "q2-2": { selectedKey: "B", isDoubtful: false, timeSpentSeconds: 38, updatedAt: "2026-12-15T09:04:00Z" },
  "q2-3": { selectedKey: "B", isDoubtful: false, timeSpentSeconds: 45, updatedAt: "2026-12-15T09:06:00Z" },
  "q2-4": { selectedKey: "C", isDoubtful: true, timeSpentSeconds: 62, updatedAt: "2026-12-15T09:08:00Z" },
  "q2-5": { selectedKey: "C", isDoubtful: false, timeSpentSeconds: 52, updatedAt: "2026-12-15T09:10:00Z" },
  "q2-6": { selectedKey: "C", isDoubtful: false, timeSpentSeconds: 68, updatedAt: "2026-12-15T09:12:00Z" },
  "q2-7": { selectedKey: "B", isDoubtful: false, timeSpentSeconds: 58, updatedAt: "2026-12-15T09:14:00Z" },
  "q2-8": { selectedKey: "A", isDoubtful: false, timeSpentSeconds: 45, updatedAt: "2026-12-15T09:15:00Z" },
  "q2-9": { selectedKey: "E", isDoubtful: false, timeSpentSeconds: 48, updatedAt: "2026-12-15T09:17:00Z" },
  "q2-10": { selectedKey: "E", isDoubtful: false, timeSpentSeconds: 46, updatedAt: "2026-12-15T09:18:00Z" },
  "q2-11": { selectedKey: "E", isDoubtful: false, timeSpentSeconds: 42, updatedAt: "2026-12-15T09:19:00Z" },
  "q2-12": { selectedKey: "E", isDoubtful: false, timeSpentSeconds: 44, updatedAt: "2026-12-15T09:21:00Z" },
};
const putriAttempt2Eval = summarizeEval(pkg2, PKG2_QUESTIONS, putriAttempt2Answers);

const putriAttempt3Answers = buildSimulatedAnswers(PKG1_QUESTIONS, {
  timestamp: "2026-12-23T14:32:00Z",
  twkCorrectCount: 24, // 120 (Lulus PG 65)
  tiuCorrectCount: 26, // 130 (Lulus PG 80)
  tkpFiveCount: 25,
  tkpFourCount: 15, // 25*5 + 15*4 + 5*3 = 200 (Lulus PG 166)
});
const putriAttempt3Eval = summarizeEval(pkg1, PKG1_QUESTIONS, putriAttempt3Answers);

const budiAttempt1Answers = buildSimulatedAnswers(PKG1_QUESTIONS, {
  timestamp: "2026-12-24T11:28:00Z",
  twkCorrectCount: 21, // 105
  tiuCorrectCount: 29, // 145
  tkpFiveCount: 20,
  tkpFourCount: 18, // 20*5 + 18*4 + 7*3 = 193
});
const budiAttempt1Eval = summarizeEval(pkg1, PKG1_QUESTIONS, budiAttempt1Answers);

const sitiLiveAnswers = buildSimulatedAnswers(PKG1_QUESTIONS, {
  timestamp: "2026-12-27T04:42:00Z",
  twkCorrectCount: 22,
  tiuCorrectCount: 9,
  tkpFiveCount: 0,
  tkpFourCount: 0,
  limitCount: 42,
});

// Seed Riwayat Try Out (3 sesi untuk Putri agar tren grafik, radar, & SWOT langsung aktif)
export const SEED_ATTEMPTS: ExamAttempt[] = [
  {
    id: "att-putri-1",
    userId: "usr-peserta-1",
    userName: "Putri Rahmawati, S.Pd.",
    packageId: "pkg-skd-1",
    packageTitle: pkg1.title,
    status: "SUBMITTED",
    startedAt: "2026-12-05T08:00:00Z",
    submittedAt: "2026-12-05T09:36:10Z",
    remainingSeconds: 230,
    totalDurationSeconds: 6000,
    tabSwitchCount: 0,
    answers: putriAttempt1Answers,
    scores: putriAttempt1Eval.scores,
    passed: putriAttempt1Eval.passed,
    updatedAt: "2026-12-05T09:36:10Z",
  },
  {
    id: "att-putri-2",
    userId: "usr-peserta-1",
    userName: "Putri Rahmawati, S.Pd.",
    packageId: "pkg-skd-2",
    packageTitle: pkg2.title,
    status: "SUBMITTED",
    startedAt: "2026-12-15T09:00:00Z",
    submittedAt: "2026-12-15T09:21:30Z",
    remainingSeconds: 210,
    totalDurationSeconds: 1500,
    tabSwitchCount: 0,
    answers: putriAttempt2Answers,
    scores: putriAttempt2Eval.scores,
    passed: putriAttempt2Eval.passed,
    updatedAt: "2026-12-15T09:21:30Z",
  },
  {
    id: "att-putri-3",
    userId: "usr-peserta-1",
    userName: "Putri Rahmawati, S.Pd.",
    packageId: "pkg-skd-1",
    packageTitle: pkg1.title,
    status: "SUBMITTED",
    startedAt: "2026-12-23T13:00:00Z",
    submittedAt: "2026-12-23T14:32:00Z",
    remainingSeconds: 480,
    totalDurationSeconds: 6000,
    tabSwitchCount: 0,
    answers: putriAttempt3Answers,
    scores: putriAttempt3Eval.scores,
    passed: putriAttempt3Eval.passed,
    updatedAt: "2026-12-23T14:32:00Z",
  },
  {
    id: "att-budi-1",
    userId: "usr-peserta-2",
    userName: "Budi Santoso, S.Kom.",
    packageId: "pkg-skd-1",
    packageTitle: pkg1.title,
    status: "SUBMITTED",
    startedAt: "2026-12-24T10:00:00Z",
    submittedAt: "2026-12-24T11:28:00Z",
    remainingSeconds: 720,
    totalDurationSeconds: 6000,
    tabSwitchCount: 1,
    answers: budiAttempt1Answers,
    scores: budiAttempt1Eval.scores,
    passed: budiAttempt1Eval.passed,
    updatedAt: "2026-12-24T11:28:00Z",
  },
  // Sesi aktif (Live Session Monitor Admin)
  {
    id: "att-siti-live",
    userId: "usr-peserta-3",
    userName: "Siti Nurhaliza, S.KM.",
    packageId: "pkg-skd-1",
    packageTitle: pkg1.title,
    status: "IN_PROGRESS",
    startedAt: "2026-12-27T04:00:00Z",
    submittedAt: null,
    remainingSeconds: 3480,
    totalDurationSeconds: 6000,
    tabSwitchCount: 2,
    answers: sitiLiveAnswers,
    scores: { TWK: 0, TIU: 0, TKP: 0, TOTAL: 0 },
    passed: { TWK: false, TIU: false, TKP: false, ALL: false },
    updatedAt: "2026-12-27T04:42:00Z",
  },
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    title: "Paket Resmi 110 Soal SKD CPNS Gorontalo Sigma Academy Telah Aktif",
    message:
      "Simulasi lengkap 100 menit (30 TWK, 35 TIU termasuk 9 soal Figural, dan 45 TKP) dengan ambang batas resmi 65/80/166 kini tersedia gratis. Peserta kelas intensif dapat membuka Paket #2 menggunakan token SIGMA2026.",
    severity: "INFO",
    isActive: true,
    createdAt: "2026-12-26T07:00:00Z",
  },
];

export const SEED_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: "log-1",
    actorName: "Admin Gorontalo Sigma Academy",
    action: "PUBLISH_PACKAGE",
    target: "Try Out SKD CPNS Lengkap #1 — 110 Soal Resmi",
    details:
      "Paket resmi dipublikasikan dengan 110 soal lengkap (30 TWK, 35 TIU + 9 diagram Figural, 45 TKP) dan durasi 100 menit.",
    createdAt: "2026-12-26T10:00:00Z",
  },
  {
    id: "log-2",
    actorName: "Admin Gorontalo Sigma Academy",
    action: "IMPORT_JSON",
    target: "Try Out SKD CPNS Intensif #2",
    details: "Berhasil mengimpor 12 soal HOTS dari file JSON tervalidasi.",
    createdAt: "2026-12-22T12:00:00Z",
  },
];
