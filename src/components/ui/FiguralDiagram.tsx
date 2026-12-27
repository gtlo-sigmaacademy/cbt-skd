// src/components/ui/FiguralDiagram.tsx
"use client";

import React from "react";
import { MathText } from "./MathText";

interface FiguralDiagramProps {
  imageUrl?: string | null;
  questionNumber: number;
  compact?: boolean;
}

const FIGURAL_META: Record<string, { label: string; formula: string }> = {
  "tiu-27": {
    label: "Analogi Figural (Rotasi)",
    formula: "$A \\longrightarrow B \\;\\; :: \\;\\; C \\longrightarrow \\text{?}$",
  },
  "tiu-28": {
    label: "Analogi Figural (Orientasi & Warna Titik)",
    formula: "$A \\longrightarrow B \\;\\; :: \\;\\; C \\longrightarrow \\text{?}$",
  },
  "tiu-29": {
    label: "Analogi Figural (Arsiran & Titik)",
    formula: "$A \\longrightarrow B \\;\\; :: \\;\\; C \\longrightarrow \\text{?}$",
  },
  "tiu-30": {
    label: "Ketidaksamaan Pola (Panah & Titik)",
    formula: "$\\text{Cari } x \\in \\{A, B, C, D, E\\} \\text{ yang tidak konsisten}$",
  },
  "tiu-31": {
    label: "Ketidaksamaan Pola (Rotasi 90°)",
    formula: "$\\text{Pilih pola yang bukan rotasi } 90^\\circ \\text{ dari himpunan } \\{A, B, C, D, E\\}$",
  },
  "tiu-32": {
    label: "Ketidaksamaan Pola (Komposisi Titik)",
    formula: "$\\text{Cari } x \\in \\{A, B, C, D, E\\} \\text{ dengan komposisi berbeda}$",
  },
  "tiu-33": {
    label: "Serial Figural (Rotasi & Alternasi)",
    formula: "$U_1 \\longrightarrow U_2 \\longrightarrow U_3 \\longrightarrow U_4 \\longrightarrow \\text{?}$",
  },
  "tiu-34": {
    label: "Serial Figural (Bentuk & Jumlah Garis)",
    formula: "$U_1 \\longrightarrow U_2 \\longrightarrow U_3 \\longrightarrow U_4 \\longrightarrow \\text{?}$",
  },
  "tiu-35": {
    label: "Serial Figural (Garis & Posisi Sudut)",
    formula: "$U_1 \\longrightarrow U_2 \\longrightarrow U_3 \\longrightarrow U_4 \\longrightarrow \\text{?}$",
  },
};

function extractFiguralId(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  const match = imageUrl.match(/(tiu-(?:27|28|29|30|31|32|33|34|35))/i);
  return match ? match[1].toLowerCase() : null;
}

function renderFiguralSvg(id: string) {
  switch (id) {
    case "tiu-27":
      return (
        <svg viewBox="0 0 760 270" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 27">
          <rect width="760" height="270" rx="12" fill="#ffffff" />
          {/* Row 1: A -> B */}
          <rect x="20" y="16" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="40" y="36" width="60" height="60" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="70" y1="84" x2="70" y2="48" stroke="#0f172a" strokeWidth="2.5" />
          <polygon points="70,42 64,52 76,52" fill="#0f172a" />
          <circle cx="34" cy="66" r="7" fill="#0f172a" />
          <text x="70" y="132" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          <text x="148" y="72" textAnchor="middle" fontFamily="sans-serif" fontSize="22" fontWeight="700" fill="#0B4FA3">→</text>

          <rect x="176" y="16" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="196" y="36" width="60" height="60" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="208" y1="66" x2="244" y2="66" stroke="#0f172a" strokeWidth="2.5" />
          <polygon points="250,66 240,60 240,72" fill="#0f172a" />
          <circle cx="226" cy="30" r="7" fill="#0f172a" />
          <text x="226" y="132" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          {/* Row 2: C -> ? */}
          <rect x="20" y="148" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="70" cy="198" r="30" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="70" y1="180" x2="70" y2="216" stroke="#0f172a" strokeWidth="2.5" />
          <polygon points="70,222 64,212 76,212" fill="#0f172a" />
          <circle cx="106" cy="198" r="7" fill="#0f172a" />
          <text x="70" y="264" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          <text x="148" y="204" textAnchor="middle" fontFamily="sans-serif" fontSize="22" fontWeight="700" fill="#0B4FA3">→</text>

          <rect x="176" y="148" width="100" height="100" rx="6" stroke="#93c5fd" strokeWidth="2" strokeDasharray="5 4" fill="#eff6ff" />
          <text x="226" y="210" textAnchor="middle" fontFamily="sans-serif" fontSize="36" fontWeight="800" fill="#0B4FA3">?</text>

          {/* Options A-E */}
          <text x="526" y="116" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#334155">Pilihan Jawaban</text>
          {/* Opt A */}
          <rect x="310" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="350" cy="176" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="364" y1="176" x2="338" y2="176" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="332,176 341,171 341,181" fill="#0f172a" />
          <circle cx="350" cy="148" r="5.5" fill="#0f172a" />
          <text x="350" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          {/* Opt B */}
          <rect x="398" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="438" cy="176" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="424" y1="176" x2="450" y2="176" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="456,176 447,171 447,181" fill="#0f172a" />
          <circle cx="438" cy="204" r="5.5" fill="#0f172a" />
          <text x="438" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          {/* Opt C */}
          <rect x="486" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="526" cy="176" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="540" y1="176" x2="514" y2="176" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="508,176 517,171 517,181" fill="#0f172a" />
          <circle cx="526" cy="204" r="5.5" fill="#0f172a" />
          <text x="526" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          {/* Opt D */}
          <rect x="574" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="614" cy="176" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="614" y1="162" x2="614" y2="188" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="614,194 609,185 619,185" fill="#0f172a" />
          <circle cx="614" cy="204" r="5.5" fill="#0f172a" />
          <text x="614" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          {/* Opt E */}
          <rect x="662" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="702" cy="176" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="716" y1="176" x2="690" y2="176" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="684,176 693,171 693,181" fill="#0f172a" />
          <circle cx="730" cy="176" r="5.5" fill="#0f172a" />
          <text x="702" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    case "tiu-28":
      return (
        <svg viewBox="0 0 760 270" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 28">
          <rect width="760" height="270" rx="12" fill="#ffffff" />
          <rect x="20" y="16" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polygon points="70,34 102,66 70,98 38,66" stroke="#0f172a" strokeWidth="2.2" fill="none" />
          <line x1="38" y1="66" x2="102" y2="66" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="70" cy="28" r="6" fill="#0f172a" />
          <text x="70" y="132" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          <text x="148" y="72" textAnchor="middle" fontFamily="sans-serif" fontSize="22" fontWeight="700" fill="#0B4FA3">→</text>

          <rect x="176" y="16" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polygon points="226,34 258,66 226,98 194,66" stroke="#0f172a" strokeWidth="2.2" fill="none" />
          <line x1="226" y1="34" x2="226" y2="98" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="226" cy="28" r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <text x="226" y="132" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          <rect x="20" y="148" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="40" y="168" width="60" height="60" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="48" y1="220" x2="92" y2="176" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="106" cy="198" r="6" fill="#0f172a" />
          <text x="70" y="264" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          <text x="148" y="204" textAnchor="middle" fontFamily="sans-serif" fontSize="22" fontWeight="700" fill="#0B4FA3">→</text>

          <rect x="176" y="148" width="100" height="100" rx="6" stroke="#93c5fd" strokeWidth="2" strokeDasharray="5 4" fill="#eff6ff" />
          <text x="226" y="210" textAnchor="middle" fontFamily="sans-serif" fontSize="36" fontWeight="800" fill="#0B4FA3">?</text>

          <text x="526" y="116" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#334155">Pilihan Jawaban</text>

          {/* Opt A */}
          <rect x="310" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="326" y="152" width="48" height="48" stroke="#0f172a" strokeWidth="2" />
          <line x1="333" y1="159" x2="367" y2="193" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="379" cy="176" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <text x="350" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          {/* Opt B */}
          <rect x="398" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="414" y="152" width="48" height="48" stroke="#0f172a" strokeWidth="2" />
          <line x1="421" y1="193" x2="455" y2="159" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="467" cy="176" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <text x="438" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          {/* Opt C */}
          <rect x="486" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="502" y="152" width="48" height="48" stroke="#0f172a" strokeWidth="2" />
          <line x1="509" y1="159" x2="543" y2="193" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="497" cy="176" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <text x="526" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          {/* Opt D */}
          <rect x="574" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="590" y="152" width="48" height="48" stroke="#0f172a" strokeWidth="2" />
          <line x1="597" y1="159" x2="631" y2="193" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="643" cy="176" r="5" fill="#0f172a" />
          <text x="614" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          {/* Opt E */}
          <rect x="662" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="702" cy="176" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="686" y1="160" x2="718" y2="192" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="731" cy="176" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <text x="702" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    case "tiu-29":
      return (
        <svg viewBox="0 0 760 270" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 29">
          <rect width="760" height="270" rx="12" fill="#ffffff" />
          <rect x="20" y="16" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polygon points="70,34 102,94 38,94" stroke="#0f172a" strokeWidth="2.2" fill="none" />
          <circle cx="70" cy="70" r="6" fill="#0f172a" />
          <text x="70" y="132" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          <text x="148" y="72" textAnchor="middle" fontFamily="sans-serif" fontSize="22" fontWeight="700" fill="#0B4FA3">→</text>

          <rect x="176" y="16" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polygon points="226,34 258,94 194,94" stroke="#0f172a" strokeWidth="2.2" fill="#d1d5db" />
          <circle cx="192" cy="64" r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="260" cy="64" r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <text x="226" y="132" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          <rect x="20" y="148" width="100" height="100" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="70" cy="198" r="28" stroke="#0f172a" strokeWidth="2.2" fill="none" />
          <circle cx="70" cy="166" r="6" fill="#0f172a" />
          <circle cx="70" cy="230" r="6" fill="#0f172a" />
          <text x="70" y="264" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          <text x="148" y="204" textAnchor="middle" fontFamily="sans-serif" fontSize="22" fontWeight="700" fill="#0B4FA3">→</text>

          <rect x="176" y="148" width="100" height="100" rx="6" stroke="#93c5fd" strokeWidth="2" strokeDasharray="5 4" fill="#eff6ff" />
          <text x="226" y="210" textAnchor="middle" fontFamily="sans-serif" fontSize="36" fontWeight="800" fill="#0B4FA3">?</text>

          <text x="526" y="116" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#334155">Pilihan Jawaban</text>

          {/* Opt A */}
          <rect x="310" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="350" cy="176" r="22" stroke="#0f172a" strokeWidth="2" fill="none" />
          <circle cx="350" cy="150" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="350" cy="202" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="350" cy="176" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <text x="350" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          {/* Opt B */}
          <rect x="398" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="438" cy="176" r="22" stroke="#0f172a" strokeWidth="2" fill="#d1d5db" />
          <circle cx="438" cy="150" r="4.5" fill="#0f172a" />
          <circle cx="438" cy="202" r="4.5" fill="#0f172a" />
          <circle cx="438" cy="176" r="4.5" fill="#0f172a" />
          <text x="438" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          {/* Opt C */}
          <rect x="486" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="526" cy="176" r="22" stroke="#0f172a" strokeWidth="2" fill="#d1d5db" />
          <circle cx="526" cy="150" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="526" cy="202" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <text x="526" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          {/* Opt D */}
          <rect x="574" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="614" cy="176" r="22" stroke="#0f172a" strokeWidth="2" fill="#d1d5db" />
          <circle cx="614" cy="150" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="614" cy="202" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="614" cy="176" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <text x="614" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          {/* Opt E */}
          <rect x="662" y="136" width="80" height="80" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polygon points="702,154 724,176 702,198 680,176" stroke="#0f172a" strokeWidth="2" fill="#d1d5db" />
          <circle cx="702" cy="148" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="702" cy="204" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="702" cy="176" r="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <text x="702" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    case "tiu-30":
      return (
        <svg viewBox="0 0 640 150" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 30">
          <rect width="640" height="150" rx="12" fill="#ffffff" />
          <rect x="20" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="72" y1="80" x2="72" y2="44" stroke="#0f172a" strokeWidth="2.5" />
          <polygon points="72,38 66,48 78,48" fill="#0f172a" />
          <circle cx="72" cy="96" r="7" fill="#0f172a" />
          <text x="72" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          <rect x="144" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="184" y1="68" x2="220" y2="68" stroke="#0f172a" strokeWidth="2.5" />
          <polygon points="226,68 216,62 216,74" fill="#0f172a" />
          <circle cx="168" cy="68" r="7" fill="#0f172a" />
          <text x="196" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          <rect x="268" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="320" y1="56" x2="320" y2="92" stroke="#0f172a" strokeWidth="2.5" />
          <polygon points="320,98 314,88 326,88" fill="#0f172a" />
          <circle cx="320" cy="40" r="7" fill="#0f172a" />
          <text x="320" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          <rect x="392" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="456" y1="68" x2="420" y2="68" stroke="#0f172a" strokeWidth="2.5" />
          <polygon points="414,68 424,62 424,74" fill="#0f172a" />
          <circle cx="472" cy="68" r="7" fill="#0f172a" />
          <text x="444" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          <rect x="516" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="560" y1="86" x2="560" y2="50" stroke="#0f172a" strokeWidth="2.5" />
          <polygon points="560,44 554,54 566,54" fill="#0f172a" />
          <circle cx="592" cy="68" r="7" fill="#0f172a" />
          <text x="568" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    case "tiu-31":
      return (
        <svg viewBox="0 0 640 150" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 31">
          <rect width="640" height="150" rx="12" fill="#ffffff" />
          <rect x="20" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polyline points="56,42 56,82 96,82" stroke="#0f172a" strokeWidth="3" fill="none" />
          <circle cx="42" cy="96" r="6.5" fill="#0f172a" />
          <text x="72" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          <rect x="144" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polyline points="180,92 180,52 220,52" stroke="#0f172a" strokeWidth="3" fill="none" />
          <circle cx="166" cy="38" r="6.5" fill="#0f172a" />
          <text x="196" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          <rect x="268" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polyline points="296,52 336,52 336,92" stroke="#0f172a" strokeWidth="3" fill="none" />
          <circle cx="350" cy="38" r="6.5" fill="#0f172a" />
          <text x="320" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          <rect x="392" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polyline points="420,82 460,82 460,42" stroke="#0f172a" strokeWidth="3" fill="none" />
          <circle cx="474" cy="96" r="6.5" fill="#0f172a" />
          <text x="444" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          <rect x="516" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polyline points="552,42 552,82 592,82" stroke="#0f172a" strokeWidth="3" fill="none" />
          <circle cx="598" cy="96" r="6.5" fill="#0f172a" />
          <text x="568" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    case "tiu-32":
      return (
        <svg viewBox="0 0 640 150" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 32">
          <rect width="640" height="150" rx="12" fill="#ffffff" />
          <rect x="20" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="44" y="40" width="56" height="56" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="44" cy="40" r="6" fill="#0f172a" />
          <circle cx="100" cy="96" r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <text x="72" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          <rect x="144" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="196" cy="68" r="28" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="168" cy="94" r="6" fill="#0f172a" />
          <circle cx="224" cy="42" r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <text x="196" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          <rect x="268" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polygon points="320,34 354,68 320,102 286,68" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="320" cy="34" r="6" fill="#0f172a" />
          <circle cx="320" cy="102" r="6" fill="#0f172a" />
          <text x="320" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          <rect x="392" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="416" y="40" width="56" height="56" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="416" cy="68" r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <circle cx="472" cy="68" r="6" fill="#0f172a" />
          <text x="444" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          <rect x="516" y="16" width="104" height="104" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="568" cy="68" r="28" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="540" cy="42" r="6" fill="#0f172a" />
          <circle cx="596" cy="94" r="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <text x="568" y="140" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    case "tiu-33":
      return (
        <svg viewBox="0 0 640 245" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 33">
          <rect width="640" height="245" rx="12" fill="#ffffff" />
          <rect x="20" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="38" cy="32" r="5.5" fill="#0f172a" />
          <line x1="65" y1="76" x2="65" y2="44" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="65,38 60,47 70,47" fill="#0f172a" />
          <text x="126" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="142" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="160" cy="32" r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="170" y1="60" x2="202" y2="60" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="208,60 199,55 199,65" fill="#0f172a" />
          <text x="248" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="264" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="282" cy="32" r="5.5" fill="#0f172a" />
          <line x1="309" y1="44" x2="309" y2="76" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="309,82 304,73 314,73" fill="#0f172a" />
          <text x="370" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="386" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="404" cy="32" r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="450" y1="60" x2="418" y2="60" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="412,60 421,55 421,65" fill="#0f172a" />
          <text x="492" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="508" y="14" width="90" height="86" rx="6" stroke="#93c5fd" strokeWidth="2" strokeDasharray="5 4" fill="#eff6ff" />
          <text x="553" y="68" textAnchor="middle" fontFamily="sans-serif" fontSize="30" fontWeight="800" fill="#0B4FA3">?</text>

          {/* Options A-E */}
          <rect x="20" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="40" cy="150" r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="72" y1="194" x2="72" y2="162" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="72,156 67,165 77,165" fill="#0f172a" />
          <text x="72" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          <rect x="144" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="164" cy="150" r="5.5" fill="#0f172a" />
          <line x1="178" y1="178" x2="210" y2="178" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="216,178 207,173 207,183" fill="#0f172a" />
          <text x="196" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          <rect x="268" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="288" cy="150" r="5.5" fill="#0f172a" />
          <line x1="320" y1="194" x2="320" y2="162" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="320,156 315,165 325,165" fill="#0f172a" />
          <text x="320" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          <rect x="392" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="412" cy="150" r="5.5" fill="#0f172a" />
          <line x1="464" y1="178" x2="432" y2="178" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="426,178 435,173 435,183" fill="#0f172a" />
          <text x="444" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          <rect x="516" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="536" cy="150" r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="568" y1="162" x2="568" y2="194" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="568,200 563,191 573,191" fill="#0f172a" />
          <text x="568" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    case "tiu-34":
      return (
        <svg viewBox="0 0 640 245" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 34">
          <rect width="640" height="245" rx="12" fill="#ffffff" />
          <rect x="20" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="42" y="34" width="46" height="46" stroke="#0f172a" strokeWidth="2" />
          <line x1="52" y1="68" x2="78" y2="68" stroke="#0f172a" strokeWidth="2" />
          <text x="126" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="142" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="187" cy="57" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="173" y1="51" x2="201" y2="51" stroke="#0f172a" strokeWidth="2" />
          <line x1="173" y1="63" x2="201" y2="63" stroke="#0f172a" strokeWidth="2" />
          <text x="248" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="264" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="286" y="34" width="46" height="46" stroke="#0f172a" strokeWidth="2" />
          <line x1="296" y1="47" x2="322" y2="47" stroke="#0f172a" strokeWidth="2" />
          <line x1="296" y1="57" x2="322" y2="57" stroke="#0f172a" strokeWidth="2" />
          <line x1="296" y1="67" x2="322" y2="67" stroke="#0f172a" strokeWidth="2" />
          <text x="370" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="386" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="431" cy="57" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="417" y1="45" x2="445" y2="45" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="417" y1="53" x2="445" y2="53" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="417" y1="61" x2="445" y2="61" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="417" y1="69" x2="445" y2="69" stroke="#0f172a" strokeWidth="1.8" />
          <text x="492" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="508" y="14" width="90" height="86" rx="6" stroke="#93c5fd" strokeWidth="2" strokeDasharray="5 4" fill="#eff6ff" />
          <text x="553" y="68" textAnchor="middle" fontFamily="sans-serif" fontSize="30" fontWeight="800" fill="#0B4FA3">?</text>

          {/* Opt A */}
          <rect x="20" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="72" cy="175" r="24" stroke="#0f172a" strokeWidth="2" />
          <line x1="58" y1="161" x2="86" y2="161" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="58" y1="168" x2="86" y2="168" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="58" y1="175" x2="86" y2="175" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="58" y1="182" x2="86" y2="182" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="58" y1="189" x2="86" y2="189" stroke="#0f172a" strokeWidth="1.8" />
          <text x="72" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          {/* Opt B */}
          <rect x="144" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="173" y="152" width="46" height="46" stroke="#0f172a" strokeWidth="2" />
          <line x1="183" y1="161" x2="209" y2="161" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="183" y1="168" x2="209" y2="168" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="183" y1="175" x2="209" y2="175" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="183" y1="182" x2="209" y2="182" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="183" y1="189" x2="209" y2="189" stroke="#0f172a" strokeWidth="1.8" />
          <text x="196" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          {/* Opt C */}
          <rect x="268" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="297" y="152" width="46" height="46" stroke="#0f172a" strokeWidth="2" />
          <line x1="307" y1="163" x2="333" y2="163" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="307" y1="171" x2="333" y2="171" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="307" y1="179" x2="333" y2="179" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="307" y1="187" x2="333" y2="187" stroke="#0f172a" strokeWidth="1.8" />
          <text x="320" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          {/* Opt D */}
          <rect x="392" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <polygon points="444,148 471,175 444,202 417,175" stroke="#0f172a" strokeWidth="2" />
          <line x1="432" y1="163" x2="456" y2="163" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="430" y1="169" x2="458" y2="169" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="428" y1="175" x2="460" y2="175" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="430" y1="181" x2="458" y2="181" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="432" y1="187" x2="456" y2="187" stroke="#0f172a" strokeWidth="1.6" />
          <text x="444" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          {/* Opt E */}
          <rect x="516" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="545" y="152" width="46" height="46" stroke="#0f172a" strokeWidth="2" />
          <line x1="555" y1="160" x2="581" y2="160" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="555" y1="166" x2="581" y2="166" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="555" y1="172" x2="581" y2="172" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="555" y1="178" x2="581" y2="178" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="555" y1="184" x2="581" y2="184" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="555" y1="190" x2="581" y2="190" stroke="#0f172a" strokeWidth="1.7" />
          <text x="568" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    case "tiu-35":
      return (
        <svg viewBox="0 0 640 245" className="w-full h-auto block" fill="none" role="img" aria-label="Diagram Figural TIU 35">
          <rect width="640" height="245" rx="12" fill="#ffffff" />
          <rect x="20" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="38" cy="34" r="5.5" fill="#0f172a" />
          <line x1="42" y1="57" x2="88" y2="57" stroke="#0f172a" strokeWidth="2.5" />
          <text x="126" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="142" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="214" cy="34" r="5.5" fill="#0f172a" />
          <line x1="187" y1="34" x2="187" y2="80" stroke="#0f172a" strokeWidth="2.5" />
          <text x="248" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="264" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="336" cy="80" r="5.5" fill="#0f172a" />
          <line x1="286" y1="57" x2="332" y2="57" stroke="#0f172a" strokeWidth="2.5" />
          <text x="370" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="386" y="14" width="90" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="404" cy="80" r="5.5" fill="#0f172a" />
          <line x1="431" y1="34" x2="431" y2="80" stroke="#0f172a" strokeWidth="2.5" />
          <text x="492" y="62" textAnchor="middle" fontFamily="sans-serif" fontSize="18" fill="#0B4FA3">→</text>

          <rect x="508" y="14" width="90" height="86" rx="6" stroke="#93c5fd" strokeWidth="2" strokeDasharray="5 4" fill="#eff6ff" />
          <text x="553" y="68" textAnchor="middle" fontFamily="sans-serif" fontSize="30" fontWeight="800" fill="#0B4FA3">?</text>

          {/* Opt A */}
          <rect x="20" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="42" cy="152" r="5.5" fill="#0f172a" />
          <line x1="72" y1="152" x2="72" y2="198" stroke="#0f172a" strokeWidth="2.5" />
          <text x="72" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">A</text>

          {/* Opt B */}
          <rect x="144" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="226" cy="152" r="5.5" fill="#0f172a" />
          <line x1="173" y1="175" x2="219" y2="175" stroke="#0f172a" strokeWidth="2.5" />
          <text x="196" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">B</text>

          {/* Opt C */}
          <rect x="268" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="290" cy="198" r="5.5" fill="#0f172a" />
          <line x1="297" y1="175" x2="343" y2="175" stroke="#0f172a" strokeWidth="2.5" />
          <text x="320" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">C</text>

          {/* Opt D */}
          <rect x="392" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="474" cy="152" r="5.5" fill="#0f172a" />
          <line x1="444" y1="152" x2="444" y2="198" stroke="#0f172a" strokeWidth="2.5" />
          <text x="444" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">D</text>

          {/* Opt E */}
          <rect x="516" y="132" width="104" height="86" rx="6" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="538" cy="152" r="5.5" fill="#0f172a" />
          <line x1="545" y1="175" x2="591" y2="175" stroke="#0f172a" strokeWidth="2.5" />
          <text x="568" y="236" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">E</text>
        </svg>
      );

    default:
      return null;
  }
}

export function FiguralDiagram({
  imageUrl,
  questionNumber,
  compact = false,
}: FiguralDiagramProps) {
  if (!imageUrl) return null;

  const figuralId = extractFiguralId(imageUrl);
  const meta = figuralId ? FIGURAL_META[figuralId] : null;
  const inlineSvg = figuralId ? renderFiguralSvg(figuralId) : null;

  return (
    <div
      className={`mt-4 w-full rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden ${
        compact ? "max-w-2xl" : "max-w-3xl"
      }`}
    >
      {meta && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 text-xs">
          <span className="font-bold text-[#0B4FA3] uppercase tracking-wide">
            {meta.label}
          </span>
          <MathText
            text={meta.formula}
            className="text-slate-700 font-semibold"
          />
        </div>
      )}

      <div className={compact ? "p-3" : "p-4"}>
        {inlineSvg ? (
          <div className="w-full">{inlineSvg}</div>
        ) : (
          <img
            src={imageUrl}
            alt={`Ilustrasi soal ${questionNumber}`}
            className="w-full max-h-96 h-auto object-contain rounded-xl"
          />
        )}
      </div>
    </div>
  );
}
