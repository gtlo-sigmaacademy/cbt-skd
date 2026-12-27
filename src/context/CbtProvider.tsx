// src/context/CbtProvider.tsx
"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActivityLog,
  Announcement,
  ExamAttempt,
  ExamPackage,
  Question,
  SystemSettings,
  UserProfile,
} from "@/types/cbt";
import { getCbtRepository } from "@/lib/db";
import { RegisterResult } from "@/lib/db/repository";
import { resetDemoStorage } from "@/lib/db/demo-adapter";
import { SEED_SETTINGS } from "@/lib/seed-data";

const SESSION_USER_KEY = "sigma_cbt_current_user_id_v1";
const THEME_KEY = "sigma_cbt_theme_v1";

interface CbtContextValue {
  isHydrated: boolean;
  mode: "SUPABASE" | "DEMO";
  darkMode: boolean;
  toggleDarkMode: () => void;

  currentUser: UserProfile | null;
  loginWithCredentials: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; user: UserProfile | null; error?: string }>;
  registerParticipant: (
    email: string,
    password: string,
    fullName: string,
    targetInstansi?: string
  ) => Promise<RegisterResult>;
  switchDemoUser: (userId: string) => void;
  logout: () => Promise<void>;

  users: UserProfile[];
  packages: ExamPackage[];
  questions: Question[];
  attempts: ExamAttempt[];
  announcements: Announcement[];
  settings: SystemSettings;
  logs: ActivityLog[];

  // Actions
  refreshAll: () => Promise<void>;
  resetDemo: () => Promise<void>;
  savePackage: (pkg: ExamPackage, logNote?: string) => Promise<void>;
  removePackage: (packageId: string) => Promise<void>;
  saveQuestion: (q: Question) => Promise<void>;
  importPackageQuestions: (
    pkg: ExamPackage,
    questions: Question[]
  ) => Promise<void>;
  removeQuestion: (questionId: string) => Promise<void>;
  saveAttempt: (attempt: ExamAttempt) => Promise<void>;
  resetAttemptSession: (attemptId: string) => Promise<void>;
  forceSubmitAttempt: (attempt: ExamAttempt) => Promise<void>;
  saveUser: (user: UserProfile, logNote?: string) => Promise<void>;
  saveAnnouncement: (ann: Announcement) => Promise<void>;
  removeAnnouncement: (id: string) => Promise<void>;
  updateSettings: (settings: SystemSettings) => Promise<void>;
}

const CbtContext = createContext<CbtContextValue | null>(null);

export function CbtProvider({ children }: { children: React.ReactNode }) {
  const repo = useMemo(() => getCbtRepository(), []);

  const [isHydrated, setIsHydrated] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [packages, setPackages] = useState<ExamPackage[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(SEED_SETTINGS);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<UserProfile | null>(null);

  const loadSnapshot = useCallback(async () => {
    let sessionUser: UserProfile | null = null;
    if (repo.mode === "SUPABASE" && repo.getSessionUser) {
      sessionUser = await repo.getSessionUser();
      setAuthUser(sessionUser);
      setCurrentUserId(sessionUser?.id ?? null);
    }

    const snap = await repo.loadAll();
    setUsers(snap.users);
    setPackages(snap.packages);
    setQuestions(snap.questions);
    setAttempts(snap.attempts);
    setAnnouncements(snap.announcements);
    setSettings(snap.settings);
    setLogs(snap.logs);

    if (repo.mode === "DEMO" && typeof window !== "undefined") {
      const savedUid = window.localStorage.getItem(SESSION_USER_KEY);
      if (savedUid && snap.users.some((u) => u.id === savedUid)) {
        setCurrentUserId(savedUid);
      } else {
        // Default Demo Mode masuk langsung sebagai Peserta Putri Rahmawati agar siap uji tanpa hambatan
        const defaultPeserta =
          snap.users.find((u) => u.role === "PESERTA") ?? snap.users[0] ?? null;
        if (defaultPeserta) {
          setCurrentUserId(defaultPeserta.id);
          window.localStorage.setItem(SESSION_USER_KEY, defaultPeserta.id);
        }
      }
    }
    setIsHydrated(true);
  }, [repo]);

  useEffect(() => {
    loadSnapshot();
    if (typeof window !== "undefined") {
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      const isDark = savedTheme === "dark";
      setDarkMode(isDark);
      document.documentElement.classList.toggle("dark", isDark);
    }
  }, [loadSnapshot]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
        document.documentElement.classList.toggle("dark", next);
      }
      return next;
    });
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? authUser ?? null,
    [users, currentUserId, authUser]
  );

  const appendLogInternal = useCallback(
    async (action: string, target: string, details: string) => {
      const entry: ActivityLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorName: currentUser?.fullName ?? "Sistem",
        action,
        target,
        details,
        createdAt: new Date().toISOString(),
      };
      await repo.appendLog(entry);
      setLogs((prev) => [entry, ...prev].slice(0, 100));
    },
    [currentUser, repo]
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      const user = await repo.authenticate(email, password);
      if (!user) {
        const err = repo.getLastAuthError?.() ?? undefined;
        return { ok: false, user: null, error: err };
      }
      setAuthUser(user);
      setCurrentUserId(user.id);
      if (repo.mode === "DEMO" && typeof window !== "undefined") {
        window.localStorage.setItem(SESSION_USER_KEY, user.id);
      }
      // Muat ulang seluruh data dengan sesi autentikasi terbaru
      await loadSnapshot();
      return { ok: true, user };
    },
    [repo, loadSnapshot]
  );

  const registerParticipant = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
      targetInstansi?: string
    ): Promise<RegisterResult> => {
      if (!repo.registerParticipant) {
        return {
          user: null,
          error: "Pendaftaran mandiri hanya tersedia pada mode Supabase.",
        };
      }
      const res = await repo.registerParticipant(
        email,
        password,
        fullName,
        targetInstansi
      );
      if (res.user) {
        setAuthUser(res.user);
        setCurrentUserId(res.user.id);
        await loadSnapshot();
      }
      return res;
    },
    [repo, loadSnapshot]
  );

  const switchDemoUser = useCallback((userId: string) => {
    setCurrentUserId(userId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SESSION_USER_KEY, userId);
    }
  }, []);

  const logout = useCallback(async () => {
    if (repo.signOut) {
      await repo.signOut();
    }
    setAuthUser(null);
    setCurrentUserId(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(SESSION_USER_KEY);
    }
  }, [repo]);

  const resetDemo = useCallback(async () => {
    resetDemoStorage();
    await loadSnapshot();
  }, [loadSnapshot]);

  const savePackage = useCallback(
    async (pkg: ExamPackage, logNote?: string) => {
      await repo.upsertPackage(pkg);
      setPackages((prev) => {
        const exists = prev.some((p) => p.id === pkg.id);
        return exists ? prev.map((p) => (p.id === pkg.id ? pkg : p)) : [pkg, ...prev];
      });
      await appendLogInternal(
        "UPSERT_PACKAGE",
        pkg.title,
        logNote ?? `Status: ${pkg.status}, Durasi: ${pkg.durationMinutes} menit.`
      );
    },
    [repo, appendLogInternal]
  );

  const removePackage = useCallback(
    async (packageId: string) => {
      const target = packages.find((p) => p.id === packageId);
      await repo.deletePackage(packageId);
      setPackages((prev) => prev.filter((p) => p.id !== packageId));
      setQuestions((prev) => prev.filter((q) => q.packageId !== packageId));
      await appendLogInternal(
        "DELETE_PACKAGE",
        target?.title ?? packageId,
        "Paket Try Out beserta bank soalnya dihapus."
      );
    },
    [packages, repo, appendLogInternal]
  );

  const saveQuestion = useCallback(
    async (q: Question) => {
      await repo.upsertQuestion(q);
      setQuestions((prev) => {
        const exists = prev.some((item) => item.id === q.id);
        const next = exists
          ? prev.map((item) => (item.id === q.id ? q : item))
          : [...prev, q];
        return next.sort((a, b) => a.number - b.number);
      });
      await appendLogInternal(
        "UPSERT_QUESTION",
        `Soal #${q.number} (${q.category})`,
        `Topik: ${q.topic}`
      );
    },
    [repo, appendLogInternal]
  );

  const importPackageQuestions = useCallback(
    async (pkg: ExamPackage, newQuestions: Question[]) => {
      await repo.upsertPackage(pkg);
      await repo.bulkReplacePackageQuestions(pkg.id, newQuestions);
      setPackages((prev) => {
        const exists = prev.some((p) => p.id === pkg.id);
        return exists ? prev.map((p) => (p.id === pkg.id ? pkg : p)) : [pkg, ...prev];
      });
      setQuestions((prev) => [
        ...prev.filter((q) => q.packageId !== pkg.id),
        ...newQuestions,
      ]);
      await appendLogInternal(
        "IMPORT_JSON",
        pkg.title,
        `Mengimpor ${newQuestions.length} soal tervalidasi dari JSON.`
      );
    },
    [repo, appendLogInternal]
  );

  const removeQuestion = useCallback(
    async (questionId: string) => {
      await repo.deleteQuestion(questionId);
      setQuestions((prev) => prev.filter((q) => q.id !== questionId));
    },
    [repo]
  );

  const saveAttempt = useCallback(
    async (attempt: ExamAttempt) => {
      await repo.saveAttempt(attempt);
      setAttempts((prev) => {
        const exists = prev.some((a) => a.id === attempt.id);
        return exists
          ? prev.map((a) => (a.id === attempt.id ? attempt : a))
          : [attempt, ...prev];
      });
    },
    [repo]
  );

  const resetAttemptSession = useCallback(
    async (attemptId: string) => {
      const target = attempts.find((a) => a.id === attemptId);
      await repo.deleteAttempt(attemptId);
      setAttempts((prev) => prev.filter((a) => a.id !== attemptId));
      await appendLogInternal(
        "RESET_SESSION",
        target?.userName ?? attemptId,
        `Sesi ujian pada paket ${target?.packageTitle ?? "-"} direset oleh Admin.`
      );
    },
    [attempts, repo, appendLogInternal]
  );

  const forceSubmitAttempt = useCallback(
    async (attempt: ExamAttempt) => {
      await repo.saveAttempt(attempt);
      setAttempts((prev) =>
        prev.map((a) => (a.id === attempt.id ? attempt : a))
      );
      await appendLogInternal(
        "FORCE_SUBMIT",
        attempt.userName,
        `Paksa selesai pada paket ${attempt.packageTitle}. Skor Total: ${attempt.scores.TOTAL}.`
      );
    },
    [repo, appendLogInternal]
  );

  const saveUser = useCallback(
    async (user: UserProfile, logNote?: string) => {
      const saved = await repo.upsertUser(user);
      setUsers((prev) => {
        const exists = prev.some((u) => u.id === saved.id);
        return exists
          ? prev.map((u) => (u.id === saved.id ? saved : u))
          : [saved, ...prev];
      });
      await appendLogInternal(
        "UPDATE_USER",
        saved.fullName,
        logNote ?? `Role: ${saved.role}, Status: ${saved.status}.`
      );
    },
    [repo, appendLogInternal]
  );

  const saveAnnouncement = useCallback(
    async (ann: Announcement) => {
      await repo.upsertAnnouncement(ann);
      setAnnouncements((prev) => {
        const exists = prev.some((a) => a.id === ann.id);
        return exists ? prev.map((a) => (a.id === ann.id ? ann : a)) : [ann, ...prev];
      });
      await appendLogInternal("UPSERT_ANNOUNCEMENT", ann.title, `Aktif: ${ann.isActive}`);
    },
    [repo, appendLogInternal]
  );

  const removeAnnouncement = useCallback(
    async (id: string) => {
      await repo.deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    },
    [repo]
  );

  const updateSettings = useCallback(
    async (nextSettings: SystemSettings) => {
      await repo.saveSettings(nextSettings);
      setSettings(nextSettings);
      await appendLogInternal(
        "UPDATE_SETTINGS",
        nextSettings.platformName,
        `Maintenance: ${nextSettings.maintenanceMode ? "ON" : "OFF"}, Max Pindah Tab: ${nextSettings.maxTabSwitches}`
      );
    },
    [repo, appendLogInternal]
  );

  const value: CbtContextValue = {
    isHydrated,
    mode: repo.mode,
    darkMode,
    toggleDarkMode,
    currentUser,
    loginWithCredentials,
    registerParticipant,
    switchDemoUser,
    logout,
    users,
    packages,
    questions,
    attempts,
    announcements,
    settings,
    logs,
    refreshAll: loadSnapshot,
    resetDemo,
    savePackage,
    removePackage,
    saveQuestion,
    importPackageQuestions,
    removeQuestion,
    saveAttempt,
    resetAttemptSession,
    forceSubmitAttempt,
    saveUser,
    saveAnnouncement,
    removeAnnouncement,
    updateSettings,
  };

  return <CbtContext.Provider value={value}>{children}</CbtContext.Provider>;
}

export function useCbt() {
  const ctx = useContext(CbtContext);
  if (!ctx) throw new Error("useCbt harus digunakan di dalam CbtProvider");
  return ctx;
}
