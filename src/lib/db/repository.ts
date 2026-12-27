// src/lib/db/repository.ts
import {
  ActivityLog,
  Announcement,
  ExamAttempt,
  ExamPackage,
  Question,
  SystemSettings,
  UserProfile,
} from "@/types/cbt";

export interface CbtStateSnapshot {
  users: UserProfile[];
  packages: ExamPackage[];
  questions: Question[];
  attempts: ExamAttempt[];
  announcements: Announcement[];
  settings: SystemSettings;
  logs: ActivityLog[];
}

export interface RegisterResult {
  user: UserProfile | null;
  needsEmailConfirmation?: boolean;
  error?: string;
}

export interface CbtRepository {
  readonly mode: "SUPABASE" | "DEMO";

  loadAll(): Promise<CbtStateSnapshot>;
  authenticate(email: string, password: string): Promise<UserProfile | null>;
  getLastAuthError?(): string | null;
  getSessionUser?(): Promise<UserProfile | null>;
  signOut?(): Promise<void>;
  registerParticipant?(
    email: string,
    password: string,
    fullName: string,
    targetInstansi?: string
  ): Promise<RegisterResult>;

  // Packages
  upsertPackage(pkg: ExamPackage): Promise<ExamPackage>;
  deletePackage(packageId: string): Promise<void>;

  // Questions
  upsertQuestion(question: Question): Promise<Question>;
  bulkReplacePackageQuestions(packageId: string, questions: Question[]): Promise<Question[]>;
  deleteQuestion(questionId: string): Promise<void>;

  // Attempts
  saveAttempt(attempt: ExamAttempt): Promise<ExamAttempt>;
  deleteAttempt(attemptId: string): Promise<void>;

  // Users
  upsertUser(user: UserProfile): Promise<UserProfile>;

  // Announcements, Settings, Logs
  upsertAnnouncement(announcement: Announcement): Promise<Announcement>;
  deleteAnnouncement(id: string): Promise<void>;
  saveSettings(settings: SystemSettings): Promise<SystemSettings>;
  appendLog(log: ActivityLog): Promise<ActivityLog>;
}
