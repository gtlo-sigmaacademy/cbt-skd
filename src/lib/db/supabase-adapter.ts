// src/lib/db/supabase-adapter.ts
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  ActivityLog,
  Announcement,
  ExamAttempt,
  ExamPackage,
  Question,
  SystemSettings,
  UserProfile,
} from "@/types/cbt";
import { SEED_SETTINGS } from "@/lib/seed-data";
import { CbtRepository, CbtStateSnapshot } from "./repository";

/**
 * Adapter Produksi Supabase (PostgreSQL + Auth) untuk deployment Vercel.
 * Otomatis aktif saat NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY terisi.
 */
export class SupabaseCbtRepository implements CbtRepository {
  readonly mode = "SUPABASE" as const;
  private client: SupabaseClient;
  private url: string;
  private anonKey: string;
  private lastAuthError: string | null = null;

  constructor(url: string, anonKey: string) {
    this.url = url;
    this.anonKey = anonKey;
    this.client = createClient(url, anonKey);
  }

  getLastAuthError(): string | null {
    return this.lastAuthError;
  }

  private async fetchOrCreateProfile(authUser: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
    created_at?: string;
  }): Promise<UserProfile | null> {
    const { data: prof } = await this.client
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    if (prof) {
      if (prof.status === "SUSPENDED") {
        this.lastAuthError = "Akun Anda sedang dinonaktifkan oleh Admin.";
        return null;
      }
      return {
        id: prof.id,
        email: prof.email,
        fullName: prof.full_name,
        role: prof.role,
        status: prof.status,
        targetInstansi: prof.target_instansi ?? undefined,
        phone: prof.phone ?? undefined,
        createdAt: prof.created_at,
      };
    }

    // Jika akun ada di Supabase Auth tetapi belum punya baris di public.profiles, buat profil default PESERTA
    const metaName =
      typeof authUser.user_metadata?.full_name === "string" &&
      authUser.user_metadata.full_name.trim()
        ? authUser.user_metadata.full_name.trim()
        : (authUser.email?.split("@")[0] ?? "Peserta CBT");
    const metaInstansi =
      typeof authUser.user_metadata?.target_instansi === "string"
        ? authUser.user_metadata.target_instansi
        : null;

    const fallbackProfile: UserProfile = {
      id: authUser.id,
      email: authUser.email ?? "",
      fullName: metaName,
      role: "PESERTA",
      status: "ACTIVE",
      targetInstansi: metaInstansi ?? undefined,
      createdAt: authUser.created_at ?? new Date().toISOString(),
    };

    await this.client.from("profiles").upsert({
      id: fallbackProfile.id,
      email: fallbackProfile.email,
      full_name: fallbackProfile.fullName,
      role: fallbackProfile.role,
      status: fallbackProfile.status,
      target_instansi: metaInstansi,
    });

    return fallbackProfile;
  }

  async getSessionUser(): Promise<UserProfile | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error || !data.session?.user) return null;
    return this.fetchOrCreateProfile(data.session.user);
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
  }

  async registerParticipant(
    email: string,
    password: string,
    fullName: string,
    targetInstansi?: string
  ) {
    this.lastAuthError = null;
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await this.client.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          target_instansi: targetInstansi?.trim() || null,
        },
      },
    });

    if (error) {
      return {
        user: null,
        error: error.message.includes("already registered")
          ? "Email ini sudah terdaftar. Silakan langsung masuk."
          : `Pendaftaran gagal: ${error.message}`,
      };
    }

    if (!data.user) {
      return { user: null, error: "Gagal membuat akun baru di server." };
    }

    if (!data.session) {
      return {
        user: null,
        needsEmailConfirmation: true,
      };
    }

    const profile = await this.fetchOrCreateProfile(data.user);
    return { user: profile, needsEmailConfirmation: false };
  }

  async loadAll(): Promise<CbtStateSnapshot> {
    const [usersRes, pkgRes, qRes, attRes, annRes, setRes, logRes] =
      await Promise.all([
        this.client.from("profiles").select("*").order("created_at", { ascending: false }),
        this.client.from("exam_packages").select("*").order("created_at", { ascending: false }),
        this.client.from("questions").select("*").order("number", { ascending: true }),
        this.client.from("exam_attempts").select("*").order("started_at", { ascending: false }),
        this.client.from("announcements").select("*").order("created_at", { ascending: false }),
        this.client.from("system_settings").select("*").eq("id", 1).maybeSingle(),
        this.client.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(80),
      ]);

    const users: UserProfile[] = (usersRes.data ?? []).map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.full_name,
      role: u.role,
      status: u.status,
      targetInstansi: u.target_instansi ?? undefined,
      phone: u.phone ?? undefined,
      createdAt: u.created_at,
    }));

    const userMap = new Map(users.map((u) => [u.id, u.fullName]));

    const packages: ExamPackage[] = (pkgRes.data ?? []).map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description ?? "",
      durationMinutes: p.duration_minutes,
      passingGrades: {
        TWK: p.passing_grade_twk,
        TIU: p.passing_grade_tiu,
        TKP: p.passing_grade_tkp,
        TOTAL: p.passing_grade_total,
      },
      shuffleQuestions: p.shuffle_questions,
      shuffleOptions: p.shuffle_options,
      status: p.status,
      accessToken: p.access_token,
      isFree: p.is_free,
      openAt: p.open_at,
      closeAt: p.close_at,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    }));

    const pkgMap = new Map(packages.map((p) => [p.id, p]));

    const questions: Question[] = (qRes.data ?? []).map((q) => ({
      id: q.id,
      packageId: q.package_id,
      number: q.number,
      category: q.category,
      topic: q.topic,
      scoringType: q.scoring_type,
      questionText: q.question_text,
      imageUrl: q.image_url,
      options: q.options,
      explanation: q.explanation ?? "",
    }));

    const attempts: ExamAttempt[] = (attRes.data ?? []).map((a) => {
      const pkg = pkgMap.get(a.package_id);
      return {
        id: a.id,
        userId: a.user_id,
        userName: userMap.get(a.user_id) ?? "Peserta",
        packageId: a.package_id,
        packageTitle: pkg?.title ?? "Paket Try Out",
        status: a.status,
        startedAt: a.started_at,
        submittedAt: a.submitted_at,
        remainingSeconds: a.remaining_seconds,
        totalDurationSeconds: (pkg?.durationMinutes ?? 100) * 60,
        tabSwitchCount: a.tab_switch_count ?? 0,
        answers: a.answers ?? {},
        scores: {
          TWK: a.score_twk,
          TIU: a.score_tiu,
          TKP: a.score_tkp,
          TOTAL: a.score_total,
        },
        passed: {
          TWK: a.passed_twk,
          TIU: a.passed_tiu,
          TKP: a.passed_tkp,
          ALL: a.passed_all,
        },
        updatedAt: a.updated_at,
      };
    });

    const announcements: Announcement[] = (annRes.data ?? []).map((an) => ({
      id: an.id,
      title: an.title,
      message: an.message,
      severity: an.severity,
      isActive: an.is_active,
      createdAt: an.created_at,
    }));

    const s = setRes.data;
    const settings: SystemSettings = s
      ? {
          platformName: s.platform_name,
          institutionAddress: s.institution_address,
          institutionPhone: s.institution_phone,
          defaultPassingGrades: {
            TWK: s.default_pg_twk,
            TIU: s.default_pg_tiu,
            TKP: s.default_pg_tkp,
            TOTAL: s.default_pg_total,
          },
          maintenanceMode: s.maintenance_mode,
          maxTabSwitches: s.max_tab_switches,
        }
      : SEED_SETTINGS;

    const logs: ActivityLog[] = (logRes.data ?? []).map((l) => ({
      id: l.id,
      actorName: l.actor_name,
      action: l.action,
      target: l.target,
      details: l.details ?? "",
      createdAt: l.created_at,
    }));

    return { users, packages, questions, attempts, announcements, settings, logs };
  }

  async authenticate(email: string, password: string): Promise<UserProfile | null> {
    this.lastAuthError = null;
    const { data, error } = await this.client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      const msg = error?.message ?? "";
      if (msg.toLowerCase().includes("email not confirmed")) {
        this.lastAuthError =
          "Email belum dikonfirmasi. Periksa kotak masuk email Anda atau aktifkan Auto Confirm di Supabase Auth.";
      } else if (msg.toLowerCase().includes("invalid login credentials")) {
        this.lastAuthError =
          "Email atau kata sandi salah. Pastikan akun sudah dibuat di Supabase Authentication.";
      } else {
        this.lastAuthError = msg || "Gagal masuk ke server autentikasi Supabase.";
      }
      return null;
    }

    return this.fetchOrCreateProfile(data.user);
  }

  async upsertPackage(pkg: ExamPackage): Promise<ExamPackage> {
    const { error } = await this.client.from("exam_packages").upsert({
      id: pkg.id,
      title: pkg.title,
      description: pkg.description,
      duration_minutes: pkg.durationMinutes,
      passing_grade_twk: pkg.passingGrades.TWK,
      passing_grade_tiu: pkg.passingGrades.TIU,
      passing_grade_tkp: pkg.passingGrades.TKP,
      passing_grade_total: pkg.passingGrades.TOTAL,
      shuffle_questions: pkg.shuffleQuestions,
      shuffle_options: pkg.shuffleOptions,
      status: pkg.status,
      access_token: pkg.accessToken ?? null,
      is_free: pkg.isFree,
      open_at: pkg.openAt ?? null,
      close_at: pkg.closeAt ?? null,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(`Gagal menyimpan paket: ${error.message}`);
    return pkg;
  }

  async deletePackage(packageId: string): Promise<void> {
    await this.client.from("exam_packages").delete().eq("id", packageId);
  }

  async upsertQuestion(question: Question): Promise<Question> {
    await this.client.from("questions").upsert({
      id: question.id,
      package_id: question.packageId,
      number: question.number,
      category: question.category,
      topic: question.topic,
      scoring_type: question.scoringType,
      question_text: question.questionText,
      image_url: question.imageUrl ?? null,
      options: question.options,
      explanation: question.explanation,
    });
    return question;
  }

  async bulkReplacePackageQuestions(
    packageId: string,
    questions: Question[]
  ): Promise<Question[]> {
    const { error: delErr } = await this.client
      .from("questions")
      .delete()
      .eq("package_id", packageId);
    if (delErr) throw new Error(`Gagal menghapus soal lama: ${delErr.message}`);
    if (questions.length > 0) {
      const { error: insErr } = await this.client.from("questions").insert(
        questions.map((q) => ({
          id: q.id,
          package_id: packageId,
          number: q.number,
          category: q.category,
          topic: q.topic,
          scoring_type: q.scoringType,
          question_text: q.questionText,
          image_url: q.imageUrl ?? null,
          options: q.options,
          explanation: q.explanation,
        }))
      );
      if (insErr) throw new Error(`Gagal menyimpan bank soal: ${insErr.message}`);
    }
    return questions;
  }

  async deleteQuestion(questionId: string): Promise<void> {
    await this.client.from("questions").delete().eq("id", questionId);
  }

  async saveAttempt(attempt: ExamAttempt): Promise<ExamAttempt> {
    await this.client.from("exam_attempts").upsert({
      id: attempt.id,
      user_id: attempt.userId,
      package_id: attempt.packageId,
      status: attempt.status,
      started_at: attempt.startedAt,
      submitted_at: attempt.submittedAt ?? null,
      remaining_seconds: attempt.remainingSeconds,
      tab_switch_count: attempt.tabSwitchCount,
      answers: attempt.answers,
      score_twk: attempt.scores.TWK,
      score_tiu: attempt.scores.TIU,
      score_tkp: attempt.scores.TKP,
      score_total: attempt.scores.TOTAL,
      passed_twk: attempt.passed.TWK,
      passed_tiu: attempt.passed.TIU,
      passed_tkp: attempt.passed.TKP,
      passed_all: attempt.passed.ALL,
      updated_at: new Date().toISOString(),
    });
    return attempt;
  }

  async deleteAttempt(attemptId: string): Promise<void> {
    await this.client.from("exam_attempts").delete().eq("id", attemptId);
  }

  async upsertUser(user: UserProfile): Promise<UserProfile> {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const cleanEmail = user.email.trim().toLowerCase();
    let targetId = user.id;

    // Jika ID belum berupa UUID, buat akun nyata di Supabase Auth tanpa mengeluarkan sesi Admin
    if (!uuidRegex.test(targetId)) {
      const pwd = (user.password ?? "").trim();
      if (pwd.length < 6) {
        throw new Error("Kata sandi akun baru minimal 6 karakter.");
      }
      const ephemeral = createClient(this.url, this.anonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      const { data: signUpData, error: signUpErr } = await ephemeral.auth.signUp({
        email: cleanEmail,
        password: pwd,
        options: {
          data: {
            full_name: user.fullName.trim(),
            target_instansi: user.targetInstansi?.trim() || null,
          },
        },
      });
      if (signUpErr) {
        if (signUpErr.message.toLowerCase().includes("already registered")) {
          throw new Error("Email ini sudah terdaftar di Supabase Auth.");
        }
        throw new Error(`Gagal membuat akun di Supabase Auth: ${signUpErr.message}`);
      }
      if (!signUpData.user?.id) {
        throw new Error("Supabase Auth tidak mengembalikan ID pengguna baru.");
      }
      targetId = signUpData.user.id;
    }

    const { error } = await this.client.from("profiles").upsert({
      id: targetId,
      email: cleanEmail,
      full_name: user.fullName.trim(),
      role: user.role,
      status: user.status,
      target_instansi: user.targetInstansi?.trim() || null,
      phone: user.phone?.trim() || null,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      throw new Error(`Gagal menyimpan profil pengguna ke database: ${error.message}`);
    }

    return {
      ...user,
      id: targetId,
      email: cleanEmail,
      fullName: user.fullName.trim(),
      password: undefined,
    };
  }

  async upsertAnnouncement(announcement: Announcement): Promise<Announcement> {
    await this.client.from("announcements").upsert({
      id: announcement.id,
      title: announcement.title,
      message: announcement.message,
      severity: announcement.severity,
      is_active: announcement.isActive,
    });
    return announcement;
  }

  async deleteAnnouncement(id: string): Promise<void> {
    await this.client.from("announcements").delete().eq("id", id);
  }

  async saveSettings(settings: SystemSettings): Promise<SystemSettings> {
    await this.client.from("system_settings").upsert({
      id: 1,
      platform_name: settings.platformName,
      institution_address: settings.institutionAddress,
      institution_phone: settings.institutionPhone,
      default_pg_twk: settings.defaultPassingGrades.TWK,
      default_pg_tiu: settings.defaultPassingGrades.TIU,
      default_pg_tkp: settings.defaultPassingGrades.TKP,
      default_pg_total: settings.defaultPassingGrades.TOTAL,
      maintenance_mode: settings.maintenanceMode,
      max_tab_switches: settings.maxTabSwitches,
      updated_at: new Date().toISOString(),
    });
    return settings;
  }

  async appendLog(log: ActivityLog): Promise<ActivityLog> {
    await this.client.from("activity_logs").insert({
      actor_name: log.actorName,
      action: log.action,
      target: log.target,
      details: log.details,
    });
    return log;
  }
}
