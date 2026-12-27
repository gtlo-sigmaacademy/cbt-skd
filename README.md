# Sistem CBT Try Out CPNS — Gorontalo Sigma Academy

Aplikasi web full-stack **Computer-Based Test (CBT) Try Out SKD CPNS** berbasis **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Framer Motion**, dan **Recharts** dengan estetika **Liquid Glass 3D**, siap di-deploy ke **Vercel melalui GitHub**.

## Fitur Utama
- **Mode Demo / Fallback Otomatis:** Langsung berjalan tanpa error walau variabel Supabase belum diisi (1 akun Admin, 3 akun Peserta, 2 paket Try Out TWK/TIU/TKP, riwayat nilai, dan sesi aktif untuk Live Monitor).
- **Dashboard Peserta (`/`):** Ringkasan KPI dalam kartu 3D tilt, Line Chart tren skor (Total/TWK/TIU/TKP), Radar Chart penguasaan sub-materi, Analisis SWOT Dinamis berbasis performa, Rekomendasi Belajar Terpersonalisasi, serta Katalog Paket Try Out.
- **Ruang Ujian CBT (`/exam/[id]`):** Menyerupai CAT BKN resmi, responsif HP/Tablet/Laptop, latar tenang desaturasi (tanpa tilt), kontrol ukuran huruf (`A-`/`A`/`A+`), shortcut keyboard (`A–E`, `←`/`→`), Countdown Timer presisi, panel navigasi soal color-coded (Sidebar Desktop + Bottom Sheet/Drawer Mobile), deteksi pindah tab, serta Autosave & Recovery otomatis.
- **Halaman Hasil & Pembahasan (`/result/[attemptId]`):** Evaluasi Passing Grade sistem gugur (TWK, TIU, TKP, Total), distribusi bobot poin 1–5 TKP, grafik akurasi sub-materi, filter pembahasan lengkap, serta kop surat cetak **Gorontalo Sigma Academy**.
- **Dashboard Admin (`/admin`):** Ringkasan KPI & grafik partisipasi, CRUD Paket Try Out, Upload Bank Soal JSON dengan validasi skema per indeks + Download Template JSON, Monitoring Performa + Export CSV + profil SWOT peserta, Manajemen Akun, Live Session Monitor (Reset Sesi / Force Submit), Analisis Butir Soal, Pengumuman Dashboard, Pengaturan Sistem, dan Log Aktivitas.

## Akun Demo Bawaan
| Peran | Email | Kata Sandi |
| :--- | :--- | :--- |
| **Admin** | `admin@sigmaacademy.id` | `admin123` |
| **Peserta 1** | `putri@sigmaacademy.id` | `peserta123` |
| **Peserta 2** | `budi@sigmaacademy.id` | `peserta123` |
| **Peserta 3** | `siti@sigmaacademy.id` | `peserta123` |

Token akses Paket #2 (HOTS): `SIGMA2026`

## Cara Menjalankan Lokal
```bash
npm install
npm run dev
```
Buka `http://localhost:3000`.

## Deployment ke Vercel + Supabase (Produksi)
1. Push repositori ini ke GitHub.
2. Buat proyek baru di [Supabase](https://supabase.com) dan jalankan skrip `supabase/schema.sql` di SQL Editor.
3. Import repositori GitHub di [Vercel](https://vercel.com), lalu tambahkan Environment Variables sesuai `env.template.txt` (`NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. Klik **Deploy** — aplikasi otomatis beralih dari Mode Demo ke Supabase Live.
