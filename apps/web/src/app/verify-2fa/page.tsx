"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { KinetixLogo } from "@/components/KinetixLogo";

const CONTROL_API_URL = process.env.NEXT_PUBLIC_CONTROL_API_URL ?? "";

export default function Verify2FAPage() {
  const [pendingToken, setPendingToken] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (!token) {
      window.location.replace("/");
      return;
    }
    setPendingToken(token);
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingToken || !CONTROL_API_URL) return;
    setVerifying(true);
    setError(null);
    try {
      const res = await fetch(`${CONTROL_API_URL}/auth/2fa/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${pendingToken}`,
        },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error ?? "Invalid 6-digit code");
        return;
      }
      localStorage.setItem("kinetix_session", data.token);
      window.location.replace("/dashboard");
    } catch {
      setError("Network error while verifying 2FA code");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center p-4">
      <AmbientBackground />
      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-slate-200/90 bg-white/90 p-6 shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-[#0D111C]/90">
        <div className="flex items-center gap-3">
          <KinetixLogo className="h-9 w-9 rounded-xl" />
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50">
              Two-Step Verification
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter your 6-digit Google Authenticator code
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="totp-code"
              className="block font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-400"
            >
              AUTHENTICATOR CODE
            </label>
            <input
              id="totp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.35em] text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#131928] dark:text-slate-50 dark:focus:border-sky-400"
              required
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={verifying || code.length !== 6}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-60 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{verifying ? "Verifying..." : "Verify & Open Dashboard"}</span>
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link
            href="/"
            className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          >
            Cancel and return home
          </Link>
        </div>
      </div>
    </div>
  );
}
