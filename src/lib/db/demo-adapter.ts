// src/lib/db/demo-adapter.ts
import {
  ActivityLog,
  Announcement,
  ExamAttempt,
  ExamPackage,
  Question,
  SystemSettings,
  UserProfile,
} from "@/types/cbt";
import {
  SEED_ACTIVITY_LOGS,
  SEED_ANNOUNCEMENTS,
  SEED_ATTEMPTS,
  SEED_PACKAGES,
  SEED_QUESTIONS,
  SEED_SETTINGS,
  SEED_USERS,
} from "@/lib/seed-data";
import { CbtRepository, CbtStateSnapshot } from "./repository";

const STORAGE_KEY = "sigma_cbt_cpns_demo_state_v3";

function createInitialState(): CbtStateSnapshot {
  return {
    users: structuredClone(SEED_USERS),
    packages: structuredClone(SEED_PACKAGES),
    questions: structuredClone(SEED_QUESTIONS),
    attempts: structuredClone(SEED_ATTEMPTS),
    announcements: structuredClone(SEED_ANNOUNCEMENTS),
    settings: structuredClone(SEED_SETTINGS),
    logs: structuredClone(SEED_ACTIVITY_LOGS),
  };
}

let memoryStore: CbtStateSnapshot = createInitialState();

function readStore(): CbtStateSnapshot {
  if (typeof window === "undefined") {
    return memoryStore;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      memoryStore = initial;
      return initial;
    }
    const parsed = JSON.parse(raw) as CbtStateSnapshot;
    if (!parsed.packages || !parsed.users || !parsed.questions) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      memoryStore = initial;
      return initial;
    }
    memoryStore = parsed;
    return parsed;
  } catch {
    return memoryStore;
  }
}

function writeStore(next: CbtStateSnapshot): void {
  memoryStore = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan jika quota localStorage penuh
    }
  }
}

export function resetDemoStorage(): CbtStateSnapshot {
  const fresh = createInitialState();
  writeStore(fresh);
  return fresh;
}

export class DemoCbtRepository implements CbtRepository {
  readonly mode = "DEMO" as const;

  async loadAll(): Promise<CbtStateSnapshot> {
    return structuredClone(readStore());
  }

  async authenticate(email: string, password: string): Promise<UserProfile | null> {
    const store = readStore();
    const found = store.users.find(
      (u) =>
        u.email.toLowerCase() === email.trim().toLowerCase() &&
        (u.password ?? "peserta123") === password
    );
    if (!found || found.status === "SUSPENDED") return null;
    return structuredClone(found);
  }

  async upsertPackage(pkg: ExamPackage): Promise<ExamPackage> {
    const store = readStore();
    const idx = store.packages.findIndex((p) => p.id === pkg.id);
    if (idx >= 0) store.packages[idx] = pkg;
    else store.packages.unshift(pkg);
    writeStore(store);
    return pkg;
  }

  async deletePackage(packageId: string): Promise<void> {
    const store = readStore();
    store.packages = store.packages.filter((p) => p.id !== packageId);
    store.questions = store.questions.filter((q) => q.packageId !== packageId);
    writeStore(store);
  }

  async upsertQuestion(question: Question): Promise<Question> {
    const store = readStore();
    const idx = store.questions.findIndex((q) => q.id === question.id);
    if (idx >= 0) store.questions[idx] = question;
    else store.questions.push(question);
    store.questions.sort((a, b) => a.number - b.number);
    writeStore(store);
    return question;
  }

  async bulkReplacePackageQuestions(
    packageId: string,
    questions: Question[]
  ): Promise<Question[]> {
    const store = readStore();
    const others = store.questions.filter((q) => q.packageId !== packageId);
    store.questions = [...others, ...questions].sort((a, b) => a.number - b.number);
    writeStore(store);
    return questions;
  }

  async deleteQuestion(questionId: string): Promise<void> {
    const store = readStore();
    store.questions = store.questions.filter((q) => q.id !== questionId);
    writeStore(store);
  }

  async saveAttempt(attempt: ExamAttempt): Promise<ExamAttempt> {
    const store = readStore();
    const idx = store.attempts.findIndex((a) => a.id === attempt.id);
    if (idx >= 0) store.attempts[idx] = attempt;
    else store.attempts.unshift(attempt);
    writeStore(store);
    return attempt;
  }

  async deleteAttempt(attemptId: string): Promise<void> {
    const store = readStore();
    store.attempts = store.attempts.filter((a) => a.id !== attemptId);
    writeStore(store);
  }

  async upsertUser(user: UserProfile): Promise<UserProfile> {
    const store = readStore();
    const idx = store.users.findIndex((u) => u.id === user.id);
    if (idx >= 0) store.users[idx] = user;
    else store.users.push(user);
    writeStore(store);
    return user;
  }

  async upsertAnnouncement(announcement: Announcement): Promise<Announcement> {
    const store = readStore();
    const idx = store.announcements.findIndex((a) => a.id === announcement.id);
    if (idx >= 0) store.announcements[idx] = announcement;
    else store.announcements.unshift(announcement);
    writeStore(store);
    return announcement;
  }

  async deleteAnnouncement(id: string): Promise<void> {
    const store = readStore();
    store.announcements = store.announcements.filter((a) => a.id !== id);
    writeStore(store);
  }

  async saveSettings(settings: SystemSettings): Promise<SystemSettings> {
    const store = readStore();
    store.settings = settings;
    writeStore(store);
    return settings;
  }

  async appendLog(log: ActivityLog): Promise<ActivityLog> {
    const store = readStore();
    store.logs = [log, ...store.logs].slice(0, 100);
    writeStore(store);
    return log;
  }
}
