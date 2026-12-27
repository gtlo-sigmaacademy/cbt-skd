// src/app/login/page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, Mail, ArrowRight, ShieldCheck, UserCheck, Sparkles } from "lucide-react";
import { useCbt } from "@/context/CbtProvider";
import { SigmaLogo } from "@/components/ui/SigmaLogo";

export default function LoginPage() {
  const router = useRouter();
  const { loginWithCredentials, switchDemoUser, users, mode, settings } = useCbt();

  const [email, setEmail] = useState("putri@sigmaacademy.id");
  const [password, setPassword] = useState("peserta123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const ok = await loginWithCredentials(email, password);
    setLoading(false);
    if (!ok) {
      setError("Email atau kata sandi tidak valid, atau akun sedang dinonaktifkan.");
      return;
    }
    const targetUser = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    router.push(targetUser?.role === "ADMIN" ? "/admin" : "/");
  };

  const quickLogin = (role: "PESERTA" | "ADMIN") => {
    const found = users.find((u) => u.role === role);
    if (!found) return;
    switchDemoUser(found.id);
    router.push(role === "ADMIN" ? "/admin" : "/");
  };

  return (
    <main className="ambient-mesh-bg min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
        className="glass-panel-elevated w-full max-w-md rounded-3xl p-7 sm:p-9"
      >
        <div className="flex flex-col items-center text-center mb-7">
          <SigmaLogo />
          <h1 className="mt-5 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Portal CBT Try Out CPNS
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Masuk untuk memulai simulasi CAT SKD, analisis SWOT, dan pemantauan nilai.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Alamat Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@sigmaacademy.id"
                className="w-full rounded-xl bg-white/75 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B4FA3]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-white/75 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B4FA3]"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/40 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B4FA3] to-sky-600 px-4 py-3 text-sm font-bold text-white shadow-glass-sm hover:opacity-95 transition disabled:opacity-60"
          >
            {loading ? "Memverifikasi..." : "Masuk ke Sistem"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {mode === "DEMO" && (
          <div className="mt-6 pt-5 border-t border-slate-200/70 dark:border-slate-700/60">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              <Sparkles className="h-3.5 w-3.5 text-[#F58220]" />
              Akses Cepat Mode Demo (1 Klik)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => quickLogin("PESERTA")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/70 dark:bg-slate-800/70 border border-white/60 dark:border-slate-700 px-3 py-2.5 text-xs font-bold text-[#0B4FA3] dark:text-sky-300 hover:bg-white transition shadow-sm"
              >
                <UserCheck className="h-4 w-4" />
                Demo Peserta
              </button>
              <button
                type="button"
                onClick={() => quickLogin("ADMIN")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/70 dark:bg-slate-800/70 border border-white/60 dark:border-slate-700 px-3 py-2.5 text-xs font-bold text-[#F58220] hover:bg-white transition shadow-sm"
              >
                <ShieldCheck className="h-4 w-4" />
                Demo Admin
              </button>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {settings.platformName}
          <br />
          {settings.institutionAddress} • Telp: {settings.institutionPhone}
        </p>
      </motion.div>
    </main>
  );
}
