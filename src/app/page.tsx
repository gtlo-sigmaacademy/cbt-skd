// src/app/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  AlertTriangle,
  KeyRound,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
  ShieldAlert,
  Megaphone,
  ArrowRight,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { useCbt } from "@/context/CbtProvider";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { TiltGlassCard } from "@/components/ui/TiltGlassCard";
import { generateSwotAnalysis } from "@/lib/swot";
import { ExamPackage, Question } from "@/types/cbt";

type TrendFilter = "TOTAL" | "TWK" | "TIU" | "TKP";

export default function ParticipantDashboardPage() {
  const router = useRouter();
  const {
    isHydrated,
    mode,
    currentUser,
    packages,
    questions,
    attempts,
    announcements,
    settings,
  } = useCbt();

  useEffect(() => {
    if (isHydrated && mode === "SUPABASE" && !currentUser) {
      router.replace("/login");
    }
  }, [isHydrated, mode, currentUser, router]);

  const [trendFilter, setTrendFilter] = useState<TrendFilter>("TOTAL");
  const [tokenModalPkg, setTokenModalPkg] = useState<ExamPackage | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const [tokenError, setTokenError] = useState<string | null>(null);

  const packagesById = useMemo(
    () => Object.fromEntries(packages.map((p) => [p.id, p])),
    [packages]
  );

  const questionsByPackageId = useMemo(() => {
    const map: Record<string, Question[]> = {};
    for (const q of questions) {
      if (!map[q.packageId]) map[q.packageId] = [];
      map[q.packageId].push(q);
    }
    return map;
  }, [questions]);

  const userAttempts = useMemo(() => {
    if (!currentUser) return [];
    return attempts
      .filter((a) => a.userId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
      );
  }, [attempts, currentUser]);

  const completedAttempts = useMemo(
    () =>
      userAttempts.filter(
        (a) => a.status === "SUBMITTED" || a.status === "FORCE_SUBMITTED"
      ),
    [userAttempts]
  );

  const stats = useMemo(() => {
    const totalDone = completedAttempts.length;
    if (totalDone === 0) {
      return {
        totalDone: 0,
        avgTotal: 0,
        highestScore: 0,
        passRate: 0,
        rankText: "-",
        percentile: 0,
      };
    }

    const avgTotal = Math.round(
      completedAttempts.reduce((acc, a) => acc + a.scores.TOTAL, 0) / totalDone
    );
    const highestScore = Math.max(
      ...completedAttempts.map((a) => a.scores.TOTAL)
    );
    const passedCount = completedAttempts.filter((a) => a.passed.ALL).length;
    const passRate = Math.round((passedCount / totalDone) * 100);

    const bestByUser = new Map<string, number>();
    for (const a of attempts) {
      if (a.status !== "SUBMITTED" && a.status !== "FORCE_SUBMITTED") continue;
      const prev = bestByUser.get(a.userId) ?? 0;
      if (a.scores.TOTAL > prev) bestByUser.set(a.userId, a.scores.TOTAL);
    }
    const sorted = Array.from(bestByUser.entries()).sort((a, b) => b[1] - a[1]);
    const myIndex = sorted.findIndex(([uid]) => uid === currentUser?.id);
    const rank = myIndex >= 0 ? myIndex + 1 : sorted.length + 1;
    const totalRanked = Math.max(sorted.length, 1);
    const percentile = Math.max(
      1,
      Math.round(((totalRanked - rank + 1) / totalRanked) * 100)
    );

    return {
      totalDone,
      avgTotal,
      highestScore,
      passRate,
      rankText: `#${rank} dari ${totalRanked}`,
      percentile,
    };
  }, [completedAttempts, attempts, currentUser]);

  const trendData = useMemo(() => {
    return [...completedAttempts]
      .reverse()
      .map((a, idx) => ({
        sesi: `TO #${idx + 1}`,
        tanggal: new Date(a.submittedAt ?? a.startedAt).toLocaleDateString(
          "id-ID",
          { day: "2-digit", month: "short" }
        ),
        TOTAL: a.scores.TOTAL,
        TWK: a.scores.TWK,
        TIU: a.scores.TIU,
        TKP: a.scores.TKP,
      }));
  }, [completedAttempts]);

  const swot = useMemo(
    () =>
      generateSwotAnalysis(
        completedAttempts,
        packagesById,
        questionsByPackageId
      ),
    [completedAttempts, packagesById, questionsByPackageId]
  );

  const radarData = useMemo(() => {
    return swot.topicStats.slice(0, 8).map((t) => ({
      topic: t.topic.length > 14 ? `${t.topic.slice(0, 14)}…` : t.topic,
      akurasi: t.accuracyPercent,
    }));
  }, [swot.topicStats]);

  const activeAnnouncements = useMemo(
    () => announcements.filter((a) => a.isActive),
    [announcements]
  );

  const publishedPackages = useMemo(
    () => packages.filter((p) => p.status === "PUBLISHED"),
    [packages]
  );

  const handleStartPackage = (pkg: ExamPackage) => {
    if (pkg.accessToken && pkg.accessToken.trim().length > 0) {
      setTokenModalPkg(pkg);
      setTokenInput("");
      setTokenError(null);
      return;
    }
    router.push(`/exam/${pkg.id}`);
  };

  const handleConfirmToken = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenModalPkg) return;
    if (
      tokenInput.trim().toUpperCase() !==
      (tokenModalPkg.accessToken ?? "").trim().toUpperCase()
    ) {
      setTokenError("Kode token tidak sesuai. Periksa kembali token dari admin.");
      return;
    }
    const targetId = tokenModalPkg.id;
    setTokenModalPkg(null);
    router.push(`/exam/${targetId}`);
  };

  if (!isHydrated || (mode === "SUPABASE" && !currentUser)) {
    return (
      <div className="ambient-mesh-bg min-h-screen p-6">
        <div className="mx-auto max-w-7xl space-y-6 pt-10">
          <div className="h-16 rounded-2xl glass-shimmer" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-32 rounded-2xl glass-shimmer" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80 rounded-2xl glass-shimmer" />
            <div className="h-80 rounded-2xl glass-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  if (settings.maintenanceMode && currentUser?.role !== "ADMIN") {
    return (
      <div className="ambient-mesh-bg min-h-screen flex flex-col">
        <AppNavbar />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="glass-panel-elevated max-w-lg rounded-3xl p-8 text-center">
            <ShieldAlert className="h-12 w-12 text-amber-500 mx-auto mb-3" />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Sistem Sedang Dalam Pemeliharaan
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {settings.platformName} sedang melakukan pembaruan bank soal dan
              server ujian. Silakan kembali beberapa saat lagi.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ambient-mesh-bg min-h-screen pb-16">
      <AppNavbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-7 space-y-8">
        {activeAnnouncements.map((ann) => (
          <motion.div
            key={ann.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-panel rounded-2xl px-4 py-3.5 flex items-start gap-3 border-l-4 ${
              ann.severity === "WARNING"
                ? "border-l-amber-500"
                : ann.severity === "SUCCESS"
                ? "border-l-emerald-500"
                : "border-l-[#0B4FA3]"
            }`}
          >
            <Megaphone className="h-5 w-5 text-[#0B4FA3] dark:text-sky-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold text-slate-900 dark:text-white">
                {ann.title}
              </p>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                {ann.message}
              </p>
            </div>
          </motion.div>
        ))}

        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-[#0B4FA3] dark:text-sky-300 border border-sky-400/30">
              <Sparkles className="h-3.5 w-3.5 text-[#F58220]" />
              Dashboard Analitik Peserta SKD CPNS
            </span>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Selamat Datang, {currentUser?.fullName ?? "Peserta"}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Target Instansi:{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {currentUser?.targetInstansi ?? "Formasi CPNS Nasional"}
              </span>{" "}
              • Pantau progres skor, analisis SWOT, dan mulai simulasi CAT BKN.
            </p>
          </div>
          {publishedPackages[0] && (
            <button
              type="button"
              onClick={() => handleStartPackage(publishedPackages[0])}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0B4FA3] to-sky-600 px-5 py-3 text-sm font-bold text-white shadow-glass-md hover:opacity-95 transition shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              Mulai Simulasi Cepat
            </button>
          )}
        </section>

        {/* 1. Ringkasan Performa */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <TiltGlassCard className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Try Out Selesai
              </span>
              <div className="rounded-xl bg-sky-500/15 p-2 text-[#0B4FA3] dark:text-sky-300">
                <BookOpen className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats.totalDone}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sesi terverifikasi sistem
            </p>
          </TiltGlassCard>

          <TiltGlassCard className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Rata-Rata Skor
              </span>
              <div className="rounded-xl bg-indigo-500/15 p-2 text-indigo-600 dark:text-indigo-300">
                <BarChart3 className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats.avgTotal}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Akumulasi TWK + TIU + TKP
            </p>
          </TiltGlassCard>

          <TiltGlassCard className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Skor Tertinggi
              </span>
              <div className="rounded-xl bg-amber-500/15 p-2 text-[#F58220]">
                <Trophy className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats.highestScore}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Rekor terbaik pribadi
            </p>
          </TiltGlassCard>

          <TiltGlassCard className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Kelulusan PG
              </span>
              <div className="rounded-xl bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {stats.passRate}%
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Lulus seluruh ambang batas
            </p>
          </TiltGlassCard>

          <TiltGlassCard className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Peringkat Platform
              </span>
              <div className="rounded-xl bg-violet-500/15 p-2 text-violet-600 dark:text-violet-300">
                <Award className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.rankText}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Persentil Top {stats.percentile}%
            </p>
          </TiltGlassCard>
        </section>

        {/* 2. Grafik Perkembangan */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-[#0B4FA3] dark:text-sky-400" />
                  Tren Perkembangan Skor
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Evaluasi konsistensi capaian antar sesi Try Out
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-white/60 dark:bg-slate-800/60 p-1 border border-white/50 dark:border-slate-700">
                {(["TOTAL", "TWK", "TIU", "TKP"] as TrendFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTrendFilter(f)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                      trendFilter === f
                        ? "bg-[#0B4FA3] text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {trendData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                Belum ada riwayat Try Out selesai untuk ditampilkan.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                    <XAxis dataKey="tanggal" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "14px",
                        border: "1px solid rgba(255,255,255,0.5)",
                        background: "rgba(255,255,255,0.92)",
                        color: "#0f172a",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey={trendFilter}
                      stroke="#0B4FA3"
                      strokeWidth={3}
                      dot={{ r: 5, fill: "#F58220", strokeWidth: 2, stroke: "#fff" }}
                      activeDot={{ r: 7 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-6 lg:col-span-5">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Compass className="h-5 w-5 text-[#F58220]" />
                Radar Penguasaan Sub-Materi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Persentase akurasi (0–100%) pada setiap tag topik SKD
              </p>
            </div>

            {radarData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                Selesaikan minimal 1 paket untuk melihat peta radar materi.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(148,163,184,0.3)" />
                    <PolarAngleAxis dataKey="topic" tick={{ fontSize: 11 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar
                      name="Akurasi (%)"
                      dataKey="akurasi"
                      stroke="#0B4FA3"
                      fill="#38bdf8"
                      fillOpacity={0.35}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* 3. Analisis SWOT Dinamis */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="h-5 w-5 text-[#0B4FA3] dark:text-sky-400" />
              Analisis SWOT Dinamis (Berbasis Performa)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Dihitung otomatis dari akurasi sub-materi, margin ambang batas, tren skor, dan manajemen waktu Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="glass-panel rounded-3xl p-5 border-t-4 border-t-emerald-500">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Strengths (Kekuatan)
              </h3>
              <div className="space-y-2.5">
                {swot.strengths.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <span className="shrink-0 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[11px] font-bold">
                        {item.metric}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-5 border-t-4 border-t-rose-500">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Weaknesses (Kelemahan)
              </h3>
              <div className="space-y-2.5">
                {swot.weaknesses.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-rose-500/10 border border-rose-500/20 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <span className="shrink-0 rounded-full bg-rose-600 text-white px-2.5 py-0.5 text-[11px] font-bold">
                        {item.metric}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-5 border-t-4 border-t-sky-500">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-400 mb-3 flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Opportunities (Peluang Quick Wins)
              </h3>
              <div className="space-y-2.5">
                {swot.opportunities.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-sky-500/10 border border-sky-500/20 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <span className="shrink-0 rounded-full bg-sky-600 text-white px-2.5 py-0.5 text-[11px] font-bold">
                        {item.metric}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-5 border-t-4 border-t-amber-500">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-3 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4" />
                Threats (Ancaman Sistem Gugur)
              </h3>
              <div className="space-y-2.5">
                {swot.threats.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <span className="shrink-0 rounded-full bg-amber-600 text-white px-2.5 py-0.5 text-[11px] font-bold">
                        {item.metric}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Rekomendasi Belajar Terpersonalisasi */}
        <section className="glass-panel rounded-3xl p-6">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-[#F58220]" />
            Rekomendasi Belajar Terpersonalisasi
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {swot.recommendations.map((rec, idx) => (
              <div
                key={`${rec.topic}-${idx}`}
                className="rounded-2xl bg-white/65 dark:bg-slate-800/60 border border-white/50 dark:border-slate-700 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        rec.priority === "TINGGI"
                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          : rec.priority === "SEDANG"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      }`}
                    >
                      Prioritas {rec.priority}
                    </span>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {rec.targetGain}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {rec.topic}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rec.actionPlan}
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Kategori: {rec.category.replace("_", " ")}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {rec.dailyMinutes} mnt/hari
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Katalog Paket Try Out */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Katalog Paket Try Out CPNS
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {publishedPackages.map((pkg) => {
              const pkgQuestions = questionsByPackageId[pkg.id] ?? [];
              const activeSession = userAttempts.find(
                (a) => a.packageId === pkg.id && a.status === "IN_PROGRESS"
              );
              const lastDone = completedAttempts.find(
                (a) => a.packageId === pkg.id
              );

              return (
                <TiltGlassCard key={pkg.id} className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            pkg.isFree
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          {pkg.isFree ? "Gratis • Aktif" : "Kelas Intensif"}
                        </span>
                        {pkg.accessToken && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            <KeyRound className="h-3 w-3" />
                            Butuh Token
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {pkgQuestions.length} Soal • {pkg.durationMinutes} Menit
                      </span>
                    </div>

                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {pkg.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {pkg.description}
                    </p>

                    <div className="mt-4 grid grid-cols-4 gap-2 rounded-2xl bg-white/55 dark:bg-slate-800/50 p-3 text-center border border-white/50 dark:border-slate-700/60">
                      <div>
                        <p className="text-[10px] font-bold text-slate-500">PG TWK</p>
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {pkg.passingGrades.TWK}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-500">PG TIU</p>
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {pkg.passingGrades.TIU}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-500">PG TKP</p>
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {pkg.passingGrades.TKP}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-500">TOTAL</p>
                        <p className="text-sm font-extrabold text-[#0B4FA3] dark:text-sky-400">
                          {pkg.passingGrades.TOTAL}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    {lastDone ? (
                      <Link
                        href={`/result/${lastDone.id}`}
                        className="text-xs font-bold text-[#0B4FA3] dark:text-sky-300 hover:underline inline-flex items-center gap-1"
                      >
                        Hasil Terakhir: {lastDone.scores.TOTAL} (
                        {lastDone.passed.ALL ? "Lulus PG" : "Belum Lulus"})
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Belum pernah dikerjakan
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleStartPackage(pkg)}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition ${
                        activeSession
                          ? "bg-amber-600 hover:bg-amber-700"
                          : "bg-gradient-to-r from-[#0B4FA3] to-sky-600 hover:opacity-95"
                      }`}
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {activeSession ? "Lanjutkan Sesi" : "Mulai Try Out"}
                    </button>
                  </div>
                </TiltGlassCard>
              );
            })}
          </div>
        </section>

        {/* Riwayat Hasil Try Out */}
        <section className="glass-panel rounded-3xl p-6">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mb-4">
            Riwayat Hasil Try Out Anda
          </h2>
          {completedAttempts.length === 0 ? (
            <p className="text-sm text-slate-500">
              Belum ada riwayat ujian selesai.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/70 dark:border-slate-700/70 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Paket Try Out</th>
                    <th className="py-3 px-3">Tanggal</th>
                    <th className="py-3 px-3 text-center">TWK</th>
                    <th className="py-3 px-3 text-center">TIU</th>
                    <th className="py-3 px-3 text-center">TKP</th>
                    <th className="py-3 px-3 text-center">Total</th>
                    <th className="py-3 px-3">Status PG</th>
                    <th className="py-3 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/50 dark:divide-slate-700/50">
                  {completedAttempts.map((a) => (
                    <tr
                      key={a.id}
                      className="hover:bg-white/40 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                        {a.packageTitle}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(a.submittedAt ?? a.startedAt).toLocaleDateString(
                          "id-ID",
                          { day: "2-digit", month: "short", year: "numeric" }
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-bold">{a.scores.TWK}</td>
                      <td className="py-3 px-3 text-center font-bold">{a.scores.TIU}</td>
                      <td className="py-3 px-3 text-center font-bold">{a.scores.TKP}</td>
                      <td className="py-3 px-3 text-center font-extrabold text-[#0B4FA3] dark:text-sky-400">
                        {a.scores.TOTAL}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            a.passed.ALL
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          }`}
                        >
                          {a.passed.ALL ? "LULUS PG" : "BELUM LULUS"}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          href={`/result/${a.id}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#0B4FA3]/10 px-3 py-1.5 text-xs font-bold text-[#0B4FA3] dark:text-sky-300 hover:bg-[#0B4FA3]/20 transition"
                        >
                          Pembahasan
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <AnimatePresence>
        {tokenModalPkg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="glass-panel-elevated w-full max-w-md rounded-3xl p-6"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-[#F58220]" />
                  Masukkan Token Akses
                </h3>
                <button
                  type="button"
                  onClick={() => setTokenModalPkg(null)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/60"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
                Paket <strong>{tokenModalPkg.title}</strong> memerlukan token
                akses. (Petunjuk demo: <code>SIGMA2026</code>)
              </p>
              <form onSubmit={handleConfirmToken} className="space-y-4">
                <input
                  type="text"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Contoh: SIGMA2026"
                  autoFocus
                  className="w-full rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-bold uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0B4FA3]"
                />
                {tokenError && (
                  <p className="text-xs font-semibold text-rose-600">
                    {tokenError}
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setTokenModalPkg(null)}
                    className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/60"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0B4FA3] px-5 py-2 text-xs font-bold text-white hover:opacity-95"
                  >
                    Verifikasi & Mulai
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
