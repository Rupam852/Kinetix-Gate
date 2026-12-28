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
      <rect width="64" height="64" rx="16" fill="#0F172A" />
      <path
        d="M32 12L49 26L32 40L15 26L32 12Z"
        fill="#4F46E5"
        fillOpacity="0.9"
      />
      <path
        d="M32 24L49 38L32 52L15 38L32 24Z"
        stroke="#38BDF8"
        strokeWidth="3.2"
        fill="#0F172A"
        fillOpacity="0.55"
      />
      <circle cx="32" cy="32" r="3.5" fill="#F8FAFC" />
    </svg>
  );
}
