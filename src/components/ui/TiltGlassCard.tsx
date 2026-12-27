// src/components/ui/TiltGlassCard.tsx
"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";

interface TiltGlassCardProps {
  children: React.ReactNode;
  className?: string;
  disableTilt?: boolean;
}

/**
 * Kartu Liquid Glass 3D dengan efek subtle 3D tilt & kilau cahaya spekular mengikuti kursor.
 * Khusus area soal CBT, gunakan prop disableTilt={true} atau kelas .glass-exam-panel.
 */
export function TiltGlassCard({
  children,
  className = "",
  disableTilt = false,
}: TiltGlassCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disableTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotY = (px - 0.5) * 7; // subtle max ±3.5 deg
    const rotX = (0.5 - py) * 7;

    setRotate({ x: rotX, y: rotY });
    setGlare({ x: px * 100, y: py * 100, opacity: 0.45 });
  };

  const handleMouseLeave = () => {
    if (disableTilt) return;
    setRotate({ x: 0, y: 0 });
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{
        rotateX: rotate.x,
        rotateY: rotate.y,
      }}
      transition={{ type: "spring", stiffness: 260, damping: 24, mass: 0.6 }}
      style={{ transformStyle: "preserve-3d", perspective: 900 }}
      className={`glass-panel relative overflow-hidden rounded-2xl transition-shadow duration-300 hover:shadow-glass-lg ${className}`}
    >
      {!disableTilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(circle 240px at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.55), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
