import React from "react";

interface KinetixLogoProps {
  className?: string;
}

export function KinetixLogo({ className = "h-8 w-8" }: KinetixLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#0B1120" />
      <path
        d="M9 10L15 16L9 22"
        stroke="#38BDF8"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 10L22.5 16L16.5 22"
        stroke="#818CF8"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
