"use client";

import React from "react";

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07090E]"
    >
      {/* Architectural subtle grid */}
      <div className="kinetix-grid-bg absolute inset-0 opacity-90" />

      {/* GPU-composited drifting radial orbs (positioned below top header for sharp text contrast) */}
      <div
        className="ambient-orb-a absolute top-[22%] left-[18%] h-[520px] w-[520px] rounded-full blur-[140px]"
        style={{
          background:
            "radial-gradient(circle, rgba(56, 189, 248, 0.75) 0%, rgba(56, 189, 248, 0) 70%)",
        }}
      />
      <div
        className="ambient-orb-b absolute top-[12%] right-[6%] h-[500px] w-[500px] rounded-full blur-[150px]"
        style={{
          background:
            "radial-gradient(circle, rgba(129, 140, 248, 0.75) 0%, rgba(129, 140, 248, 0) 70%)",
        }}
      />
      <div
        className="ambient-orb-c absolute bottom-[-12%] left-[42%] h-[540px] w-[540px] rounded-full blur-[150px]"
        style={{
          background:
            "radial-gradient(circle, rgba(139, 92, 246, 0.65) 0%, rgba(139, 92, 246, 0) 70%)",
        }}
      />

      {/* Subtle top vignette to keep header typography crisp */}
      <div
        className="absolute inset-x-0 top-0 h-40"
        style={{
          background:
            "linear-gradient(180deg, rgba(7, 9, 14, 0.85) 0%, rgba(7, 9, 14, 0) 100%)",
        }}
      />
    </div>
  );
}
