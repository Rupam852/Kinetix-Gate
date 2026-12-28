"use client";

import React from "react";

interface KinetixLogoProps {
  className?: string;
}

export function KinetixLogo({ className = "h-8 w-8" }: KinetixLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 7L54 24.5L32 42L10 24.5L32 7Z"
        fill="#4F46E5"
        fillOpacity="0.9"
      />
      <path
        d="M32 22L54 39.5L32 57L10 39.5L32 22Z"
        className="fill-white/75 stroke-sky-600 dark:fill-[#0F172A]/75 dark:stroke-[#38BDF8]"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle
        cx="32"
        cy="32"
        r="4"
        className="fill-slate-900 dark:fill-slate-50"
      />
    </svg>
  );
}
