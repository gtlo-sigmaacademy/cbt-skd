// src/components/layout/AppNavbar.tsx
"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShieldCheck,
  Moon,
  Sun,
  LogOut,
  Users,
  Database,
  RotateCcw,
} from "lucide-react";
import { useCbt } from "@/context/CbtProvider";
import { SigmaLogo } from "@/components/ui/SigmaLogo";

export function AppNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    users,
    mode,
    darkMode,
    toggleDarkMode,
    switchDemoUser,
    logout,
    resetDemo,
  } = useCbt();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <header className="no-print sticky top-3 z-40 mx-auto max-w-7xl px-3 sm:px-6">
      <div className="glass-panel-elevated flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
        <div className="flex items-center gap-4">
          <Link href="/" className="focus:outline-none">
            <SigmaLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-1 ml-2">
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                pathname === "/"
                  ? "bg-[#0B4FA3] text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60"
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard Peserta
            </Link>
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                pathname.startsWith("/admin")
                  ? "bg-[#0B4FA3] text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Dashboard Admin
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Indikator Mode Database */}
          <span
            title={
              mode === "DEMO"
                ? "Berjalan dengan penyimpanan lokal & seed data (tanpa perlu konfigurasi database)"
                : "Terhubung ke Supabase PostgreSQL"
            }
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border ${
              mode === "DEMO"
                ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/40"
                : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-400/40"
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            {mode === "DEMO" ? "Mode Demo" : "Supabase Live"}
          </span>

          {/* Switcher Cepat Akun Demo */}
          {mode === "DEMO" && users.length > 0 && (
            <div className="relative flex items-center gap-1 rounded-xl bg-white/55 dark:bg-slate-800/60 border border-white/50 dark:border-slate-700 px-2 py-1">
              <Users className="h-3.5 w-3.5 text-slate-500" />
              <select
                aria-label="Ganti Akun Demo"
                value={currentUser?.id ?? ""}
                onChange={(e) => {
                  const nextId = e.target.value;
                  switchDemoUser(nextId);
                  const chosen = users.find((u) => u.id === nextId);
                  if (chosen?.role === "ADMIN") router.push("/admin");
                  else if (pathname.startsWith("/admin")) router.push("/");
                }}
                className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer max-w-[140px] sm:max-w-[180px]"
              >
                {users.map((u) => (
                  <option
                    key={u.id}
                    value={u.id}
                    className="text-slate-900 bg-white"
                  >
                    {u.role === "ADMIN" ? "[ADMIN] " : "[PESERTA] "}
                    {u.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === "DEMO" && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "Reset seluruh data demo ke kondisi awal (seed data)?"
                  )
                ) {
                  resetDemo();
                }
              }}
              title="Reset Data Demo"
              className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60 transition"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleDarkMode}
            title={darkMode ? "Mode Terang" : "Mode Gelap"}
            className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60 transition"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="Keluar / Halaman Login"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>

        {/* Mobile Nav */}
        <nav className="flex md:hidden w-full items-center gap-2 pt-1 border-t border-white/30 dark:border-slate-700/50">
          <Link
            href="/"
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold ${
              pathname === "/"
                ? "bg-[#0B4FA3] text-white"
                : "text-slate-600 dark:text-slate-300 bg-white/40 dark:bg-slate-800/40"
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Peserta
          </Link>
          <Link
            href="/admin"
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold ${
              pathname.startsWith("/admin")
                ? "bg-[#0B4FA3] text-white"
                : "text-slate-600 dark:text-slate-300 bg-white/40 dark:bg-slate-800/40"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin CBT
          </Link>
        </nav>
      </div>
    </header>
  );
}
