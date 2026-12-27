"use client";

import React from "react";

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f4f6fa] transition-colors duration-200 dark:bg-[#030712]"
    >
      {/* Subtle Material Grid */}
      <div className="kinetix-grid-bg absolute inset-0 opacity-90" />

      {/* Neo-style soft indigo, purple & sky mesh orbs */}
      <div
        className="ambient-orb-a absolute top-[-15%] left-[-10%] h-[55%] w-[55%] rounded-full blur-[140px]"
        style={{
          background:
            "radial-gradient(circle, rgba(99, 102, 241, 0.14) 0%, rgba(99, 102, 241, 0) 70%)",
        }}
      />
      <div
        className="ambient-orb-b absolute bottom-[-5%] right-[-5%] h-[500px] w-[50%] rounded-full blur-[160px]"
        style={{
          background:
            "radial-gradient(circle, rgba(147, 51, 234, 0.11) 0%, rgba(147, 51, 234, 0) 70%)",
        }}
      />
      <div
        className="ambient-orb-c absolute top-[40%] left-[35%] h-[360px] w-[360px] rounded-full blur-[110px]"
        style={{
          background:
            "radial-gradient(circle, rgba(56, 189, 248, 0.09) 0%, rgba(56, 189, 248, 0) 70%)",
        }}
      />

      {/* Radial vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_60%_at_50%_0%,transparent_55%,#f4f6fa_100%)] dark:bg-[radial-gradient(ellipse_85%_60%_at_50%_0%,transparent_55%,#030712_100%)]" />
    </div>
  );
}
