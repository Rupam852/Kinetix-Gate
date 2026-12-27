"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { ThemeToggle } from "@/components/ThemeToggle";

const CONTROL_API_URL = process.env.NEXT_PUBLIC_CONTROL_API_URL ?? "";

const STRATEGIES = [
  {
    id: "speed",
    name: "Speed & Availability",
    desc: "Routes to lowest real-time latency",
    badge: "84 ms",
  },
  {
    id: "least",
    name: "Least-Loaded Pool",
    desc: "Balances by highest RPM headroom",
    badge: "98% free",
  },
  {
    id: "weighted",
    name: "Weighted Round-Robin",
    desc: "Custom traffic split across keys",
    badge: "40 / 40 / 20",
  },
] as const;

const WORKFLOW_STATES = [
  { label: "Request", state: "completed", detail: "POST /v1/chat/completions" },
  { label: "Primary Key", state: "error", detail: "HTTP 429 Rate Limit" },
  { label: "Failover Hop", state: "in-progress", detail: "Rotated in 4 ms" },
  { label: "Completed", state: "completed", detail: "200 OK • 1,842 tok" },
] as const;

export default function LandingPage() {
  const [hasSession, setHasSession] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<string>("speed");
  const [showSignInModal, setShowSignInModal] = useState(false);

  useEffect(() => {
    setHasSession(Boolean(localStorage.getItem("kinetix_session")));
  }, []);

  const githubLoginUrl = CONTROL_API_URL
    ? `${CONTROL_API_URL}/auth/github`
    : "#";
  const googleLoginUrl = CONTROL_API_URL
    ? `${CONTROL_API_URL}/auth/google`
    : "#";

  return (
    <div className="relative min-h-screen w-full">
      <AmbientBackground />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-4 sm:px-8">
        {/* Sticky Floating Pill Navbar */}
        <header className="sticky top-4 z-50 mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 rounded-full border border-slate-200/90 bg-white/85 px-5 py-2.5 shadow-[0_10px_32px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-slate-700/60 dark:bg-[#0B0F1A]/85 dark:shadow-[0_12px_40px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-500/40 bg-sky-500/10 dark:border-sky-400/40 dark:bg-sky-400/10">
              <KeyRound className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-base">
                Kinetix Gate
              </span>
              <span className="hidden rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-300 sm:inline-block">
                AI GATEWAY
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            <a
              href="#bento"
              className="hidden rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-50 sm:inline-block"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hidden rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-50 sm:inline-block"
            >
              Failover Flow
            </a>

            <ThemeToggle />

            {hasSession ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setShowSignInModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </nav>
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-4xl pt-14 pb-10 text-center sm:pt-20">
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 dark:text-slate-50 sm:text-6xl">
            One AI Gateway.{" "}
            <span className="bg-gradient-to-r from-sky-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-sky-400 dark:via-indigo-400 dark:to-violet-400">
              Zero Downtime.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
            Unify multiple LLM providers behind a single OpenAI-compatible
            endpoint. Pool keys, eliminate 429 rate limits, and stream real-time
            performance telemetry.
          </p>

          <div
            id="login-actions"
            className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
          >
            <a
              href={githubLoginUrl}
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl border border-slate-300/90 bg-white/95 px-5 py-3 text-xs font-semibold text-slate-800 shadow-sm transition-all hover:border-sky-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121826]/90 dark:text-slate-100 dark:shadow-lg dark:hover:border-sky-400/50 dark:hover:bg-[#182033]"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>Continue with GitHub</span>
            </a>

            <a
              href={googleLoginUrl}
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl border border-slate-300/90 bg-white/95 px-5 py-3 text-xs font-semibold text-slate-800 shadow-sm transition-all hover:border-sky-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121826]/90 dark:text-slate-100 dark:shadow-lg dark:hover:border-sky-400/50 dark:hover:bg-[#182033]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.55-5.17 3.55-8.89Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.06 1.16-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.11Z" />
                <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.11c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              <span>Continue with Google</span>
            </a>
          </div>
        </section>

        {/* Product-Led Bento Grid with Embedded Mini-UI Previews */}
        <section id="bento" className="py-10">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Bento 1 (Wide): Unified OpenAI-Compatible Endpoint + Live Model Pills */}
            <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 lg:col-span-7">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-sky-700 dark:text-sky-400">
                  <Layers className="h-3.5 w-3.5" />
                  UNIFIED AGGREGATION
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                  OPENAI COMPATIBLE
                </span>
              </div>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50">
                One Endpoint for Every Model
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Route requests seamlessly across providers with zero SDK
                rewrites.
              </p>

              {/* Mini-UI Preview: Endpoint & Provider Pills */}
              <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-[#131928]/80">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5 dark:border-slate-800">
                  <span className="font-mono text-[11px] font-medium text-slate-800 dark:text-slate-200">
                    POST /v1/chat/completions
                  </span>
                  <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                    &lt; 5ms overhead
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px]">
                  {[
                    { name: "gemini-2.5-pro", lat: "94ms" },
                    { name: "llama-3.3-70b", lat: "81ms" },
                    { name: "grok-3-fast", lat: "156ms" },
                    { name: "claude-3.7-sonnet", lat: "178ms" },
                  ].map((m) => (
                    <span
                      key={m.name}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700 dark:border-slate-700/70 dark:bg-[#0D111C] dark:text-slate-300"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>{m.name}</span>
                      <span className="text-sky-600 dark:text-sky-400">
                        {m.lat}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Bento 2: Multi-Key Pool Mini-UI */}
            <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-indigo-700 dark:text-indigo-400">
                  <KeyRound className="h-3.5 w-3.5" />
                  MULTI-KEY POOL
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  AES-256 VAULT
                </span>
              </div>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50">
                Multiply Rate-Limit Headroom
              </h2>

              {/* Mini-UI Preview: Key Health List */}
              <div className="mt-4 space-y-2">
                {[
                  {
                    label: "prod-primary-01",
                    pct: 42,
                    status: "HEALTHY",
                    tone: "emerald",
                  },
                  {
                    label: "prod-burst-02",
                    pct: 18,
                    status: "HEALTHY",
                    tone: "emerald",
                  },
                  {
                    label: "fallback-pool-03",
                    pct: 99,
                    status: "COOLDOWN",
                    tone: "amber",
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 dark:border-slate-800 dark:bg-[#131928]/80"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {k.label}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                          k.tone === "emerald"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {k.status}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          k.tone === "emerald" ? "bg-sky-500" : "bg-amber-500"
                        }`}
                        style={{ width: `${k.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bento 3: Interactive Routing Strategy Switcher */}
            <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-sky-700 dark:text-sky-400">
                  <GitBranch className="h-3.5 w-3.5" />
                  DYNAMIC BALANCING
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  INTERACTIVE
                </span>
              </div>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50">
                Choose How Traffic Routes
              </h2>

              <div className="mt-4 space-y-2">
                {STRATEGIES.map((s) => {
                  const active = selectedStrategy === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedStrategy(s.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? "border-sky-500/50 bg-sky-50/90 dark:border-sky-400/50 dark:bg-sky-400/12"
                          : "border-slate-200/80 bg-slate-50/80 hover:border-slate-300 dark:border-slate-800 dark:bg-[#131928]/70 dark:hover:border-slate-700"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {s.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {s.desc}
                        </div>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                        {s.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bento 4 (Wide): Workflow Clarity & Live Telemetry Receipt */}
            <div
              id="workflow"
              className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 lg:col-span-7"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  AUTOMATIC FAILOVER &amp; TELEMETRY
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500">
                  <Activity className="h-3 w-3 text-sky-500" />
                  LIVE RECEIPT
                </span>
              </div>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50">
                Zero Dropped Requests on 429 or 5xx
              </h2>

              {/* Mini-UI Preview: Real Workflow States */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {WORKFLOW_STATES.map((step) => (
                  <div
                    key={step.label}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3 dark:border-slate-800 dark:bg-[#131928]/80"
                  >
                    <div className="flex items-center gap-1.5">
                      {step.state === "completed" && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {step.state === "error" && (
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                      )}
                      {step.state === "in-progress" && (
                        <Zap className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                      )}
                      <span className="font-mono text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
                        {step.label}
                      </span>
                    </div>
                    <div className="mt-1.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {step.detail}
                    </div>
                  </div>
                ))}
              </div>

              {/* Compact Telemetry Receipt Strip */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/90 px-4 py-2.5 font-mono text-[11px] dark:border-slate-800 dark:bg-[#131928]/80">
                <span className="text-slate-600 dark:text-slate-400">
                  Key: <strong className="text-slate-900 dark:text-slate-200">gm_••••9a4f</strong>
                </span>
                <span className="text-amber-700 dark:text-amber-400">
                  Hops: 1 (429 → 200)
                </span>
                <span className="text-sky-700 dark:text-sky-400">
                  Latency: 94 ms
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Cost: $0.0024
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-500 dark:border-slate-800/70">
          <span>© 2026 Kinetix Gate • AI API Router &amp; Gateway</span>
          <div className="flex items-center gap-5">
            <Link
              href="/privacy"
              className="hover:text-slate-800 dark:hover:text-slate-300"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="hover:text-slate-800 dark:hover:text-slate-300"
            >
              Terms of Service
            </Link>
          </div>
        </footer>
      </div>

      {/* Sign In Modal */}
      {showSignInModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signin-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/70"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0D111C]">
            <div className="flex items-center justify-between">
              <h2
                id="signin-modal-title"
                className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Sign in to Kinetix Gate
              </h2>
              <button
                type="button"
                onClick={() => setShowSignInModal(false)}
                aria-label="Close sign in dialog"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Continue with GitHub or Google. Accounts with the same email are
              automatically linked.
            </p>

            <div className="mt-5 space-y-3">
              <a
                href={githubLoginUrl}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-500/50 hover:bg-white dark:border-slate-700 dark:bg-[#131928] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#182033]"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span>Continue with GitHub</span>
              </a>

              <a
                href={googleLoginUrl}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-500/50 hover:bg-white dark:border-slate-700 dark:bg-[#131928] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#182033]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.55-5.17 3.55-8.89Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.06 1.16-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.11Z" />
                  <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.11c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Continue with Google</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
