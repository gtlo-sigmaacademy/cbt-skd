// src/lib/scoring.ts
import {
  AnswerRecord,
  CategoryCode,
  CategoryScoreDetail,
  ExamAttempt,
  ExamPackage,
  Question,
  TopicAnalysis,
} from "@/types/cbt";

export interface EvaluatedAttemptResult {
  categories: Record<CategoryCode, CategoryScoreDetail>;
  totalScore: number;
  totalMaxScore: number;
  totalPassingGrade: number;
  passedAll: boolean;
  topicAnalyses: TopicAnalysis[];
  avgTimePerQuestionSeconds: number;
}

const CATEGORIES: CategoryCode[] = ["TWK", "TIU", "TKP"];

/**
 * Menghitung skor sebuah jawaban berdasarkan tipe penilaian CPNS:
 * - binary (TWK/TIU): benar = +5, salah = 0, kosong = 0
 * - weighted (TKP): bobot 1..5 sesuai opsi, kosong = 0
 */
export function getQuestionEarnedScore(
  question: Question,
  answer?: AnswerRecord
): number {
  if (!answer || !answer.selectedKey) return 0;
  const chosen = question.options.find((opt) => opt.key === answer.selectedKey);
  if (!chosen) return 0;
  return Number(chosen.score) || 0;
}

/**
 * Mendapatkan skor maksimum teoritis dari sebuah soal (standar BKN: 5)
 */
export function getQuestionMaxScore(question: Question): number {
  if (!question.options.length) return 5;
  return Math.max(...question.options.map((o) => Number(o.score) || 0), 5);
}

/**
 * Evaluasi komprehensif satu sesi ujian terhadap paket soal & ambang batas (sistem gugur).
 */
export function evaluateExamAttempt(
  pkg: ExamPackage,
  questions: Question[],
  answers: Record<string, AnswerRecord>
): EvaluatedAttemptResult {
  const categoryBuckets: Record<CategoryCode, Question[]> = {
    TWK: [],
    TIU: [],
    TKP: [],
  };

  for (const q of questions) {
    categoryBuckets[q.category].push(q);
  }

  const categories = {} as Record<CategoryCode, CategoryScoreDetail>;
  const topicMap = new Map<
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

  let totalTimeAll = 0;

  for (const cat of CATEGORIES) {
    const qs = categoryBuckets[cat];
    let score = 0;
    let maxScore = 0;
    let answeredCount = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    let catTime = 0;

    const tkpDist: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    for (const q of qs) {
      const ans = answers[q.id];
      const qMax = getQuestionMaxScore(q);
      const earned = getQuestionEarnedScore(q, ans);
      const timeSpent = ans?.timeSpentSeconds ?? 0;

      score += earned;
      maxScore += qMax;
      catTime += timeSpent;
      totalTimeAll += timeSpent;

      if (!ans || !ans.selectedKey) {
        unansweredCount += 1;
      } else {
        answeredCount += 1;
        if (q.scoringType === "binary") {
          if (earned === qMax && earned > 0) correctCount += 1;
          else wrongCount += 1;
        } else {
          // TKP weighted 1..5
          const clamped = Math.min(5, Math.max(1, Math.round(earned))) as
            | 1
            | 2
            | 3
            | 4
            | 5;
          if (earned >= 1 && earned <= 5) {
            tkpDist[clamped] += 1;
          }
          if (earned === 5) correctCount += 1;
          else wrongCount += 1;
        }
      }

      // Agregasi per sub-materi (topic)
      const topicKey = `${q.category}::${q.topic}`;
      const existing = topicMap.get(topicKey) ?? {
        category: q.category,
        topic: q.topic,
        totalQuestions: 0,
        earnedScore: 0,
        maxScore: 0,
        totalTime: 0,
        correctOrMaxCount: 0,
      };
      existing.totalQuestions += 1;
      existing.earnedScore += earned;
      existing.maxScore += qMax;
      existing.totalTime += timeSpent;
      if (earned === qMax && earned > 0) {
        existing.correctOrMaxCount += 1;
      }
      topicMap.set(topicKey, existing);
    }

    // Skala passing grade proporsional jika jumlah soal demo lebih kecil dari standar 110 soal,
    // namun tetap menggunakan passingGrades paket yang ditetapkan admin secara persis.
    const pg = pkg.passingGrades[cat];
    const passed = score >= pg;
    const accuracyPercent =
      maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;

    categories[cat] = {
      category: cat,
      score,
      maxScore,
      passingGrade: pg,
      passed,
      gap: score - pg,
      totalQuestions: qs.length,
      answeredCount,
      correctCount,
      wrongCount,
      unansweredCount,
      accuracyPercent,
      avgTimeSeconds: qs.length > 0 ? Math.round(catTime / qs.length) : 0,
      ...(cat === "TKP" ? { tkpDistribution: tkpDist } : {}),
    };
  }

  const totalScore =
    categories.TWK.score + categories.TIU.score + categories.TKP.score;
  const totalMaxScore =
    categories.TWK.maxScore + categories.TIU.maxScore + categories.TKP.maxScore;
  const totalPassingGrade = pkg.passingGrades.TOTAL;

  // Sistem gugur CPNS: wajib lolos di SETIAP kategori TWK, TIU, TKP dan total
  const passedAll =
    categories.TWK.passed &&
    categories.TIU.passed &&
    categories.TKP.passed &&
    totalScore >= totalPassingGrade;

  const topicAnalyses: TopicAnalysis[] = Array.from(topicMap.values())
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
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  return {
    categories,
    totalScore,
    totalMaxScore,
    totalPassingGrade,
    passedAll,
    topicAnalyses,
    avgTimePerQuestionSeconds:
      questions.length > 0 ? Math.round(totalTimeAll / questions.length) : 0,
  };
}

export interface ItemAnalysisStat {
  questionId: string;
  number: number;
  category: CategoryCode;
  topic: string;
  questionPreview: string;
  attemptCount: number;
  correctOrMaxRate: number; // 0..100
  avgScore: number; // 0..5
  difficultyLabel: "Terlalu Mudah" | "Ideal" | "Sulit" | "Sangat Sulit / Cek Kunci";
}

/**
 * Analisis Butir Soal (Item Analysis) untuk Dashboard Admin.
 */
export function computeItemAnalysis(
  questions: Question[],
  attempts: ExamAttempt[]
): ItemAnalysisStat[] {
  const completed = attempts.filter(
    (a) => a.status === "SUBMITTED" || a.status === "FORCE_SUBMITTED"
  );

  return questions.map((q) => {
    let totalEarned = 0;
    let maxHits = 0;
    const count = completed.length;

    for (const att of completed) {
      const earned = getQuestionEarnedScore(q, att.answers[q.id]);
      totalEarned += earned;
      if (earned >= 5) maxHits += 1;
    }

    const rate = count > 0 ? Math.round((maxHits / count) * 100) : 0;
    const avgScore = count > 0 ? Math.round((totalEarned / count) * 10) / 10 : 0;

    let difficultyLabel: ItemAnalysisStat["difficultyLabel"] = "Ideal";
    if (count > 0) {
      if (rate >= 85) difficultyLabel = "Terlalu Mudah";
      else if (rate < 25) difficultyLabel = "Sangat Sulit / Cek Kunci";
      else if (rate < 45) difficultyLabel = "Sulit";
    }

    return {
      questionId: q.id,
      number: q.number,
      category: q.category,
      topic: q.topic,
      questionPreview:
        q.questionText.length > 85
          ? `${q.questionText.slice(0, 85)}...`
          : q.questionText,
      attemptCount: count,
      correctOrMaxRate: rate,
      avgScore,
      difficultyLabel,
    };
  });
}
