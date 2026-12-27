// src/lib/json-validator.ts
import {
  CategoryCode,
  ImportJsonSchema,
  OptionKey,
  ScoringType,
} from "@/types/cbt";

export interface ValidationIssue {
  path: string;
  questionIndex?: number;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  data?: ImportJsonSchema;
  errors: ValidationIssue[];
}

const VALID_CATEGORIES: CategoryCode[] = ["TWK", "TIU", "TKP"];
const VALID_SCORING_TYPES: ScoringType[] = ["binary", "weighted"];
const VALID_OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D", "E"];

/**
 * Validator skema resmi JSON Upload Bank Soal CPNS.
 * Mengembalikan pesan error spesifik per indeks soal agar mudah diperbaiki admin.
 */
export function validateQuestionImportJson(rawInput: unknown): ValidationResult {
  const errors: ValidationIssue[] = [];

  if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    return {
      valid: false,
      errors: [
        {
          path: "root",
          message:
            "Format JSON tidak valid. Akar dokumen wajib berupa objek JSON berisi 'package_meta' dan 'questions'.",
        },
      ],
    };
  }

  const obj = rawInput as Record<string, unknown>;

  // 1. Validasi package_meta
  const meta = obj.package_meta as Record<string, unknown> | undefined;
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
    errors.push({
      path: "package_meta",
      message: "Objek 'package_meta' wajib ada.",
    });
  } else {
    if (typeof meta.title !== "string" || meta.title.trim().length < 3) {
      errors.push({
        path: "package_meta.title",
        message: "'package_meta.title' wajib berupa teks minimal 3 karakter.",
      });
    }
    if (
      typeof meta.duration_minutes !== "number" ||
      !Number.isFinite(meta.duration_minutes) ||
      meta.duration_minutes <= 0
    ) {
      errors.push({
        path: "package_meta.duration_minutes",
        message: "'package_meta.duration_minutes' wajib angka positif (> 0).",
      });
    }
    const pg = meta.passing_grades as Record<string, unknown> | undefined;
    if (!pg || typeof pg !== "object") {
      errors.push({
        path: "package_meta.passing_grades",
        message:
          "'package_meta.passing_grades' wajib berisi angka TWK, TIU, TKP, dan TOTAL.",
      });
    } else {
      for (const k of ["TWK", "TIU", "TKP", "TOTAL"]) {
        if (typeof pg[k] !== "number" || pg[k] < 0) {
          errors.push({
            path: `package_meta.passing_grades.${k}`,
            message: `Nilai ambang batas '${k}' wajib berupa angka >= 0.`,
          });
        }
      }
    }
  }

  // 2. Validasi questions
  if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
    errors.push({
      path: "questions",
      message: "'questions' wajib berupa array berisi minimal 1 soal.",
    });
  } else {
    const seenNumbers = new Set<number>();

    obj.questions.forEach((item, idx) => {
      const qNumLabel = `Soal indeks #${idx + 1}`;
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        errors.push({
          path: `questions[${idx}]`,
          questionIndex: idx,
          message: `${qNumLabel}: item wajib berupa objek soal.`,
        });
        return;
      }

      const q = item as Record<string, unknown>;

      if (typeof q.number !== "number" || q.number < 1) {
        errors.push({
          path: `questions[${idx}].number`,
          questionIndex: idx,
          message: `${qNumLabel}: 'number' wajib angka bulat >= 1.`,
        });
      } else if (seenNumbers.has(q.number)) {
        errors.push({
          path: `questions[${idx}].number`,
          questionIndex: idx,
          message: `${qNumLabel}: nomor soal ${q.number} duplikat.`,
        });
      } else {
        seenNumbers.add(q.number);
      }

      if (!VALID_CATEGORIES.includes(q.category as CategoryCode)) {
        errors.push({
          path: `questions[${idx}].category`,
          questionIndex: idx,
          message: `${qNumLabel}: 'category' wajib salah satu dari TWK, TIU, atau TKP.`,
        });
      }

      if (typeof q.topic !== "string" || q.topic.trim().length < 2) {
        errors.push({
          path: `questions[${idx}].topic`,
          questionIndex: idx,
          message: `${qNumLabel}: 'topic' (sub-materi) wajib diisi.`,
        });
      }

      if (!VALID_SCORING_TYPES.includes(q.scoring_type as ScoringType)) {
        errors.push({
          path: `questions[${idx}].scoring_type`,
          questionIndex: idx,
          message: `${qNumLabel}: 'scoring_type' wajib 'binary' atau 'weighted'.`,
        });
      }

      if (typeof q.question_text !== "string" || q.question_text.trim().length < 5) {
        errors.push({
          path: `questions[${idx}].question_text`,
          questionIndex: idx,
          message: `${qNumLabel}: 'question_text' wajib diisi minimal 5 karakter.`,
        });
      }

      if (!Array.isArray(q.options) || q.options.length !== 5) {
        errors.push({
          path: `questions[${idx}].options`,
          questionIndex: idx,
          message: `${qNumLabel}: 'options' wajib memiliki tepat 5 pilihan (A, B, C, D, E).`,
        });
      } else {
        const seenKeys = new Set<string>();
        let binaryCorrectCount = 0;

        q.options.forEach((optItem, optIdx) => {
          const opt = optItem as Record<string, unknown>;
          if (!opt || typeof opt !== "object") {
            errors.push({
              path: `questions[${idx}].options[${optIdx}]`,
              questionIndex: idx,
              message: `${qNumLabel}: opsi ke-${optIdx + 1} tidak valid.`,
            });
            return;
          }
          if (!VALID_OPTION_KEYS.includes(opt.key as OptionKey)) {
            errors.push({
              path: `questions[${idx}].options[${optIdx}].key`,
              questionIndex: idx,
              message: `${qNumLabel}: kunci opsi '${String(opt.key)}' wajib A–E.`,
            });
          } else {
            seenKeys.add(opt.key as string);
          }

          if (typeof opt.text !== "string" || opt.text.trim().length === 0) {
            errors.push({
              path: `questions[${idx}].options[${optIdx}].text`,
              questionIndex: idx,
              message: `${qNumLabel} opsi ${String(opt.key)}: teks jawaban tidak boleh kosong.`,
            });
          }

          if (typeof opt.score !== "number" || !Number.isFinite(opt.score)) {
            errors.push({
              path: `questions[${idx}].options[${optIdx}].score`,
              questionIndex: idx,
              message: `${qNumLabel} opsi ${String(opt.key)}: 'score' wajib berupa angka.`,
            });
          } else if (q.scoring_type === "binary") {
            if (opt.score !== 0 && opt.score !== 5) {
              errors.push({
                path: `questions[${idx}].options[${optIdx}].score`,
                questionIndex: idx,
                message: `${qNumLabel} opsi ${String(opt.key)}: tipe 'binary' hanya menerima skor 0 atau 5.`,
              });
            }
            if (opt.score === 5) binaryCorrectCount += 1;
          } else if (q.scoring_type === "weighted") {
            if (opt.score < 1 || opt.score > 5) {
              errors.push({
                path: `questions[${idx}].options[${optIdx}].score`,
                questionIndex: idx,
                message: `${qNumLabel} opsi ${String(opt.key)}: tipe 'weighted' (TKP) wajib berbobot 1 sampai 5.`,
              });
            }
          }
        });

        if (seenKeys.size !== 5) {
          errors.push({
            path: `questions[${idx}].options`,
            questionIndex: idx,
            message: `${qNumLabel}: kunci opsi A, B, C, D, E harus lengkap dan unik.`,
          });
        }

        if (q.scoring_type === "binary" && binaryCorrectCount !== 1) {
          errors.push({
            path: `questions[${idx}].options`,
            questionIndex: idx,
            message: `${qNumLabel}: soal tipe 'binary' wajib memiliki tepat 1 kunci jawaban bernilai 5 (ditemukan ${binaryCorrectCount}).`,
          });
        }
      }

      if (typeof q.explanation !== "string" || q.explanation.trim().length === 0) {
        errors.push({
          path: `questions[${idx}].explanation`,
          questionIndex: idx,
          message: `${qNumLabel}: 'explanation' (pembahasan) wajib diisi.`,
        });
      }
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: rawInput as ImportJsonSchema,
    errors: [],
  };
}

/**
 * Template JSON resmi siap unduh untuk Admin Bank Soal.
 */
export function getOfficialJsonTemplate(): ImportJsonSchema {
  return {
    package_meta: {
      title: "Try Out SKD CPNS Premium #3 — Gorontalo Sigma Academy",
      duration_minutes: 100,
      passing_grades: { TWK: 65, TIU: 80, TKP: 166, TOTAL: 311 },
    },
    questions: [
      {
        number: 1,
        category: "TWK",
        topic: "Pilar Negara",
        scoring_type: "binary",
        question_text:
          "Pasal 1 ayat (3) UUD Negara Republik Indonesia Tahun 1945 menegaskan bahwa Negara Indonesia adalah negara hukum. Konsekuensi langsung dari prinsip tersebut dalam penyelenggaraan birokrasi ASN adalah...",
        image_url: null,
        options: [
          { key: "A", text: "Setiap kebijakan pejabat publik bebas dari pengawasan peradilan", score: 0 },
          { key: "B", text: "Seluruh tindakan administrasi pemerintahan wajib berlandaskan peraturan perundang-undangan", score: 5 },
          { key: "C", text: "Keputusan pimpinan instansi lebih tinggi kedudukannya dibanding undang-undang", score: 0 },
          { key: "D", text: "Pelayanan publik hanya diberikan kepada warga yang memiliki rekomendasi khusus", score: 0 },
          { key: "E", text: "Sanksi disiplin pegawai sepenuhnya diserahkan pada kesepakatan informal", score: 0 },
        ],
        explanation:
          "Prinsip negara hukum (rechtstaat) dalam Pasal 1 ayat (3) UUD 1945 mensyaratkan asas legalitas, yakni setiap tindakan aparatur pemerintahan harus memiliki dasar hukum yang sah.",
      },
      {
        number: 2,
        category: "TIU",
        topic: "Deret Angka",
        scoring_type: "binary",
        question_text:
          "Tentukan angka berikutnya pada pola deret berikut: 4, 7, 13, 25, 49, ...",
        image_url: null,
        options: [
          { key: "A", text: "73", score: 0 },
          { key: "B", text: "85", score: 0 },
          { key: "C", text: "97", score: 5 },
          { key: "D", text: "98", score: 0 },
          { key: "E", text: "101", score: 0 },
        ],
        explanation:
          "Pola selisih antar suku adalah +3, +6, +12, +24 (masing-masing dikali 2). Maka selisih berikutnya adalah +48, sehingga 49 + 48 = 97.",
      },
      {
        number: 3,
        category: "TKP",
        topic: "Pelayanan Publik",
        scoring_type: "weighted",
        question_text:
          "Seorang warga lanjut usia kebingungan mengisi formulir layanan digital di loket Anda sementara antrean mulai memanjang. Sikap yang paling tepat Anda lakukan adalah...",
        image_url: null,
        options: [
          { key: "A", text: "Memintanya pulang terlebih dahulu agar dibantu anggota keluarganya", score: 1 },
          { key: "B", text: "Menyuruhnya membaca panduan di dinding loket secara mandiri", score: 2 },
          { key: "C", text: "Memintanya menunggu sampai seluruh antrean selesai baru dibantu", score: 3 },
          { key: "D", text: "Membantu mengisi formulir sambil tetap mengarahkan antrean lain agar tertib", score: 4 },
          { key: "E", text: "Segera mendampingi dengan ramah atau mengarahkan ke petugas pendamping khusus kelompok rentan agar layanan tetap cepat dan tertib", score: 5 },
        ],
        explanation:
          "Opsi E memperoleh bobot 5 karena menunjukkan empati, proaktif terhadap kelompok rentan, sekaligus menjaga efisiensi antrean pelayanan publik.",
      },
    ],
  };
}
