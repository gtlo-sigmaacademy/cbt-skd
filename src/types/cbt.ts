// src/types/cbt.ts

export type UserRole = "ADMIN" | "PESERTA";
export type UserStatus = "ACTIVE" | "SUSPENDED";
export type CategoryCode = "TWK" | "TIU" | "TKP";
export type ScoringType = "binary" | "weighted";
export type OptionKey = "A" | "B" | "C" | "D" | "E";
export type PackageStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type AttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "FORCE_SUBMITTED" | "RESET";

export interface UserProfile {
  id: string;
  email: string;
  password?: string; // Hanya digunakan untuk Demo/Fallback Mode
  fullName: string;
  role: UserRole;
  status: UserStatus;
  targetInstansi?: string;
  phone?: string;
  allowedPackageIds?: string[]; // Kosong/undefined berarti akses ke semua paket published
  createdAt: string;
}

export interface PassingGrades {
  TWK: number;
  TIU: number;
  TKP: number;
  TOTAL: number;
}

export interface QuestionOption {
  key: OptionKey;
  text: string;
  score: number; // binary: 0 atau 5; weighted (TKP): 1..5
}

export interface Question {
  id: string;
  packageId: string;
  number: number;
  category: CategoryCode;
  topic: string;
  scoringType: ScoringType;
  questionText: string;
  imageUrl?: string | null;
  options: QuestionOption[];
  explanation: string;
}

export interface ExamPackage {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  passingGrades: PassingGrades;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  status: PackageStatus;
  accessToken?: string | null;
  isFree: boolean;
  openAt?: string | null;
  closeAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnswerRecord {
  selectedKey: OptionKey | null;
  isDoubtful: boolean;
  timeSpentSeconds: number;
  updatedAt: string;
}

export interface CategoryScoreDetail {
  category: CategoryCode;
  score: number;
  maxScore: number;
  passingGrade: number;
  passed: boolean;
  gap: number; // score - passingGrade
  totalQuestions: number;
  answeredCount: number;
  correctCount: number; // binary: score === 5; weighted: score === 5
  wrongCount: number; // binary: answered && score === 0; weighted: answered && score < 5
  unansweredCount: number;
  accuracyPercent: number; // (score / maxScore) * 100
  avgTimeSeconds: number;
  tkpDistribution?: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface TopicAnalysis {
  category: CategoryCode;
  topic: string;
  totalQuestions: number;
  earnedScore: number;
  maxScore: number;
  accuracyPercent: number;
  avgTimeSeconds: number;
  correctOrMaxCount: number;
}

export interface ExamAttempt {
  id: string;
  userId: string;
  userName: string;
  packageId: string;
  packageTitle: string;
  status: AttemptStatus;
  startedAt: string;
  submittedAt?: string | null;
  remainingSeconds: number;
  totalDurationSeconds: number;
  tabSwitchCount: number;
  answers: Record<string, AnswerRecord>; // keyed by question.id
  scores: {
    TWK: number;
    TIU: number;
    TKP: number;
    TOTAL: number;
  };
  passed: {
    TWK: boolean;
    TIU: boolean;
    TKP: boolean;
    ALL: boolean;
  };
  updatedAt: string;
}

export interface SwotItem {
  id: string;
  title: string;
  metric: string;
  detail: string;
  category?: CategoryCode;
}

export interface StudyRecommendation {
  priority: "TINGGI" | "SEDANG" | "OPTIMALISASI";
  category: CategoryCode | "MANAJEMEN_WAKTU";
  topic: string;
  targetGain: string;
  actionPlan: string;
  dailyMinutes: number;
}

export interface SwotAnalysisResult {
  strengths: SwotItem[];
  weaknesses: SwotItem[];
  opportunities: SwotItem[];
  threats: SwotItem[];
  recommendations: StudyRecommendation[];
  topicStats: TopicAnalysis[];
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  severity: "INFO" | "WARNING" | "SUCCESS";
  isActive: boolean;
  createdAt: string;
}

export interface SystemSettings {
  platformName: string;
  institutionAddress: string;
  institutionPhone: string;
  defaultPassingGrades: PassingGrades;
  maintenanceMode: boolean;
  maxTabSwitches: number;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface ImportJsonSchema {
  package_meta: {
    title: string;
    duration_minutes: number;
    passing_grades: {
      TWK: number;
      TIU: number;
      TKP: number;
      TOTAL: number;
    };
  };
  questions: Array<{
    number: number;
    category: CategoryCode;
    topic: string;
    scoring_type: ScoringType;
    question_text: string;
    image_url?: string | null;
    options: Array<{
      key: OptionKey;
      text: string;
      score: number;
    }>;
    explanation: string;
  }>;
}
