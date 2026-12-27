// src/app/exam/[id]/page.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid,
  Save,
  Send,
  SkipForward,
  Wifi,
  X,
} from "lucide-react";
import { useCbt } from "@/context/CbtProvider";
import { evaluateExamAttempt } from "@/lib/scoring";
import { AnswerRecord, ExamAttempt, OptionKey } from "@/types/cbt";
import { SigmaLogo } from "@/components/ui/SigmaLogo";
import { MathText } from "@/components/ui/MathText";
import { FiguralDiagram } from "@/components/ui/FiguralDiagram";

type FontScale = "sm" | "md" | "lg";

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export default function ExamRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    isHydrated,
    currentUser,
    packages,
    questions,
    attempts,
    settings,
    saveAttempt,
  } = useCbt();

  const packageId = params.id;
  const pkg = useMemo(
    () => packages.find((p) => p.id === packageId) ?? null,
    [packages, packageId]
  );

  const pkgQuestions = useMemo(
    () =>
      questions
        .filter((q) => q.packageId === packageId)
        .sort((a, b) => a.number - b.number),
    [questions, packageId]
  );

  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [fontScale, setFontScale] = useState<FontScale>("md");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<"Tersimpan" | "Menyimpan...">(
    "Tersimpan"
  );
  const [tabWarning, setTabWarning] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const attemptRef = useRef<ExamAttempt | null>(null);
  attemptRef.current = attempt;

  useEffect(() => {
    if (!isHydrated || !pkg || !currentUser || attemptRef.current) return;

    const existingActive = attempts.find(
      (a) =>
        a.userId === currentUser.id &&
        a.packageId === pkg.id &&
        a.status === "IN_PROGRESS"
    );

    if (existingActive) {
      setAttempt(existingActive);
      return;
    }

    const totalSec = pkg.durationMinutes * 60;
    const freshAttempt: ExamAttempt = {
      id:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: currentUser.id,
      userName: currentUser.fullName,
      packageId: pkg.id,
      packageTitle: pkg.title,
      status: "IN_PROGRESS",
      startedAt: new Date().toISOString(),
      submittedAt: null,
      remainingSeconds: totalSec,
      totalDurationSeconds: totalSec,
      tabSwitchCount: 0,
      answers: {},
      scores: { TWK: 0, TIU: 0, TKP: 0, TOTAL: 0 },
      passed: { TWK: false, TIU: false, TKP: false, ALL: false },
      updatedAt: new Date().toISOString(),
    };

    setAttempt(freshAttempt);
    void saveAttempt(freshAttempt);
  }, [isHydrated, pkg, currentUser, attempts, saveAttempt]);

  const persistAttempt = useCallback(
    async (next: ExamAttempt) => {
      setAutosaveStatus("Menyimpan...");
      await saveAttempt(next);
      setAutosaveStatus("Tersimpan");
    },
    [saveAttempt]
  );

  const finalizeExam = useCallback(
    async (forced = false) => {
      const current = attemptRef.current;
      if (!current || !pkg || isSubmitting) return;
      setIsSubmitting(true);

      const evalRes = evaluateExamAttempt(pkg, pkgQuestions, current.answers);
      const completed: ExamAttempt = {
        ...current,
        status: forced ? "FORCE_SUBMITTED" : "SUBMITTED",
        submittedAt: new Date().toISOString(),
        scores: {
          TWK: evalRes.categories.TWK.score,
          TIU: evalRes.categories.TIU.score,
          TKP: evalRes.categories.TKP.score,
          TOTAL: evalRes.totalScore,
        },
        passed: {
          TWK: evalRes.categories.TWK.passed,
          TIU: evalRes.categories.TIU.passed,
          TKP: evalRes.categories.TKP.passed,
          ALL: evalRes.passedAll,
        },
        updatedAt: new Date().toISOString(),
      };

      await saveAttempt(completed);
      router.replace(`/result/${completed.id}`);
    },
    [pkg, pkgQuestions, isSubmitting, saveAttempt, router]
  );

  useEffect(() => {
    if (!attempt || attempt.status !== "IN_PROGRESS") return;

    const timer = window.setInterval(() => {
      setAttempt((prev) => {
        if (!prev || prev.status !== "IN_PROGRESS") return prev;
        const nextRem = Math.max(0, prev.remainingSeconds - 1);
        const activeQ = pkgQuestions[currentIdx];
        const nextAnswers = { ...prev.answers };

        if (activeQ) {
          const prevAns = nextAnswers[activeQ.id] ?? {
            selectedKey: null,
            isDoubtful: false,
            timeSpentSeconds: 0,
            updatedAt: new Date().toISOString(),
          };
          nextAnswers[activeQ.id] = {
            ...prevAns,
            timeSpentSeconds: prevAns.timeSpentSeconds + 1,
          };
        }

        const updated: ExamAttempt = {
          ...prev,
          remainingSeconds: nextRem,
          answers: nextAnswers,
          updatedAt: new Date().toISOString(),
        };

        if (nextRem % 5 === 0) {
          void persistAttempt(updated);
        }

        if (nextRem <= 0) {
          void finalizeExam(true);
        }

        return updated;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [attempt?.id, attempt?.status, currentIdx, pkgQuestions, persistAttempt, finalizeExam]);

  useEffect(() => {
    if (!attempt || attempt.status !== "IN_PROGRESS") return;
    const handleVisibility = () => {
      if (document.hidden && attemptRef.current) {
        const nextCount = attemptRef.current.tabSwitchCount + 1;
        const updated: ExamAttempt = {
          ...attemptRef.current,
          tabSwitchCount: nextCount,
          updatedAt: new Date().toISOString(),
        };
        setAttempt(updated);
        void persistAttempt(updated);
        setTabWarning(
          `Peringatan pindah tab ke-${nextCount} (batas toleransi sistem: ${settings.maxTabSwitches} kali). Tetap fokus di ruang ujian.`
        );
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [attempt?.id, attempt?.status, settings.maxTabSwitches, persistAttempt]);

  const currentQuestion = pkgQuestions[currentIdx] ?? null;
  const currentAnswer: AnswerRecord | undefined = currentQuestion
    ? attempt?.answers[currentQuestion.id]
    : undefined;

  const handleSelectOption = useCallback(
    (key: OptionKey) => {
      if (!attempt || !currentQuestion) return;
      const prevAns = attempt.answers[currentQuestion.id];
      const nextAns: AnswerRecord = {
        selectedKey: key,
        isDoubtful: prevAns?.isDoubtful ?? false,
        timeSpentSeconds: prevAns?.timeSpentSeconds ?? 0,
        updatedAt: new Date().toISOString(),
      };
      const updated: ExamAttempt = {
        ...attempt,
        answers: {
          ...attempt.answers,
          [currentQuestion.id]: nextAns,
        },
        updatedAt: new Date().toISOString(),
      };
      setAttempt(updated);
      void persistAttempt(updated);
    },
    [attempt, currentQuestion, persistAttempt]
  );

  const handleToggleDoubtful = useCallback(() => {
    if (!attempt || !currentQuestion) return;
    const prevAns = attempt.answers[currentQuestion.id];
    const nextAns: AnswerRecord = {
      selectedKey: prevAns?.selectedKey ?? null,
      isDoubtful: !(prevAns?.isDoubtful ?? false),
      timeSpentSeconds: prevAns?.timeSpentSeconds ?? 0,
      updatedAt: new Date().toISOString(),
    };
    const updated: ExamAttempt = {
      ...attempt,
      answers: {
        ...attempt.answers,
        [currentQuestion.id]: nextAns,
      },
      updatedAt: new Date().toISOString(),
    };
    setAttempt(updated);
    void persistAttempt(updated);
  }, [attempt, currentQuestion, persistAttempt]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finishModalOpen) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const upper = e.key.toUpperCase();
      if (["A", "B", "C", "D", "E"].includes(upper)) {
        handleSelectOption(upper as OptionKey);
      } else if (e.key === "ArrowRight") {
        setCurrentIdx((i) => Math.min(pkgQuestions.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setCurrentIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finishModalOpen, handleSelectOption, pkgQuestions.length]);

  const navSummary = useMemo(() => {
    let answered = 0;
    let doubtful = 0;
    let empty = 0;
    for (const q of pkgQuestions) {
      const a = attempt?.answers[q.id];
      if (a?.isDoubtful) doubtful += 1;
      else if (a?.selectedKey) answered += 1;
      else empty += 1;
    }
    return { answered, doubtful, empty };
  }, [pkgQuestions, attempt?.answers]);

  if (!isHydrated || !pkg || !attempt || !currentQuestion) {
    return (
      <div className="exam-calm-bg min-h-screen flex items-center justify-center p-6">
        <div className="glass-exam-panel rounded-2xl p-8 max-w-md w-full text-center">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Menyiapkan ruang ujian CAT CPNS...
          </p>
        </div>
      </div>
    );
  }

  const isLowTime = attempt.remainingSeconds < 600;
  const textSizeClass =
    fontScale === "sm"
      ? "text-sm leading-relaxed"
      : fontScale === "lg"
      ? "text-lg leading-relaxed"
      : "text-base leading-relaxed";

  const NavigationGrid = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 py-2">
          <p className="font-extrabold text-emerald-700 dark:text-emerald-300">
            {navSummary.answered}
          </p>
          <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
            Dijawab
          </p>
        </div>
        <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 py-2">
          <p className="font-extrabold text-amber-700 dark:text-amber-300">
            {navSummary.doubtful}
          </p>
          <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
            Ragu-Ragu
          </p>
        </div>
        <div className="rounded-xl bg-slate-500/10 border border-slate-300 dark:border-slate-700 py-2">
          <p className="font-extrabold text-slate-700 dark:text-slate-200">
            {navSummary.empty}
          </p>
          <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
            Kosong
          </p>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {pkgQuestions.map((q, idx) => {
          const ans = attempt.answers[q.id];
          const isActive = idx === currentIdx;
          const isDoubt = Boolean(ans?.isDoubtful);
          const isAnswered = Boolean(ans?.selectedKey);

          let styleClass =
            "bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600";
          if (isDoubt) {
            styleClass =
              "bg-amber-400 text-slate-950 border-amber-500 font-extrabold";
          } else if (isAnswered) {
            styleClass =
              "bg-emerald-500 text-white border-emerald-600 font-extrabold";
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setCurrentIdx(idx);
                setDrawerOpen(false);
              }}
              className={`relative h-10 rounded-xl border text-xs font-bold transition ${styleClass} ${
                isActive ? "ring-2 ring-sky-500 ring-offset-2 shadow-glass-glow" : ""
              }`}
            >
              {q.number}
              {ans?.selectedKey && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[9px] font-bold text-white">
                  {ans.selectedKey}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
        <p className="font-semibold text-slate-700 dark:text-slate-200">
          Pintasan Keyboard (Laptop):
        </p>
        <p>Tekan A–E untuk memilih jawaban • Panah ← / → pindah soal.</p>
      </div>
    </div>
  );

  return (
    <div className="exam-calm-bg min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 glass-exam-panel border-x-0 border-t-0 rounded-none px-3 sm:px-6 py-3">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SigmaLogo compact />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate max-w-[210px] sm:max-w-md">
                {pkg.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold">{currentUser?.fullName}</span>
                <span>•</span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                    currentQuestion.category === "TWK"
                      ? "bg-sky-600 text-white"
                      : currentQuestion.category === "TIU"
                      ? "bg-indigo-600 text-white"
                      : "bg-[#F58220] text-white"
                  }`}
                >
                  {currentQuestion.category} — {currentQuestion.topic}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 p-0.5">
              {(
                [
                  { id: "sm", label: "A-" },
                  { id: "md", label: "A" },
                  { id: "lg", label: "A+" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFontScale(item.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    fontScale === item.id
                      ? "bg-[#0B4FA3] text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <span className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Wifi className="h-3.5 w-3.5" />
              {autosaveStatus}
            </span>

            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-mono text-sm sm:text-base font-extrabold border ${
                isLowTime
                  ? "bg-rose-600 text-white border-rose-700 animate-pulse"
                  : "bg-slate-900 text-white border-slate-800 dark:bg-sky-950 dark:border-sky-800"
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatClock(attempt.remainingSeconds)}
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-xl bg-[#0B4FA3] px-3 py-2 text-xs font-bold text-white"
            >
              <Grid className="h-4 w-4" />
              Soal
            </button>
          </div>
        </div>
      </header>

      {tabWarning && (
        <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 pt-3">
          <div className="rounded-xl bg-amber-500/15 border border-amber-500/40 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-semibold text-amber-900 dark:text-amber-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {tabWarning}
            </span>
            <button
              type="button"
              onClick={() => setTabWarning(null)}
              className="underline"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl w-full flex-1 px-3 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 xl:col-span-9 space-y-5">
          <div className="glass-exam-panel rounded-2xl p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B4FA3] text-sm font-extrabold text-white">
                  {currentQuestion.number}
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Soal Nomor {currentQuestion.number} dari {pkgQuestions.length}
                  </p>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {currentQuestion.category} • {currentQuestion.topic} •{" "}
                    {currentQuestion.scoringType === "weighted"
                      ? "Penilaian Bobot 1–5 (TKP)"
                      : "Penilaian Benar +5 / Salah 0"}
                  </p>
                </div>
              </div>

              {currentAnswer?.isDoubtful && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 border border-amber-500/50 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-200">
                  <Flag className="h-3.5 w-3.5" />
                  Ditandai Ragu-Ragu
                </span>
              )}
            </div>

            <MathText
              as="div"
              text={currentQuestion.questionText}
              className={`text-slate-900 dark:text-slate-100 whitespace-pre-line font-medium ${textSizeClass}`}
            />

            <FiguralDiagram
              imageUrl={currentQuestion.imageUrl}
              questionNumber={currentQuestion.number}
            />

            <div className="mt-6 space-y-3">
              {currentQuestion.options.map((opt) => {
                const isSelected = currentAnswer?.selectedKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleSelectOption(opt.key)}
                    className={`w-full text-left rounded-2xl border p-4 flex items-start gap-3.5 transition ${
                      isSelected
                        ? "bg-sky-500/15 border-[#0B4FA3] ring-2 ring-[#0B4FA3]/30 dark:bg-sky-500/20 dark:border-sky-400"
                        : "bg-white/75 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 hover:border-sky-400"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold border ${
                        isSelected
                          ? "bg-[#0B4FA3] text-white border-[#0B4FA3]"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600"
                      }`}
                    >
                      {opt.key}
                    </span>
                    <MathText
                      as="span"
                      text={opt.text}
                      className={`text-slate-800 dark:text-slate-100 ${textSizeClass}`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-exam-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-800 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>

              <button
                type="button"
                onClick={handleToggleDoubtful}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold border transition ${
                  currentAnswer?.isDoubtful
                    ? "bg-amber-400 text-slate-950 border-amber-500"
                    : "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-400/50 hover:bg-amber-500/20"
                }`}
              >
                <Flag className="h-4 w-4" />
                {currentAnswer?.isDoubtful ? "Hapus Ragu-Ragu" : "Tandai Ragu-Ragu"}
              </button>

              <button
                type="button"
                onClick={() =>
                  setCurrentIdx((i) =>
                    i < pkgQuestions.length - 1 ? i + 1 : 0
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-800 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                <SkipForward className="h-4 w-4" />
                Lewatkan Soal
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (attempt) void persistAttempt(attempt);
                  if (currentIdx < pkgQuestions.length - 1) {
                    setCurrentIdx((i) => i + 1);
                  } else {
                    setFinishModalOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B4FA3] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:opacity-95"
              >
                <Save className="h-4 w-4" />
                {currentIdx < pkgQuestions.length - 1
                  ? "Simpan & Lanjutkan"
                  : "Simpan Jawaban"}
                {currentIdx < pkgQuestions.length - 1 && (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setFinishModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <Send className="h-4 w-4" />
                Selesai Ujian
              </button>
            </div>
          </div>
        </section>

        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24">
          <div className="glass-exam-panel rounded-2xl p-5">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Grid className="h-4 w-4 text-[#0B4FA3]" />
              Navigasi Nomor Soal
            </h2>
            <NavigationGrid />
          </div>
        </aside>
      </main>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center sm:justify-end"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel-elevated w-full sm:w-96 sm:h-full max-h-[82vh] sm:max-h-full overflow-y-auto rounded-t-3xl sm:rounded-none sm:rounded-l-3xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Navigasi Nomor Soal
                </h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <NavigationGrid />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {finishModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="glass-panel-elevated w-full max-w-md rounded-3xl p-6"
            >
              <div className="flex items-center gap-2.5 mb-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Konfirmasi Selesai Ujian
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-4">
                Pastikan Anda telah memeriksa kembali seluruh jawaban sebelum
                mengakhiri sesi Try Out.
              </p>

              <div className="grid grid-cols-3 gap-2.5 text-center mb-5">
                <div className="rounded-2xl bg-emerald-500/15 p-3">
                  <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                    {navSummary.answered}
                  </p>
                  <p className="text-[11px] font-semibold">Terjawab</p>
                </div>
                <div className="rounded-2xl bg-amber-500/15 p-3">
                  <p className="text-xl font-extrabold text-amber-700 dark:text-amber-300">
                    {navSummary.doubtful}
                  </p>
                  <p className="text-[11px] font-semibold">Ragu-Ragu</p>
                </div>
                <div className="rounded-2xl bg-rose-500/15 p-3">
                  <p className="text-xl font-extrabold text-rose-700 dark:text-rose-300">
                    {navSummary.empty}
                  </p>
                  <p className="text-[11px] font-semibold">Kosong</p>
                </div>
              </div>

              {navSummary.empty > 0 && (
                <div className="mb-4 rounded-xl bg-amber-500/15 border border-amber-500/30 p-3 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  Masih terdapat {navSummary.empty} soal yang belum dijawab.
                  Pada CPNS tidak ada pengurangan nilai untuk jawaban salah.
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFinishModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60"
                >
                  Kembali ke Soal
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void finalizeExam(false)}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isSubmitting ? "Menghitung Skor..." : "Ya, Selesaikan Ujian"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
