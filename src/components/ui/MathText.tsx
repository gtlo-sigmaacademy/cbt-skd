// src/components/ui/MathText.tsx
"use client";

import React, { useEffect, useRef } from "react";

declare global {
  interface Window {
    MathJax?: {
      typesetPromise?: (elements?: HTMLElement[]) => Promise<void>;
      typesetClear?: (elements?: HTMLElement[]) => void;
      startup?: {
        promise?: Promise<void>;
      };
    };
  }
}

interface MathTextProps {
  text: string;
  className?: string;
  as?: "span" | "div" | "p";
}

/**
 * Merender teks yang mengandung ekspresi LaTeX ($...$, $$...$$, \(...\), \[...\])
 * menggunakan MathJax 3 (tex-svg) secara otomatis setiap kali konten berubah.
 */
export function MathText({ text, className = "", as = "span" }: MathTextProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let retries = 0;

    const runTypeset = () => {
      if (cancelled || !ref.current) return;
      const mj = window.MathJax;
      if (mj && typeof mj.typesetPromise === "function") {
        // Setel ulang teks asli agar MathJax merender ulang secara bersih saat soal berpindah
        ref.current.textContent = text;
        if (typeof mj.typesetClear === "function") {
          mj.typesetClear([ref.current]);
        }
        mj.typesetPromise([ref.current]).catch(() => {
          // Abaikan error transien saat navigasi cepat
        });
      } else if (retries < 25) {
        retries += 1;
        setTimeout(runTypeset, 160);
      }
    };

    runTypeset();

    return () => {
      cancelled = true;
    };
  }, [text]);

  const Tag = as;
  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={`mathjax-content ${className}`}
    >
      {text}
    </Tag>
  );
}
