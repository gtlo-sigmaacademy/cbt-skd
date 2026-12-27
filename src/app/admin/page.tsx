// src/app/admin/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  BookCopy,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileJson,
  Megaphone,
  Plus,
  Radio,
  RotateCcw,
  Save,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useCbt } from "@/context/CbtProvider";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { TiltGlassCard } from "@/components/ui/TiltGlassCard";
import { JsonQuestionImporter } from "@/components/admin/JsonQuestionImporter";
import { computeItemAnalysis, evaluateExamAttempt } from "@/lib/scoring";
import { generateSwotAnalysis } from "@/lib/swot";
import {
  Announcement,
  ExamAttempt,
  ExamPackage,
  PackageStatus,
  Question,
  SystemSettings,
  UserProfile,
} from "@/types/cbt";

type AdminTab =
  | "OVERVIEW"
  | "PACKAGES"
  | "QUESTIONS"
  | "MONITORING"
  | "USERS"
  | "LIVE"
  | "ITEM_ANALYSIS"
  | "SETTINGS";

export default function AdminDashboardPage() {
  const router = useRouter();
  const {
    isHydrated,
    mode,
    currentUser,
    users,
    packages,
    questions,
    attempts,
    announcements,
    settings,
    logs,
    savePackage,
    removePackage,
    resetAttemptSession,
    forceSubmitAttempt,
    saveUser,
    saveAnnouncement,
    removeAnnouncement,
    updateSettings,
  } = useCbt();

  useEffect(() => {
    if (!isHydrated || mode !== "SUPABASE") return;
    if (!currentUser) {
      router.replace("/login");
    } else if (currentUser.role !== "ADMIN") {
      router.replace("/");
    }
  }, [isHydrated, mode, currentUser, router]);

  const [activeTab, setActiveTab] = useState<AdminTab>("OVERVIEW");

  // Package CRUD Modal
  const [editingPkg, setEditingPkg] = useState<ExamPackage | null>(null);

  // Monitoring Filters & Detail Peserta Modal
  const [filterPkgId, setFilterPkgId] = useState<string>("ALL");
  const [filterPassed, setFilterPassed] = useState<"ALL" | "PASSED" | "FAILED">(
    "ALL"
  );
  const [inspectUserId, setInspectUserId] = useState<string | null>(null);

  // User CRUD Modal
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [userFormSaving, setUserFormSaving] = useState(false);

  // Item Analysis Package Selector
  const [analysisPkgId, setAnalysisPkgId] = useState<string>(
    packages[0]?.id ?? ""
  );

  // Announcement & System Settings Form
  const [annTitle, setAnnTitle] = useState("");
  const [annMsg, setAnnMsg] = useState("");
  const [annSeverity, setAnnSeverity] = useState<Announcement["severity"]>("INFO");
  const [settingsDraft, setSettingsDraft] = useState<SystemSettings | null>(null);

  const effectiveSettings = settingsDraft ?? settings;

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

  const completedAttempts = useMemo(
    () =>
      attempts.filter(
        (a) => a.status === "SUBMITTED" || a.status === "FORCE_SUBMITTED"
      ),
    [attempts]
  );

  const liveSessions = useMemo(
    () => attempts.filter((a) => a.status === "IN_PROGRESS"),
    [attempts]
  );

  // KPI Admin
  const kpi = useMemo(() => {
    const activePeserta = users.filter(
      (u) => u.role === "PESERTA" && u.status === "ACTIVE"
    ).length;
    const activePackages = packages.filter((p) => p.status === "PUBLISHED").length;
    const passRate =
      completedAttempts.length > 0
        ? Math.round(
            (completedAttempts.filter((a) => a.passed.ALL).length /
              completedAttempts.length) *
              100
          )
        : 0;
    return {
      activePeserta,
      activePackages,
      liveCount: liveSessions.length,
      passRate,
    };
  }, [users, packages, completedAttempts, liveSessions]);

  // Grafik Partisipasi Harian
  const participationData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of attempts) {
      const day = new Date(a.startedAt).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      });
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([tanggal, sesi]) => ({
      tanggal,
      sesi,
    }));
  }, [attempts]);

  // Filtered Performance Table
  const filteredAttempts = useMemo(() => {
    return completedAttempts.filter((a) => {
      if (filterPkgId !== "ALL" && a.packageId !== filterPkgId) return false;
      if (filterPassed === "PASSED" && !a.passed.ALL) return false;
      if (filterPassed === "FAILED" && a.passed.ALL) return false;
      return true;
    });
  }, [completedAttempts, filterPkgId, filterPassed]);

  // Export CSV Performa Peserta
  const handleExportCsv = () => {
    const headers = [
      "Nama Peserta",
      "Paket Try Out",
      "Tanggal Selesai",
      "TWK",
      "TIU",
      "TKP",
      "Total",
      "Status Passing Grade",
    ];
    const rows = filteredAttempts.map((a) => [
      `"${a.userName}"`,
      `"${a.packageTitle}"`,
      `"${new Date(a.submittedAt ?? a.startedAt).toLocaleString("id-ID")}"`,
      a.scores.TWK,
      a.scores.TIU,
      a.scores.TKP,
      a.scores.TOTAL,
      a.passed.ALL ? "LULUS" : "BELUM LULUS",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-performa-cpns-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Force Submit Live Session
  const handleForceSubmit = async (att: ExamAttempt) => {
    const pkg = packagesById[att.packageId];
    const qs = questionsByPackageId[att.packageId] ?? [];
    if (!pkg) return;
    const evalRes = evaluateExamAttempt(pkg, qs, att.answers);
    const updated: ExamAttempt = {
      ...att,
      status: "FORCE_SUBMITTED",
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
    await forceSubmitAttempt(updated);
  };

  // Item Analysis Computation
  const selectedAnalysisPkgId = analysisPkgId || packages[0]?.id || "";
  const itemStats = useMemo(() => {
    const qs = questionsByPackageId[selectedAnalysisPkgId] ?? [];
    const atts = completedAttempts.filter(
      (a) => a.packageId === selectedAnalysisPkgId
    );
    return computeItemAnalysis(qs, atts);
  }, [questionsByPackageId, selectedAnalysisPkgId, completedAttempts]);

  // Inspected Participant SWOT
  const inspectedUser = users.find((u) => u.id === inspectUserId) ?? null;
  const inspectedSwot = useMemo(() => {
    if (!inspectUserId) return null;
    const uAtts = completedAttempts.filter((a) => a.userId === inspectUserId);
    return generateSwotAnalysis(uAtts, packagesById, questionsByPackageId);
  }, [inspectUserId, completedAttempts, packagesById, questionsByPackageId]);

  if (!isHydrated || (mode === "SUPABASE" && (!currentUser || currentUser.role !== "ADMIN"))) {
    return (
      <div className="ambient-mesh-bg min-h-screen p-6">
        <div className="mx-auto max-w-7xl space-y-4 pt-12">
          <div className="h-16 rounded-2xl glass-shimmer" />
          <div className="h-64 rounded-3xl glass-shimmer" />
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: "OVERVIEW", label: "Ringkasan", icon: <BarChart3 className="h-4 w-4" /> },
    { id: "PACKAGES", label: "Paket Try Out", icon: <BookCopy className="h-4 w-4" /> },
    { id: "QUESTIONS", label: "Bank Soal & JSON", icon: <FileJson className="h-4 w-4" /> },
    { id: "MONITORING", label: "Performa Peserta", icon: <Activity className="h-4 w-4" /> },
    { id: "USERS", label: "Manajemen Akun", icon: <Users className="h-4 w-4" /> },
    {
      id: "LIVE",
      label: `Live Monitor (${liveSessions.length})`,
      icon: <Radio className="h-4 w-4" />,
    },
    {
      id: "ITEM_ANALYSIS",
      label: "Analisis Butir",
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
    { id: "SETTINGS", label: "Pengaturan & Log", icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="ambient-mesh-bg min-h-screen pb-16">
      <AppNavbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-[#F58220] border border-amber-400/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              Panel Administrasi CBT — {settings.platformName}
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Dashboard Admin CBT CPNS
            </h1>
          </div>
        </div>

        {/* Navigasi Tab Admin */}
        <div className="glass-panel rounded-2xl p-1.5 flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === t.id
                  ? "bg-[#0B4FA3] text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: RINGKASAN SISTEM (KPI ADMIN) */}
        {activeTab === "OVERVIEW" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <TiltGlassCard className="p-5">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Peserta Aktif
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {kpi.activePeserta}
                </p>
                <p className="text-xs text-slate-500 mt-1">Akun terverifikasi</p>
              </TiltGlassCard>
              <TiltGlassCard className="p-5">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Paket Aktif (Published)
                </p>
                <p className="mt-2 text-3xl font-extrabold text-[#0B4FA3] dark:text-sky-400">
                  {kpi.activePackages}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Total {questions.length} butir soal
                </p>
              </TiltGlassCard>
              <TiltGlassCard className="p-5">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Sesi Ujian Berlangsung
                </p>
                <p className="mt-2 text-3xl font-extrabold text-[#F58220]">
                  {kpi.liveCount}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Dipantau di Live Monitor
                </p>
              </TiltGlassCard>
              <TiltGlassCard className="p-5">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Kelulusan PG Platform
                </p>
                <p className="mt-2 text-3xl font-extrabold text-emerald-600">
                  {kpi.passRate}%
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Dari {completedAttempts.length} sesi selesai
                </p>
              </TiltGlassCard>
            </div>

            <div className="glass-panel rounded-3xl p-6">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mb-4">
                Grafik Partisipasi Harian Try Out
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={participationData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                    <XAxis dataKey="tanggal" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar
                      dataKey="sesi"
                      name="Jumlah Sesi"
                      fill="#0B4FA3"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: MANAJEMEN PAKET TRY OUT (CRUD) */}
        {activeTab === "PACKAGES" && (
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Manajemen Paket Try Out ({packages.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingPkg({
                    id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `pkg-${Date.now()}`,
                    title: "",
                    description: "",
                    durationMinutes: 100,
                    passingGrades: { ...settings.defaultPassingGrades },
                    shuffleQuestions: false,
                    shuffleOptions: false,
                    status: "DRAFT",
                    accessToken: "",
                    isFree: true,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B4FA3] px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                Buat Paket Baru
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {packages.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white/70 dark:bg-slate-900/60 border border-white/50 dark:border-slate-700 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        p.status === "PUBLISHED"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : p.status === "DRAFT"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-slate-500/15 text-slate-600"
                      }`}
                    >
                      {p.status}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {(questionsByPackageId[p.id] ?? []).length} Soal •{" "}
                      {p.durationMinutes} mnt
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    PG: TWK {p.passingGrades.TWK} | TIU {p.passingGrades.TIU} | TKP{" "}
                    {p.passingGrades.TKP} | Total {p.passingGrades.TOTAL}
                    {p.accessToken ? ` • Token: ${p.accessToken}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingPkg(structuredClone(p))}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-[#0B4FA3] dark:text-sky-300"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const copy: ExamPackage = {
                          ...structuredClone(p),
                          id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `pkg-${Date.now()}`,
                          title: `${p.title} (Salinan)`,
                          status: "DRAFT",
                          createdAt: new Date().toISOString(),
                          updatedAt: new Date().toISOString(),
                        };
                        void savePackage(copy, "Paket diduplikasi.");
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-500/15 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplikat
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Hapus paket "${p.title}"?`)) {
                          void removePackage(p.id);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: BANK SOAL & IMPORT JSON */}
        {activeTab === "QUESTIONS" && <JsonQuestionImporter />}

        {/* TAB 4: MONITORING PERFORMA PESERTA + EXPORT CSV */}
        {activeTab === "MONITORING" && (
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Monitoring Performa Peserta
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterPkgId}
                  onChange={(e) => setFilterPkgId(e.target.value)}
                  className="rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold"
                >
                  <option value="ALL">Semua Paket</option>
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <select
                  value={filterPassed}
                  onChange={(e) =>
                    setFilterPassed(e.target.value as "ALL" | "PASSED" | "FAILED")
                  }
                  className="rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold"
                >
                  <option value="ALL">Semua Status PG</option>
                  <option value="PASSED">Lulus PG</option>
                  <option value="FAILED">Belum Lulus PG</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-3">Peserta</th>
                    <th className="py-3 px-3">Paket</th>
                    <th className="py-3 px-2 text-center">TWK</th>
                    <th className="py-3 px-2 text-center">TIU</th>
                    <th className="py-3 px-2 text-center">TKP</th>
                    <th className="py-3 px-2 text-center">Total</th>
                    <th className="py-3 px-2">Status</th>
                    <th className="py-3 pl-2 text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700/60">
                  {filteredAttempts.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 pr-3 font-bold text-slate-900 dark:text-white">
                        {a.userName}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                        {a.packageTitle}
                      </td>
                      <td className="py-3 px-2 text-center font-bold">{a.scores.TWK}</td>
                      <td className="py-3 px-2 text-center font-bold">{a.scores.TIU}</td>
                      <td className="py-3 px-2 text-center font-bold">{a.scores.TKP}</td>
                      <td className="py-3 px-2 text-center font-extrabold text-[#0B4FA3] dark:text-sky-400">
                        {a.scores.TOTAL}
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            a.passed.ALL
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          }`}
                        >
                          {a.passed.ALL ? "LULUS" : "BELUM"}
                        </span>
                      </td>
                      <td className="py-3 pl-2 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInspectUserId(a.userId)}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-[#0B4FA3] dark:text-sky-300"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          SWOT
                        </button>
                        <Link
                          href={`/result/${a.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-500/15 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200"
                        >
                          Hasil
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: MANAJEMEN AKUN USER / PESERTA */}
        {activeTab === "USERS" && (
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Manajemen Akun Pengguna ({users.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setUserFormError(null);
                  setEditingUser({
                    id: `usr-${Date.now()}`,
                    email: "",
                    password: "peserta123",
                    fullName: "",
                    role: "PESERTA",
                    status: "ACTIVE",
                    targetInstansi: "",
                    phone: "",
                    createdAt: new Date().toISOString(),
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B4FA3] px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                Tambah Akun
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-3">Nama Lengkap</th>
                    <th className="py-3 px-3">Email</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700/60">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-3 font-bold text-slate-900 dark:text-white">
                        {u.fullName}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500">{u.email}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            u.role === "ADMIN"
                              ? "bg-amber-500/15 text-[#F58220]"
                              : "bg-sky-500/15 text-[#0B4FA3] dark:text-sky-300"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            u.status === "ACTIVE"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingUser(structuredClone(u))}
                          className="rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-[#0B4FA3] dark:text-sky-300"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void saveUser(
                              {
                                ...u,
                                status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                              },
                              `Status akun diubah menjadi ${
                                u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"
                              }`
                            )
                          }
                          className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300"
                        >
                          {u.status === "ACTIVE" ? "Suspend" : "Aktifkan"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: LIVE SESSION MONITOR */}
        {activeTab === "LIVE" && (
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Radio className="h-5 w-5 text-emerald-500 animate-pulse" />
                Live Session Monitor ({liveSessions.length} Peserta Aktif)
              </h2>
              <p className="text-xs text-slate-500">
                Pantau progres pengerjaan, sisa waktu, pelanggaran pindah tab, serta tindakan Reset Sesi atau Force Submit.
              </p>
            </div>

            {liveSessions.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Tidak ada peserta yang sedang mengerjakan ujian saat ini.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {liveSessions.map((sess) => {
                  const totalQ = (questionsByPackageId[sess.packageId] ?? []).length;
                  const answeredQ = Object.values(sess.answers).filter(
                    (a) => a.selectedKey
                  ).length;
                  const remMin = Math.floor(sess.remainingSeconds / 60);
                  const remSec = sess.remainingSeconds % 60;

                  return (
                    <div
                      key={sess.id}
                      className="rounded-2xl bg-white/75 dark:bg-slate-900/60 border border-white/60 dark:border-slate-700 p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {sess.userName}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {sess.packageTitle}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            sess.tabSwitchCount >= settings.maxTabSwitches
                              ? "bg-rose-500/15 text-rose-700"
                              : "bg-amber-500/15 text-amber-800"
                          }`}
                        >
                          Pindah Tab: {sess.tabSwitchCount}x
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl bg-slate-500/10 p-2.5">
                          <p className="text-[10px] text-slate-500 font-bold">
                            PROGRES SOAL
                          </p>
                          <p className="font-extrabold text-slate-900 dark:text-white">
                            {answeredQ} / {totalQ} Terjawab
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-500/10 p-2.5">
                          <p className="text-[10px] text-slate-500 font-bold">
                            SISA WAKTU
                          </p>
                          <p className="font-mono font-extrabold text-[#0B4FA3] dark:text-sky-400">
                            {remMin}m {remSec}d
                          </p>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Reset sesi ujian ${sess.userName}? Seluruh jawaban sesi ini akan dihapus.`
                              )
                            ) {
                              void resetAttemptSession(sess.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset Sesi
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Paksa selesaikan (Force Submit) sesi ujian ${sess.userName}?`
                              )
                            ) {
                              void handleForceSubmit(sess);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Force Submit
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 7: ANALISIS BUTIR SOAL (ITEM ANALYSIS) */}
        {activeTab === "ITEM_ANALYSIS" && (
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Analisis Butir Soal (Item Analysis)
                </h2>
                <p className="text-xs text-slate-500">
                  Mendeteksi tingkat kesukaran soal dan potensi kekeliruan kunci jawaban berdasarkan persentase skor penuh peserta.
                </p>
              </div>
              <select
                value={selectedAnalysisPkgId}
                onChange={(e) => setAnalysisPkgId(e.target.value)}
                className="rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold"
              >
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 uppercase text-slate-500">
                    <th className="py-2.5 pr-2">No</th>
                    <th className="py-2.5 px-2">Kategori & Topik</th>
                    <th className="py-2.5 px-2">Cuplikan Soal</th>
                    <th className="py-2.5 px-2 text-center">Skor Penuh (%)</th>
                    <th className="py-2.5 px-2 text-center">Rata Skor</th>
                    <th className="py-2.5 pl-2">Status Kalibrasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700/60">
                  {itemStats.map((it) => (
                    <tr key={it.questionId}>
                      <td className="py-2.5 pr-2 font-extrabold">#{it.number}</td>
                      <td className="py-2.5 px-2 whitespace-nowrap font-bold">
                        {it.category} • {it.topic}
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">
                        {it.questionPreview}
                      </td>
                      <td className="py-2.5 px-2 text-center font-extrabold">
                        {it.correctOrMaxRate}%
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold">
                        {it.avgScore} / 5
                      </td>
                      <td className="py-2.5 pl-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            it.difficultyLabel === "Ideal"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : it.difficultyLabel === "Terlalu Mudah"
                              ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          }`}
                        >
                          {it.difficultyLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 8: PENGUMUMAN, PENGATURAN SISTEM & LOG AKTIVITAS */}
        {activeTab === "SETTINGS" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Pengaturan Sistem */}
            <div className="glass-panel rounded-3xl p-6 lg:col-span-6 space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="h-5 w-5 text-[#0B4FA3]" />
                Pengaturan Sistem CBT
              </h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold block mb-1">
                    Nama Platform / Lembaga
                  </label>
                  <input
                    type="text"
                    value={effectiveSettings.platformName}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...effectiveSettings,
                        platformName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(["TWK", "TIU", "TKP", "TOTAL"] as const).map((k) => (
                    <div key={k}>
                      <label className="font-bold block mb-1">PG {k}</label>
                      <input
                        type="number"
                        value={effectiveSettings.defaultPassingGrades[k]}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...effectiveSettings,
                            defaultPassingGrades: {
                              ...effectiveSettings.defaultPassingGrades,
                              [k]: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-2.5 py-2 font-bold"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold block mb-1">
                      Toleransi Pindah Tab
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={effectiveSettings.maxTabSwitches}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...effectiveSettings,
                          maxTabSwitches: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={effectiveSettings.maintenanceMode}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...effectiveSettings,
                            maintenanceMode: e.target.checked,
                          })
                        }
                      />
                      Aktifkan Mode Maintenance
                    </label>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void updateSettings(effectiveSettings)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B4FA3] px-4 py-2.5 font-bold text-white"
                >
                  <Save className="h-4 w-4" />
                  Simpan Pengaturan Sistem
                </button>
              </div>
            </div>

            {/* Pengumuman Dashboard */}
            <div className="glass-panel rounded-3xl p-6 lg:col-span-6 space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-[#F58220]" />
                Pengumuman & Banner Dashboard
              </h2>
              <div className="space-y-2.5 text-xs">
                <input
                  type="text"
                  placeholder="Judul pengumuman..."
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                />
                <textarea
                  rows={2}
                  placeholder="Isi pesan pengumuman untuk peserta..."
                  value={annMsg}
                  onChange={(e) => setAnnMsg(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={annSeverity}
                    onChange={(e) =>
                      setAnnSeverity(e.target.value as Announcement["severity"])
                    }
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2 font-bold"
                  >
                    <option value="INFO">Info (Biru)</option>
                    <option value="WARNING">Peringatan (Oranye)</option>
                    <option value="SUCCESS">Sukses (Hijau)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!annTitle.trim() || !annMsg.trim()) return;
                      void saveAnnouncement({
                        id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `ann-${Date.now()}`,
                        title: annTitle.trim(),
                        message: annMsg.trim(),
                        severity: annSeverity,
                        isActive: true,
                        createdAt: new Date().toISOString(),
                      });
                      setAnnTitle("");
                      setAnnMsg("");
                    }}
                    className="rounded-xl bg-[#0B4FA3] px-4 py-2 font-bold text-white"
                  >
                    Terbitkan Pengumuman
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                {announcements.map((an) => (
                  <div
                    key={an.id}
                    className="rounded-xl bg-white/65 dark:bg-slate-900/60 p-3 flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold">{an.title}</p>
                      <p className="text-slate-500">{an.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeAnnouncement(an.id)}
                      className="text-rose-600 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Log Aktivitas Dasar */}
            <div className="glass-panel rounded-3xl p-6 lg:col-span-12 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Log Aktivitas Admin
              </h2>
              <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                {logs.map((l) => (
                  <div
                    key={l.id}
                    className="rounded-xl bg-white/60 dark:bg-slate-900/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#0B4FA3] dark:text-sky-300">
                        [{l.action}]
                      </span>{" "}
                      <strong>{l.actorName}</strong> — {l.target} ({l.details})
                    </div>
                    <span className="text-slate-500">
                      {new Date(l.createdAt).toLocaleString("id-ID")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal Edit / Buat Paket Try Out */}
      {editingPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4">
          <div className="glass-panel-elevated w-full max-w-lg rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Konfigurasi Paket Try Out</h3>
              <button type="button" onClick={() => setEditingPkg(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void savePackage({
                  ...editingPkg,
                  accessToken: editingPkg.accessToken?.trim() || null,
                  updatedAt: new Date().toISOString(),
                });
                setEditingPkg(null);
              }}
              className="space-y-3 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Judul Paket Try Out"
                value={editingPkg.title}
                onChange={(e) =>
                  setEditingPkg({ ...editingPkg, title: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2 font-semibold"
              />
              <textarea
                rows={2}
                placeholder="Deskripsi singkat paket..."
                value={editingPkg.description}
                onChange={(e) =>
                  setEditingPkg({ ...editingPkg, description: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
              />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold block mb-1">Durasi (Menit)</label>
                  <input
                    type="number"
                    min={5}
                    value={editingPkg.durationMinutes}
                    onChange={(e) =>
                      setEditingPkg({
                        ...editingPkg,
                        durationMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Status</label>
                  <select
                    value={editingPkg.status}
                    onChange={(e) =>
                      setEditingPkg({
                        ...editingPkg,
                        status: e.target.value as PackageStatus,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Token (Opsional)</label>
                  <input
                    type="text"
                    placeholder="Kosong = bebas"
                    value={editingPkg.accessToken ?? ""}
                    onChange={(e) =>
                      setEditingPkg({
                        ...editingPkg,
                        accessToken: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2 uppercase"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(["TWK", "TIU", "TKP", "TOTAL"] as const).map((k) => (
                  <div key={k}>
                    <label className="font-bold block mb-1">PG {k}</label>
                    <input
                      type="number"
                      value={editingPkg.passingGrades[k]}
                      onChange={(e) =>
                        setEditingPkg({
                          ...editingPkg,
                          passingGrades: {
                            ...editingPkg.passingGrades,
                            [k]: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-2.5 py-2 font-bold"
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingPkg.shuffleQuestions}
                    onChange={(e) =>
                      setEditingPkg({
                        ...editingPkg,
                        shuffleQuestions: e.target.checked,
                      })
                    }
                  />
                  Acak Urutan Soal
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingPkg.shuffleOptions}
                    onChange={(e) =>
                      setEditingPkg({
                        ...editingPkg,
                        shuffleOptions: e.target.checked,
                      })
                    }
                  />
                  Acak Opsi Jawaban
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPkg(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0B4FA3] px-5 py-2 font-bold text-white"
                >
                  Simpan Paket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit / Tambah Akun User */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4">
          <div className="glass-panel-elevated w-full max-w-md rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Profil Akun Pengguna</h3>
              <button type="button" onClick={() => setEditingUser(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setUserFormError(null);
                setUserFormSaving(true);
                try {
                  await saveUser(editingUser);
                  setEditingUser(null);
                } catch (err) {
                  setUserFormError(
                    err instanceof Error
                      ? err.message
                      : "Gagal menyimpan akun pengguna ke database."
                  );
                } finally {
                  setUserFormSaving(false);
                }
              }}
              className="space-y-3 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Nama Lengkap"
                value={editingUser.fullName}
                onChange={(e) =>
                  setEditingUser({ ...editingUser, fullName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={editingUser.email}
                onChange={(e) =>
                  setEditingUser({ ...editingUser, email: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
              />
              <input
                type="text"
                placeholder="Target Instansi"
                value={editingUser.targetInstansi ?? ""}
                onChange={(e) =>
                  setEditingUser({
                    ...editingUser,
                    targetInstansi: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editingUser.role}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      role: e.target.value as "ADMIN" | "PESERTA",
                    })
                  }
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2 font-bold"
                >
                  <option value="PESERTA">PESERTA</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
                <input
                  type="text"
                  placeholder="Reset Password"
                  value={editingUser.password ?? ""}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, password: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                />
              </div>
              {userFormError && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-400/40 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {userFormError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={userFormSaving}
                  onClick={() => {
                    setUserFormError(null);
                    setEditingUser(null);
                  }}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={userFormSaving}
                  className="rounded-xl bg-[#0B4FA3] px-5 py-2 font-bold text-white disabled:opacity-60"
                >
                  {userFormSaving ? "Menyimpan..." : "Simpan Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail SWOT Peserta (untuk Admin) */}
      {inspectedUser && inspectedSwot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4">
          <div className="glass-panel-elevated w-full max-w-2xl rounded-3xl p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Profil SWOT: {inspectedUser.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  {inspectedUser.email} • {inspectedUser.targetInstansi ?? "-"}
                </p>
              </div>
              <button type="button" onClick={() => setInspectUserId(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-emerald-500/10 p-3.5 space-y-1.5">
                <p className="font-extrabold text-emerald-700">Strengths</p>
                {inspectedSwot.strengths.map((s) => (
                  <p key={s.id}>• {s.title} ({s.metric})</p>
                ))}
              </div>
              <div className="rounded-2xl bg-rose-500/10 p-3.5 space-y-1.5">
                <p className="font-extrabold text-rose-700">Weaknesses</p>
                {inspectedSwot.weaknesses.map((w) => (
                  <p key={w.id}>• {w.title} ({w.metric})</p>
                ))}
              </div>
              <div className="rounded-2xl bg-sky-500/10 p-3.5 space-y-1.5">
                <p className="font-extrabold text-sky-700">Opportunities</p>
                {inspectedSwot.opportunities.map((o) => (
                  <p key={o.id}>• {o.title} ({o.metric})</p>
                ))}
              </div>
              <div className="rounded-2xl bg-amber-500/10 p-3.5 space-y-1.5">
                <p className="font-extrabold text-amber-700">Threats</p>
                {inspectedSwot.threats.map((t) => (
                  <p key={t.id}>• {t.title} ({t.metric})</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
