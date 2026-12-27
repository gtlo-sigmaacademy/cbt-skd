-- ==============================================================================
-- SKEMA DATABASE SUPABASE / POSTGRESQL — SISTEM CBT TRY OUT CPNS
-- Gorontalo Sigma Academy
-- ==============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFIL PENGGUNA (Terhubung ke auth.users Supabase)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role text not null default 'PESERTA' check (role in ('ADMIN', 'PESERTA')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED')),
  target_instansi text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. PAKET TRY OUT CPNS
create table if not exists public.exam_packages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  duration_minutes integer not null default 100 check (duration_minutes > 0),
  passing_grade_twk integer not null default 65,
  passing_grade_tiu integer not null default 80,
  passing_grade_tkp integer not null default 166,
  passing_grade_total integer not null default 311,
  shuffle_questions boolean not null default false,
  shuffle_options boolean not null default false,
  status text not null default 'PUBLISHED' check (status in ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  access_token text,
  is_free boolean not null default true,
  open_at timestamptz,
  close_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. BANK SOAL PER PAKET
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.exam_packages(id) on delete cascade,
  number integer not null,
  category text not null check (category in ('TWK', 'TIU', 'TKP')),
  topic text not null,
  scoring_type text not null check (scoring_type in ('binary', 'weighted')),
  question_text text not null,
  image_url text,
  options jsonb not null, -- Array of { key: 'A'|'B'|'C'|'D'|'E', text: string, score: number }
  explanation text not null default '',
  created_at timestamptz not null default now(),
  unique(package_id, number)
);

create index if not exists idx_questions_package_number on public.questions(package_id, number);

-- 4. SESI & RIWAYAT PENGERJAAN UJIAN (ATTEMPTS)
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid not null references public.exam_packages(id) on delete cascade,
  status text not null default 'IN_PROGRESS' check (status in ('IN_PROGRESS', 'SUBMITTED', 'FORCE_SUBMITTED', 'RESET')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  remaining_seconds integer not null,
  tab_switch_count integer not null default 0,
  answers jsonb not null default '{}'::jsonb, -- { [questionId]: { selectedKey, isDoubtful, timeSpentSeconds, updatedAt } }
  score_twk integer not null default 0,
  score_tiu integer not null default 0,
  score_tkp integer not null default 0,
  score_total integer not null default 0,
  passed_twk boolean not null default false,
  passed_tiu boolean not null default false,
  passed_tkp boolean not null default false,
  passed_all boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_attempts_user on public.exam_attempts(user_id, started_at desc);
create index if not exists idx_attempts_package_status on public.exam_attempts(package_id, status);

-- 5. PENGUMUMAN DASHBOARD
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  severity text not null default 'INFO' check (severity in ('INFO', 'WARNING', 'SUCCESS')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. PENGATURAN SISTEM CBT (SINGLETON)
create table if not exists public.system_settings (
  id integer primary key default 1 check (id = 1),
  platform_name text not null default 'Gorontalo Sigma Academy CBT',
  institution_address text not null default 'Perumahan Griya Dulomo Indah Blok AA130, Dulomo Utara, Kecamatan Kota Utara, Kota Gorontalo',
  institution_phone text not null default '082348380236',
  default_pg_twk integer not null default 65,
  default_pg_tiu integer not null default 80,
  default_pg_tkp integer not null default 166,
  default_pg_total integer not null default 311,
  maintenance_mode boolean not null default false,
  max_tab_switches integer not null default 3,
  updated_at timestamptz not null default now()
);

-- 7. LOG AKTIVITAS ADMIN
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  action text not null,
  target text not null,
  details text,
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) DASAR
-- ==============================================================================
alter table public.profiles enable row level security;
alter table public.exam_packages enable row level security;
alter table public.questions enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.announcements enable row level security;
alter table public.system_settings enable row level security;
alter table public.activity_logs enable row level security;

-- Helper cek role admin
create or replace function public.is_admin()
returns boolean language sql security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'ADMIN' and status = 'ACTIVE'
  );
$$;

-- Profiles: user baca profil sendiri; admin baca/kelola semua
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_update_admin" on public.profiles
  for update using (public.is_admin());

-- Packages: peserta lihat paket PUBLISHED; admin kelola semua
create policy "packages_select_published" on public.exam_packages
  for select using (status = 'PUBLISHED' or public.is_admin());
create policy "packages_all_admin" on public.exam_packages
  for all using (public.is_admin());

-- Questions: peserta lihat soal paket PUBLISHED; admin kelola semua
create policy "questions_select_published" on public.questions
  for select using (
    exists (
      select 1 from public.exam_packages p
      where p.id = package_id and (p.status = 'PUBLISHED' or public.is_admin())
    )
  );
create policy "questions_all_admin" on public.questions
  for all using (public.is_admin());

-- Attempts: peserta kelola sesi miliknya sendiri; admin baca/kelola semua
create policy "attempts_own_all" on public.exam_attempts
  for all using (auth.uid() = user_id or public.is_admin());

-- Announcements & Settings: semua user terautentikasi boleh membaca; admin kelola
create policy "announcements_read_all" on public.announcements
  for select using (is_active = true or public.is_admin());
create policy "announcements_admin_all" on public.announcements
  for all using (public.is_admin());

create policy "settings_read_all" on public.system_settings
  for select using (true);
create policy "settings_admin_all" on public.system_settings
  for all using (public.is_admin());

-- Activity logs: hanya admin
create policy "logs_admin_all" on public.activity_logs
  for all using (public.is_admin());
