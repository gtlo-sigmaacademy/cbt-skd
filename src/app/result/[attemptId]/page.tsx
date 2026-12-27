// src/app/result/[attemptId]/page.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Printer,
  BookOpenCheck,
  Target,
  AlertCircle,
  Flag,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { useCbt } from "@/context/CbtProvider";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { evaluateExamAttempt, getQuestionEarnedScore } from "@/lib/scoring";
import { CategoryCode } from "@/types/cbt";
import { SigmaLogo } from "@/components/ui/SigmaLogo";
import { MathText } from "@/components/ui/MathText";
import { FiguralDiagram } from "@/components/ui/FiguralDiagram";

type ReviewFilter = "ALL" | "WRONG" | "DOUBTFUL" | "TWK" | "TIU" | "TKP";

export default function ExamResultPage() {
  const params = useParams<{ attemptId: string }>();
  const { isHydrated, attempts, packages, questions, settings } = useCbt();
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("ALL");

  const attempt = useMemo(
    () => attempts.find((a) => a.id === params.attemptId) ?? null,
    [attempts, params.attemptId]
  );

  const pkg = useMemo(
    () => (attempt ? packages.find((p) => p.id === attempt.packageId) ?? null : null),
    [packages, attempt]
  );

  const pkgQuestions = useMemo(
    () =>
      attempt
        ? questions
            .filter((q) => q.packageId === attempt.packageId)
            .sort((a, b) => a.number - b.number)
        : [],
    [questions, attempt]
  );

  const evaluation = useMemo(() => {
    if (!attempt || !pkg) return null;
    return evaluateExamAttempt(pkg, pkgQuestions, attempt.answers);
  }, [attempt, pkg, pkgQuestions]);

  const filteredQuestions = useMemo(() => {
    if (!attempt) return [];
    return pkgQuestions.filter((q) => {
      const ans = attempt.answers[q.id];
      const earned = getQuestionEarnedScore(q, ans);
      if (reviewFilter === "TWK" || reviewFilter === "TIU" || reviewFilter === "TKP") {
        return q.category === reviewFilter;
      }
      if (reviewFilter === "DOUBTFUL") return Boolean(ans?.isDoubtful);
      if (reviewFilter === "WRONG") {
        return q.scoringType === "binary" ? earned < 5 : earned < 4;
      }
      return true;
    });
  }, [pkgQuestions, attempt, reviewFilter]);

  if (!isHydrated) {
    return (
      <div className="ambient-mesh-bg min-h-screen p-6">
        <div className="mx-auto max-w-6xl space-y-4 pt-12">
          <div className="h-44 rounded-3xl glass-shimmer" />
          <div className="h-72 rounded-3xl glass-shimmer" />
        </div>
      </div>
    );
  }

  if (!attempt || !pkg || !evaluation) {
    return (
      <div className="ambient-mesh-bg min-h-screen">
        <AppNavbar />
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <div className="glass-panel rounded-3xl p-8">
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Data Hasil Try Out Tidak Ditemukan
            </h1>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B4FA3] px-4 py-2.5 text-sm font-bold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const weakPriorityTopics = evaluation.topicAnalyses
    .filter((t) => t.accuracyPercent < 80)
    .slice(0, 5);

  return (
    <div className="ambient-mesh-bg min-h-screen pb-16">
      <AppNavbar />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-7 space-y-7">
        <div className="hidden print:flex items-center gap-4 border-b-2 border-slate-900 pb-4 mb-4">
          <SigmaLogo />
          <div>
            <h2 className="text-lg font-extrabold uppercase tracking-wide">
              {settings.platformName}
            </h2>
            <p className="text-xs">{settings.institutionAddress}</p>
            <p className="text-xs">Telp: {settings.institutionPhone}</p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl glass-panel px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-white/80"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dashboard
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B4FA3] px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm hover:opacity-95"
          >
            <Printer className="h-4 w-4" />
            Cetak / Simpan PDF
          </button>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
          className={`glass-panel-elevated rounded-3xl p-6 sm:p-8 border-l-8 ${
            evaluation.passedAll
              ? "border-l-emerald-500"
              : "border-l-rose-500"
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider mb-3 border shadow-sm bg-white/80 dark:bg-slate-900/70">
                {evaluation.passedAll ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="text-emerald-700 dark:text-emerald-400">
                      LULUS AMBANG BATAS (PASSING GRADE)
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-rose-600" />
                    <span className="text-rose-700 dark:text-rose-400">
                      BELUM LULUS AMBANG BATAS
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {pkg.title}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                Peserta: <strong>{attempt.userName}</strong> • Selesai pada{" "}
                {new Date(attempt.submittedAt ?? attempt.updatedAt).toLocaleString(
                  "id-ID"
                )}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Aturan Sistem Gugur CPNS: Peserta wajib melampaui nilai ambang
                batas pada setiap sub-tes (TWK, TIU, dan TKP) sekaligus.
              </p>
            </div>

            <div className="flex items-center gap-5 shrink-0">
              <div className="rounded-3xl bg-white/75 dark:bg-slate-900/70 border border-white/60 dark:border-slate-700 px-6 py-4 text-center shadow-glass-sm">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Skor Total
                </p>
                <p className="text-4xl font-extrabold text-[#0B4FA3] dark:text-sky-400">
                  {evaluation.totalScore}
                </p>
                <p className="text-xs font-semibold text-slate-500">
                  PG Total: {evaluation.totalPassingGrade} / Maks{" "}
                  {evaluation.totalMaxScore}
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(["TWK", "TIU", "TKP"] as CategoryCode[]).map((cat) => {
            const d = evaluation.categories[cat];
            const scorePct =
              d.maxScore > 0 ? Math.min(100, (d.score / d.maxScore) * 100) : 0;
            const pgPct =
              d.maxScore > 0
                ? Math.min(100, (d.passingGrade / d.maxScore) * 100)
                : 0;

            return (
              <div key={cat} className="glass-panel rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {cat}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {d.totalQuestions} Soal • Rata-rata {d.avgTimeSeconds} dtk/soal
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      d.passed
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    {d.passed ? "LULUS" : "TIDAK LULUS"}
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                      {d.score}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 ml-1">
                      / {d.maxScore}
                    </span>
                  </div>
                  <span
                    className={`text-sm font-extrabold ${
                      d.gap >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {d.gap >= 0 ? `+${d.gap}` : d.gap} dari PG ({d.passingGrade})
                  </span>
                </div>

                <div className="relative h-3.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-visible">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      d.passed ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                    style={{ width: `${scorePct}%` }}
                  />
                  <div
                    title={`Ambang Batas: ${d.passingGrade}`}
                    className="absolute -top-1 -bottom-1 w-0.5 bg-slate-900 dark:bg-white"
                    style={{ left: `${pgPct}%` }}
                  />
                </div>

                {cat !== "TKP" ? (
                  <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                    <div className="rounded-xl bg-emerald-500/10 py-1.5">
                      <p className="font-extrabold text-emerald-700 dark:text-emerald-300">
                        {d.correctCount}
                      </p>
                      <p className="text-[10px]">Benar</p>
                    </div>
                    <div className="rounded-xl bg-rose-500/10 py-1.5">
                      <p className="font-extrabold text-rose-700 dark:text-rose-300">
                        {d.wrongCount}
                      </p>
                      <p className="text-[10px]">Salah</p>
                    </div>
                    <div className="rounded-xl bg-slate-500/10 py-1.5">
                      <p className="font-extrabold text-slate-700 dark:text-slate-300">
                        {d.unansweredCount}
                      </p>
                      <p className="text-[10px]">Kosong</p>
                    </div>
                  </div>
                ) : (
                  <div className="pt-1">
                    <p className="text-[11px] font-bold text-slate-500 mb-1.5">
                      Distribusi Bobot Poin TKP (1–5):
                    </p>
                    <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
                      {([5, 4, 3, 2, 1] as const).map((pt) => (
                        <div
                          key={pt}
                          className="rounded-lg bg-white/65 dark:bg-slate-800/70 border border-white/50 dark:border-slate-700 py-1"
                        >
                          <p className="text-[10px] font-bold text-slate-500">
                            Poin {pt}
                          </p>
                          <p className="font-extrabold text-slate-900 dark:text-white">
                            {d.tkpDistribution?.[pt] ?? 0}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <Target className="h-5 w-5 text-[#0B4FA3]" />
              Akurasi per Sub-Materi
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={evaluation.topicAnalyses}
                  layout="vertical"
                  margin={{ left: 16, right: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="topic"
                    width={120}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="accuracyPercent" name="Akurasi (%)" radius={[0, 8, 8, 0]}>
                    {evaluation.topicAnalyses.map((entry, idx) => (
                      <Cell
                        key={`cell-${idx}`}
                        fill={
                          entry.accuracyPercent >= 75
                            ? "#10b981"
                            : entry.accuracyPercent >= 60
                            ? "#f59e0b"
                            : "#ef4444"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6 lg:col-span-5 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-[#F58220]" />
              Prioritas Peningkatan Materi
            </h2>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 rounded-xl bg-white/60 dark:bg-slate-800/60 px-3 py-2">
              <Clock className="h-4 w-4 text-[#0B4FA3]" />
              Rata-rata waktu pengerjaan:{" "}
              <strong>{evaluation.avgTimePerQuestionSeconds} detik/soal</strong>
            </div>

            {weakPriorityTopics.length === 0 ? (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/30 p-4 text-xs text-emerald-800 dark:text-emerald-200 font-semibold">
                Luar biasa! Seluruh sub-materi pada paket ini telah mencapai
                akurasi di atas 80%. Pertahankan konsistensi dan lanjutkan ke
                paket HOTS berikutnya.
              </div>
            ) : (
              <div className="space-y-2.5">
                {weakPriorityTopics.map((t) => (
                  <div
                    key={`${t.category}-${t.topic}`}
                    className="rounded-2xl bg-white/65 dark:bg-slate-800/60 border border-white/50 dark:border-slate-700 p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-900 dark:text-white">
                        {t.topic} ({t.category})
                      </span>
                      <span className="text-rose-600">{t.accuracyPercent}%</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                      Skor {t.earnedScore}/{t.maxScore} • Rata-rata{" "}
                      {t.avgTimeSeconds} dtk/soal. Ulangi pembahasan soal yang
                      keliru pada topik ini dan latih 15 soal drill harian.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="glass-panel rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpenCheck className="h-5 w-5 text-[#0B4FA3]" />
              Pembahasan Soal Lengkap ({filteredQuestions.length} Soal)
            </h2>
            <div className="no-print flex flex-wrap gap-1.5">
              {(
                [
                  { id: "ALL", label: "Semua" },
                  { id: "WRONG", label: "Salah / Kurang Optimal" },
                  { id: "DOUBTFUL", label: "Ragu-Ragu" },
                  { id: "TWK", label: "TWK" },
                  { id: "TIU", label: "TIU" },
                  { id: "TKP", label: "TKP" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setReviewFilter(f.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    reviewFilter === f.id
                      ? "bg-[#0B4FA3] text-white"
                      : "bg-white/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const ans = attempt.answers[q.id];
              const earned = getQuestionEarnedScore(q, ans);
              const bestOption = [...q.options].sort(
                (a, b) => b.score - a.score
              )[0];

              return (
                <div
                  key={q.id}
                  className="rounded-2xl bg-white/75 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#0B4FA3] px-2.5 py-1 text-xs font-extrabold text-white">
                        No. {q.number}
                      </span>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        {q.category} • {q.topic}
                      </span>
                      {ans?.isDoubtful && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                          <Flag className="h-3 w-3" /> Ragu-Ragu
                        </span>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${
                        earned === 5
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : earned > 0
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      Poin Diperoleh: +{earned}
                    </span>
                  </div>

                  <MathText
                    as="p"
                    text={q.questionText}
                    className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line"
                  />

                  <FiguralDiagram
                    imageUrl={q.imageUrl}
                    questionNumber={q.number}
                    compact
                  />

                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt) => {
                      const isUserChoice = ans?.selectedKey === opt.key;
                      const isBest = opt.key === bestOption?.key;

                      return (
                        <div
                          key={opt.key}
                          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-center justify-between gap-3 ${
                            isBest
                              ? "bg-emerald-500/15 border-emerald-500/50 text-slate-900 dark:text-white font-semibold"
                              : isUserChoice
                              ? "bg-rose-500/15 border-rose-400/60 text-slate-900 dark:text-white"
                              : "bg-white/50 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-700/60 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <span>
                            <strong>{opt.key}.</strong> <MathText text={opt.text} />
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isUserChoice && (
                              <span className="rounded-md bg-slate-900 text-white px-2 py-0.5 text-[10px] font-bold">
                                Jawaban Anda
                              </span>
                            )}
                            {q.scoringType === "weighted" ? (
                              <span className="rounded-md bg-sky-500/15 text-[#0B4FA3] dark:text-sky-300 px-2 py-0.5 text-[10px] font-extrabold">
                                Bobot {opt.score}
                              </span>
                            ) : (
                              isBest && (
                                <span className="rounded-md bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-bold">
                                  Kunci (+5)
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-sky-500/10 border border-sky-400/30 p-3.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    <p className="font-extrabold text-[#0B4FA3] dark:text-sky-300 mb-1">
                      Pembahasan:
                    </p>
                    <MathText as="p" text={q.explanation} className="leading-relaxed" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
