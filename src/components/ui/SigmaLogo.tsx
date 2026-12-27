// src/components/ui/SigmaLogo.tsx
"use client";

import React from "react";

interface SigmaLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Logo resmi SIGMA — Gorontalo Academy
 * Menggunakan aset vektor /images/logo-sigma.svg yang identik dengan logo resmi lembaga.
 */
export function SigmaLogo({ compact = false, className = "" }: SigmaLogoProps) {
  if (compact) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-xl bg-white/90 dark:bg-white/95 px-2 py-1 shadow-glass-sm border border-white/60 select-none ${className}`}
      >
        <img
          src="/images/logo-sigma.svg"
          alt="SIGMA Gorontalo Academy"
          className="h-7 w-auto object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="rounded-xl bg-white/90 dark:bg-white/95 px-2.5 py-1 shadow-glass-sm border border-white/60">
        <img
          src="/images/logo-sigma.svg"
          alt="SIGMA Gorontalo Academy"
          className="h-9 w-auto object-contain"
        />
      </div>
      <span className="hidden sm:inline-flex rounded-lg bg-[#0B4FA3]/10 dark:bg-sky-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B4FA3] dark:text-sky-300 border border-sky-400/30">
        CBT CPNS
      </span>
    </div>
  );
}
