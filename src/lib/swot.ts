// src/lib/swot.ts
import {
  CategoryCode,
  ExamAttempt,
  ExamPackage,
  Question,
  StudyRecommendation,
  SwotAnalysisResult,
  SwotItem,
  TopicAnalysis,
} from "@/types/cbt";
import { evaluateExamAttempt } from "./scoring";

const CATEGORY_LABELS: Record<CategoryCode, string> = {
  TWK: "Tes Wawasan Kebangsaan (TWK)",
  TIU: "Tes Intelegensia Umum (TIU)",
  TKP: "Tes Karakteristik Pribadi (TKP)",
};

const TOPIC_STRATEGIES: Record<string, string> = {
  "Pilar Negara":
    "Bedah ulang pasal-pasal krusial UUD 1945 (amandemen I–IV) serta pengamalan butir Pancasila secara kontekstual.",
  Nasionalisme:
    "Fokus pada studi kasus sikap kebangsaan, sejarah pergerakan nasional, dan implementasi wawasan nusantara.",
  Integritas:
    "Latih identifikasi konflik kepentingan, nilai antikorupsi KPK, serta kode etik ASN dalam skenario kerja.",
  "Bela Negara":
    "Pahami landasan hukum bela negara, ancaman non-militer modern, dan peran strategis profesi ASN.",
  "Bahasa Negara":
    "Kuasai kaidah EYD V, kalimat efektif, ide pokok paragraf, dan penulisan kata baku.",
  Silogisme:
    "Gunakan metode diagram Venn dan aturan modus ponens/tollens agar penarikan kesimpulan tidak terkecoh premis negatif.",
  "Deret Angka":
    "Biasakan mengenali pola 1 larik, 2 larik, Fibonacci, dan selisih bertingkat dengan target < 45 detik per soal.",
  "Perbandingan Kuantitatif":
    "Gunakan teknik penyederhanaan pecahan dan estimasi cepat tanpa menghitung desimal penuh.",
  "Analogi Verbal":
    "Rumuskan kalimat penghubung yang persis antara pasangan kata pertama lalu terapkan pada pilihan jawaban.",
  Figural:
    "Amati satu elemen grafis pada satu waktu (rotasi, pencerminan, jumlah sisi) untuk eliminasi opsi secara cepat.",
  "Pelayanan Publik":
    "Prioritaskan opsi yang proaktif, ramah, solutif, berorientasi kepuasan masyarakat, dan tetap taat SOP.",
  "Jejaring Kerja":
    "Pilih sikap kolaboratif, terbuka pada masukan lintas unit, dan aktif membangun sinergi profesional.",
  "Sosial Budaya":
    "Utamakan sikap inklusif, menghormati keberagaman, serta mampu beradaptasi di lingkungan multikultural.",
  TIK: "Pilih opsi yang mendorong pemanfaatan teknologi digital secara aman, efisien, dan terukur untuk kinerja instansi.",
  Profesionalisme:
    "Dahulukan tanggung jawab pekerjaan, target kinerja, dan objektivitas di atas kepentingan pribadi.",
  "Anti Radikalisme":
    "Pilih tindakan tegas menolak intoleransi/ekstremisme, mengedepankan tabayyun/klarifikasi, serta melapor sesuai prosedur.",
};

/**
 * Algoritma Matematis SWOT Dinamis & Rekomendasi Belajar Terpersonalisasi
 *
 * Definisi Matematis:
 * 1. Akurasi Sub-Materi A(t) = (Σ Skor Diperoleh pada topik t / Σ Skor Maksimum topik t) × 100%
 * 2. Margin Ambang Batas Kategori M(c) = Rata-rata Skor(c) - PG(c)
 * 3. Rasio Margin Relatif R(c) = M(c) / PG(c)
 * 4. Tren Skor ΔS = SkorTotal(sesi terakhir) - SkorTotal(sesi sebelumnya)
 * 5. Efisiensi Waktu E = Rata-rata detik terpakai per soal dibanding batas ideal (54 detik/soal)
 *
 * Klasifikasi:
 * - Strengths: Topik dengan A(t) >= 75% ATAU kategori dengan konsistensi lulus PG >= 80% sesi.
 * - Weaknesses: Kategori dengan rata-rata < PG ATAU topik dengan A(t) < 60%.
 * - Opportunities: Kategori/topik dengan gap kecil menuju PG (-15% <= R(c) < 0 atau 60% <= A(t) < 75%) sebagai quick wins, serta optimasi waktu.
 * - Threats: Risiko sistem gugur (pernah gagal PG di >=1 kategori meski total tinggi), tren skor menurun (ΔS < 0), atau risiko kehabisan waktu (sisa waktu < 5% durasi / soal kosong >= 10%).
 */
export function generateSwotAnalysis(
  attempts: ExamAttempt[],
  packagesById: Record<string, ExamPackage>,
  questionsByPackageId: Record<string, Question[]>
): SwotAnalysisResult {
  const completed = [...attempts]
    .filter((a) => a.status === "SUBMITTED" || a.status === "FORCE_SUBMITTED")
    .sort(
      (a, b) =>
        new Date(a.submittedAt ?? a.startedAt).getTime() -
        new Date(b.submittedAt ?? b.startedAt).getTime()
    );

  if (completed.length === 0) {
    return {
      strengths: [
        {
          id: "str-init",
          title: "Siap Memulai Pemetaan Kemampuan",
          metric: "0 Sesi",
          detail:
            "Selesaikan minimal 1 paket Try Out SKD untuk mengaktifkan pemetaan kekuatan per sub-materi secara otomatis.",
        },
      ],
      weaknesses: [],
      opportunities: [
        {
          id: "opp-init",
          title: "Mulai dengan Paket Try Out Diagnostik #1",
          metric: "Rekomendasi Awal",
          detail:
            "Kerjakan Try Out SKD CPNS Nasional #1 dalam kondisi penuh 100% fokus untuk mendapatkan baseline skor TWK, TIU, dan TKP.",
        },
      ],
      threats: [],
      recommendations: [
        {
          priority: "TINGGI",
          category: "MANAJEMEN_WAKTU",
          topic: "Baseline Diagnostik",
          targetGain: "Pemetaan Skor Awal",
          actionPlan:
            "Selesaikan 1 simulasi penuh agar mesin analitik dapat menyusun jadwal latihan harian berbasis gap Passing Grade.",
          dailyMinutes: 45,
        },
      ],
      topicStats: [],
    };
  }

  // Agregasi topik & kategori di seluruh riwayat sesi selesai
  const topicAgg = new Map<
    string,
    {
      category: CategoryCode;
      topic: string;
      totalQuestions: number;
      earnedScore: number;
      maxScore: number;
      totalTime: number;
      correctOrMaxCount: number;
    }
  >();

  const catTotals: Record<
    CategoryCode,
    { scoreSum: number; pgSum: number; passCount: number; count: number }
  > = {
    TWK: { scoreSum: 0, pgSum: 0, passCount: 0, count: 0 },
    TIU: { scoreSum: 0, pgSum: 0, passCount: 0, count: 0 },
    TKP: { scoreSum: 0, pgSum: 0, passCount: 0, count: 0 },
  };

  let totalUnansweredRatioSum = 0;
  let lowRemainingSessions = 0;

  for (const att of completed) {
    const pkg = packagesById[att.packageId];
    const qs = questionsByPackageId[att.packageId] ?? [];
    if (!pkg || qs.length === 0) continue;

    const evalRes = evaluateExamAttempt(pkg, qs, att.answers);

    let sessionUnanswered = 0;
    for (const cat of ["TWK", "TIU", "TKP"] as CategoryCode[]) {
      const detail = evalRes.categories[cat];
      catTotals[cat].scoreSum += detail.score;
      catTotals[cat].pgSum += detail.passingGrade;
      catTotals[cat].passCount += detail.passed ? 1 : 0;
      catTotals[cat].count += 1;
      sessionUnanswered += detail.unansweredCount;
    }

    totalUnansweredRatioSum += sessionUnanswered / qs.length;
    if (
      att.totalDurationSeconds > 0 &&
      att.remainingSeconds / att.totalDurationSeconds < 0.05
    ) {
      lowRemainingSessions += 1;
    }

    for (const t of evalRes.topicAnalyses) {
      const key = `${t.category}::${t.topic}`;
      const prev = topicAgg.get(key) ?? {
        category: t.category,
        topic: t.topic,
        totalQuestions: 0,
        earnedScore: 0,
        maxScore: 0,
        totalTime: 0,
        correctOrMaxCount: 0,
      };
      prev.totalQuestions += t.totalQuestions;
      prev.earnedScore += t.earnedScore;
      prev.maxScore += t.maxScore;
      prev.totalTime += t.avgTimeSeconds * t.totalQuestions;
      prev.correctOrMaxCount += t.correctOrMaxCount;
      topicAgg.set(key, prev);
    }
  }

  const topicStats: TopicAnalysis[] = Array.from(topicAgg.values())
    .map((t) => ({
      category: t.category,
      topic: t.topic,
      totalQuestions: t.totalQuestions,
      earnedScore: t.earnedScore,
      maxScore: t.maxScore,
      accuracyPercent:
        t.maxScore > 0 ? Math.round((t.earnedScore / t.maxScore) * 1000) / 10 : 0,
      avgTimeSeconds:
        t.totalQuestions > 0 ? Math.round(t.totalTime / t.totalQuestions) : 0,
      correctOrMaxCount: t.correctOrMaxCount,
    }))
    .sort((a, b) => b.accuracyPercent - a.accuracyPercent);

  const strengths: SwotItem[] = [];
  const weaknesses: SwotItem[] = [];
  const opportunities: SwotItem[] = [];
  const threats: SwotItem[] = [];
  const recommendations: StudyRecommendation[] = [];

  // 1. Evaluasi per Kategori (Passing Grade & Sistem Gugur)
  for (const cat of ["TWK", "TIU", "TKP"] as CategoryCode[]) {
    const stat = catTotals[cat];
    if (stat.count === 0) continue;
    const avgScore = Math.round(stat.scoreSum / stat.count);
    const avgPg = Math.round(stat.pgSum / stat.count);
    const passRate = Math.round((stat.passCount / stat.count) * 100);
    const gap = avgScore - avgPg;
    const relGap = avgPg > 0 ? gap / avgPg : 0;

    if (passRate >= 75 && gap >= 0) {
      strengths.push({
        id: `str-cat-${cat}`,
        category: cat,
        title: `Konsistensi ${CATEGORY_LABELS[cat]}`,
        metric: `Rata-rata ${avgScore} (+${gap} di atas PG)`,
        detail: `Lulus ambang batas pada ${passRate}% sesi. Pertahankan stabilitas skor ini sebagai modal poin total.`,
      });
    } else if (gap < 0) {
      weaknesses.push({
        id: `weak-cat-${cat}`,
        category: cat,
        title: `${cat} Masih di Bawah Ambang Batas`,
        metric: `Rata-rata ${avgScore} / PG ${avgPg} (${gap} poin)`,
        detail: `Tingkat kelulusan kategori ${cat} baru ${passRate}%. Perlu latihan terfokus untuk menutup selisih ${Math.abs(
          gap
        )} poin.`,
      });

      if (relGap >= -0.18) {
        opportunities.push({
          id: `opp-cat-${cat}`,
          category: cat,
          title: `Quick Win Ambang Batas ${cat}`,
          metric: `Gap hanya ${Math.abs(gap)} poin`,
          detail: `Selisih ${cat} menuju ambang batas relatif tipis (${Math.abs(
            gap
          )} poin). Tambahan ${Math.ceil(
            Math.abs(gap) / 5
          )} soal benar sudah mengamankan PG ${cat}.`,
        });
      }

      threats.push({
        id: `thr-pg-${cat}`,
        category: cat,
        title: `Risiko Sistem Gugur di Sub-Tes ${cat}`,
        metric: `Lulus PG ${passRate}%`,
        detail: `Pada seleksi CPNS BKN, gagal pada satu kategori (${cat}) otomatis menggugurkan kelulusan meskipun skor total tinggi.`,
      });
    }
  }

  // 2. Evaluasi per Sub-Materi (Topik)
  const strongTopics = topicStats.filter((t) => t.accuracyPercent >= 75);
  const weakTopics = [...topicStats]
    .filter((t) => t.accuracyPercent < 60)
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);
  const nearTopics = topicStats.filter(
    (t) => t.accuracyPercent >= 60 && t.accuracyPercent < 75
  );

  for (const t of strongTopics.slice(0, 3)) {
    strengths.push({
      id: `str-topic-${t.category}-${t.topic}`,
      category: t.category,
      title: `Penguasaan Kuat: ${t.topic} (${t.category})`,
      metric: `Akurasi ${t.accuracyPercent}%`,
      detail: `Performa sangat solid pada materi ${t.topic} dengan rata-rata waktu ${t.avgTimeSeconds} detik/soal.`,
    });
  }

  for (const t of weakTopics.slice(0, 3)) {
    weaknesses.push({
      id: `weak-topic-${t.category}-${t.topic}`,
      category: t.category,
      title: `Akurasi Rendah: ${t.topic} (${t.category})`,
      metric: `Akurasi ${t.accuracyPercent}%`,
      detail: `Menjadi salah satu penyumbang kehilangan poin terbesar di kategori ${t.category}.`,
    });

    recommendations.push({
      priority: "TINGGI",
      category: t.category,
      topic: t.topic,
      targetGain: `+${Math.max(10, Math.round((75 - t.accuracyPercent) * 0.4))} poin`,
      actionPlan:
        TOPIC_STRATEGIES[t.topic] ??
        `Pelajari kembali konsep dasar ${t.topic} dan kerjakan minimal 15 soal drill berwaktu setiap hari.`,
      dailyMinutes: 30,
    });
  }

  for (const t of nearTopics.slice(0, 2)) {
    opportunities.push({
      id: `opp-topic-${t.category}-${t.topic}`,
      category: t.category,
      title: `Potensi Lonjakan Cepat: ${t.topic} (${t.category})`,
      metric: `Akurasi ${t.accuracyPercent}%`,
      detail: `Hanya butuh sedikit pematangan konsep untuk menembus akurasi >80% pada materi ${t.topic}.`,
    });

    recommendations.push({
      priority: "SEDANG",
      category: t.category,
      topic: t.topic,
      targetGain: "+5 s.d. +10 poin",
      actionPlan:
        TOPIC_STRATEGIES[t.topic] ??
        `Lakukan review pembahasan soal salah pada ${t.topic} untuk memangkas kesalahan minor.`,
      dailyMinutes: 20,
    });
  }

  // 3. Evaluasi Tren Skor & Manajemen Waktu (Threats & Opportunities)
  if (completed.length >= 2) {
    const latest = completed[completed.length - 1];
    const prev = completed[completed.length - 2];
    const delta = latest.scores.TOTAL - prev.scores.TOTAL;
    if (delta < 0) {
      threats.push({
        id: "thr-trend-down",
        title: "Tren Skor Total Menurun",
        metric: `${delta} poin vs sesi sebelumnya`,
        detail: `Skor terakhir (${latest.scores.TOTAL}) turun dari sesi sebelumnya (${prev.scores.TOTAL}). Evaluasi kelelahan atau penurunan fokus.`,
      });
    } else if (delta > 0) {
      opportunities.push({
        id: "opp-momentum",
        title: "Momentum Kenaikan Skor Positif",
        metric: `+${delta} poin`,
        detail: `Tren skor meningkat konsisten. Jaga ritme latihan minimal 3 kali simulasi per minggu untuk menjaga puncak performa.`,
      });
    }
  }

  const avgUnansweredRatio = totalUnansweredRatioSum / completed.length;
  const slowTopics = topicStats.filter((t) => t.avgTimeSeconds > 65);

  if (lowRemainingSessions > 0 || avgUnansweredRatio >= 0.08) {
    threats.push({
      id: "thr-time",
      title: "Risiko Kehabisan Waktu di Akhir Sesi",
      metric: `${Math.round(avgUnansweredRatio * 100)}% rata-rata kosong`,
      detail:
        "Terdeteksi pola soal tidak terjawab atau sisa waktu sangat tipis. Terapkan aturan maksimal 50 detik/soal lalu gunakan tombol 'Lewatkan Soal'.",
    });

    recommendations.push({
      priority: "TINGGI",
      category: "MANAJEMEN_WAKTU",
      topic: "Strategi Pacing 100 Menit CAT BKN",
      targetGain: "Nol Soal Kosong",
      actionPlan:
        "Alokasikan 35 menit TKP (poin 1–5 wajib terisi semua), 25 menit TWK, dan 35 menit TIU, sisakan 5 menit untuk meninjau soal ragu-ragu.",
      dailyMinutes: 15,
    });
  } else if (slowTopics.length > 0) {
    opportunities.push({
      id: "opp-speed",
      title: `Optimasi Kecepatan pada ${slowTopics[0].topic}`,
      metric: `${slowTopics[0].avgTimeSeconds} dtk/soal`,
      detail: `Durasi pengerjaan ${slowTopics[0].topic} masih di atas standar ideal (54 dtk/soal). Latihan berwaktu akan menyisakan waktu ekstra untuk soal TIU.`,
    });
  }

  // Fallback jika salah satu kuadran kosong agar tampilan SWOT tetap informatif
  if (strengths.length === 0) {
    strengths.push({
      id: "str-fallback",
      title: "Komitmen Latihan Terukur",
      metric: `${completed.length} Sesi Selesai`,
      detail:
        "Anda telah memiliki data historis terukur. Teruskan latihan rutin hingga akurasi tiap sub-materi melewati 75%.",
    });
  }
  if (weaknesses.length === 0) {
    weaknesses.push({
      id: "weak-fallback",
      title: "Tidak Ada Kelemahan Kritis Terdeteksi",
      metric: "Semua Kategori Aman",
      detail:
        "Seluruh kategori telah melampaui ambang batas. Fokuskan latihan pada soal bertipe HOTS untuk mengejar peringkat teratas.",
    });
  }
  if (opportunities.length === 0) {
    opportunities.push({
      id: "opp-fallback",
      title: "Peningkatan Skor Peringkat Perangkingan SKD",
      metric: "Target Top 10%",
      detail:
        "Karena ambang batas sudah aman, tingkatkan distribusi poin 5 pada soal TKP untuk memaksimalkan skor akhir seleksi.",
    });
  }
  if (threats.length === 0) {
    threats.push({
      id: "thr-fallback",
      title: "Jaga Konsistensi Menjelang Hari H",
      metric: "Risiko Rendah",
      detail:
        "Waspadai rasa terlalu percaya diri (overconfidence). Tetap lakukan simulasi berkala agar ketelitian baca soal tidak menurun.",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      priority: "OPTIMALISASI",
      category: "TKP",
      topic: "Optimalisasi Poin 5 TKP & Soal HOTS TIU",
      targetGain: "+15 s.d. +25 poin",
      actionPlan:
        "Latih pembedaan opsi bernilai 4 vs 5 pada TKP dan percepat kalkulasi TIU untuk mengamankan posisi perangkingan tertinggi.",
      dailyMinutes: 25,
    });
  }

  return {
    strengths,
    weaknesses,
    opportunities,
    threats,
    recommendations: recommendations.slice(0, 5),
    topicStats,
  };
}
