"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Gauge,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { ThemeToggle } from "@/components/ThemeToggle";

const CONTROL_API_URL = process.env.NEXT_PUBLIC_CONTROL_API_URL ?? "";

const METRICS = [
  { label: "ROUTING OVERHEAD", value: "< 5 ms" },
  { label: "UPTIME SLA TARGET", value: "99.99%" },
  { label: "KEY VAULT SECURITY", value: "AES-256" },
  { label: "FAILOVER RECOVERY", value: "Instant" },
];

const FEATURES = [
  {
    icon: Layers,
    tag: "UNIFIED ENDPOINT",
    title: "One API for Every Major LLM",
    desc: "Connect Cloudflare Workers AI, Google Gemini, Grok (xAI), OpenRouter, and custom models behind a single OpenAI-compatible endpoint without rewriting client code.",
    wide: true,
  },
  {
    icon: KeyRound,
    tag: "MULTI-KEY POOLS",
    title: "Multiply Rate-Limit Headroom",
    desc: "Attach multiple API keys per provider, isolate production and staging traffic, and monitor per-key health in real time.",
    wide: false,
  },
  {
    icon: GitBranch,
    tag: "SMART BALANCING",
    title: "Dynamic Load Distribution",
    desc: "Route traffic intelligently using speed-based, least-loaded, weighted, or round-robin strategies.",
    wide: false,
  },
  {
    icon: ShieldCheck,
    tag: "HIGH AVAILABILITY",
    title: "Automatic Failover & Zero Dropped Requests",
    desc: "Instantly detect HTTP 429 rate limits, 5xx outages, or slow timeouts and reroute requests to the next healthy key or fallback provider.",
    wide: true,
  },
  {
    icon: Gauge,
    tag: "SPEED ROUTING",
    title: "Real-Time Latency Optimization",
    desc: "Continuous health and speed scoring ensures every request lands on the fastest healthy model endpoint.",
    wide: false,
  },
  {
    icon: Activity,
    tag: "LIVE OBSERVABILITY",
    title: "Real-Time Logs & Cost Insights",
    desc: "Stream live request activity with masked keys, response latency, failover hops, token usage, and cost estimates.",
    wide: false,
  },
];

export default function LandingPage() {
  const [hasSession, setHasSession] = useState(false);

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

      <div className="relative z-10 mx-auto max-w-6xl px-5 py-4 sm:px-8">
        {/* Sticky Floating Pill Navbar */}
        <header className="sticky top-4 z-50 mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 rounded-full border border-slate-200/90 bg-white/80 px-5 py-2.5 shadow-[0_10px_32px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-slate-700/60 dark:bg-[#0B0F1A]/80 dark:shadow-[0_12px_40px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.06)]">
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
              href="#features"
              className="hidden rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-50 sm:inline-block"
            >
              Capabilities
            </a>
            <a
              href="#how-it-works"
              className="hidden rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-50 sm:inline-block"
            >
              How It Works
            </a>

            <ThemeToggle />

            {hasSession ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:shadow-[0_0_24px_rgba(56,189,248,0.28)] dark:hover:bg-sky-300"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <a
                href="#login-actions"
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:shadow-[0_0_24px_rgba(56,189,248,0.28)] dark:hover:bg-sky-300"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </a>
            )}
          </nav>
        </header>

        {/* Centered Editorial Hero */}
        <section className="mx-auto max-w-4xl pt-16 pb-12 text-center sm:pt-20">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-3.5 py-1 font-mono text-[11px] font-medium text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-300">
            <span className="live-pulse-dot h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span>Predictable Latency • Multi-Key Pooling • Auto-Failover</span>
          </div>

          <h1 className="mt-6 font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 dark:text-slate-50 sm:text-6xl">
            One AI Gateway.{" "}
            <span className="bg-gradient-to-r from-sky-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-sky-400 dark:via-indigo-400 dark:to-violet-400">
              Zero Downtime.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
            Unify multiple LLM providers behind a single OpenAI-compatible
            endpoint. Eliminate 429 rate-limit bottlenecks, accelerate response
            times, and keep production AI apps online 24/7.
          </p>

          {/* OAuth Login Buttons */}
          <div
            id="login-actions"
            className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
          >
            <a
              href={githubLoginUrl}
              className="inline-flex items-center gap-2.5 rounded-xl border border-slate-300/90 bg-white/90 px-5 py-3 text-xs font-semibold text-slate-800 shadow-sm transition-all hover:border-sky-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121826]/90 dark:text-slate-100 dark:shadow-lg dark:hover:border-sky-400/50 dark:hover:bg-[#182033]"
            >
              <svg
                className="h-4 w-4 fill-current"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>Continue with GitHub</span>
            </a>

            <a
              href={googleLoginUrl}
              className="inline-flex items-center gap-2.5 rounded-xl border border-slate-300/90 bg-white/90 px-5 py-3 text-xs font-semibold text-slate-800 shadow-sm transition-all hover:border-sky-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121826]/90 dark:text-slate-100 dark:shadow-lg dark:hover:border-sky-400/50 dark:hover:bg-[#182033]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.55-5.17 3.55-8.89Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.06 1.16-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.11Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.11c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </a>
          </div>
        </section>

        {/* Performance & Routing Flow Showcase */}
        <section className="mx-auto max-w-5xl pb-12">
          <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 shadow-xl backdrop-blur-xl dark:border-slate-800/90 dark:bg-[#0D111C]/85 dark:shadow-2xl">
            <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-[#131928]/80">
                <div className="font-mono text-[10px] font-bold tracking-wider text-slate-500">
                  01 UNIFIED REQUEST
                </div>
                <div className="mt-1.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                  POST /v1/chat/completions
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Drop-in OpenAI-compatible SDK support
                </div>
              </div>

              <div className="rounded-xl border border-sky-500/35 bg-sky-50/90 p-4 dark:border-sky-400/40 dark:bg-sky-400/10 dark:shadow-[0_0_24px_rgba(56,189,248,0.12)]">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-sky-700 dark:text-sky-300">
                    02 KINETIX SMART ROUTER
                  </span>
                  <Zap className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                </div>
                <div className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-slate-50">
                  Sub-5ms Speed &amp; Health Selection
                </div>
                <div className="mt-1 font-mono text-[11px] text-sky-700 dark:text-sky-300">
                  Instant failover on 429 / 5xx / timeout
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 font-mono text-[11px] dark:border-slate-800 dark:bg-[#131928]/80">
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Fastest Healthy Model</span>
                  <span>~84 ms</span>
                </div>
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>Multi-Key Headroom</span>
                  <span className="text-emerald-700 dark:text-emerald-400">POOLED</span>
                </div>
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>Fallback Protection</span>
                  <span className="text-sky-700 dark:text-sky-400">ACTIVE</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Performance Metrics Strip */}
        <section className="mx-auto grid max-w-5xl grid-cols-2 gap-3 pb-16 sm:grid-cols-4">
          {METRICS.map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-slate-200/90 bg-white/80 p-4 text-center backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/75"
            >
              <div className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900 dark:text-slate-50">
                {m.value}
              </div>
              <div className="mt-1 font-mono text-[10px] font-semibold tracking-wider text-slate-500">
                {m.label}
              </div>
            </div>
          ))}
        </section>

        {/* Bento Feature Grid */}
        <section id="features" className="py-10">
          <div className="mb-8 text-center">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
              Built for Production AI Performance
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Every capability you need to eliminate rate limits, cut latency,
              and prevent outages.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className={`rounded-2xl border border-slate-200/90 bg-white/85 p-6 backdrop-blur-md transition-colors hover:border-sky-500/40 dark:border-slate-800/80 dark:bg-[#0D111C]/80 dark:hover:border-sky-400/35 ${
                    f.wide ? "md:col-span-2" : "md:col-span-2 lg:col-span-1"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 dark:border-sky-400/30 dark:bg-sky-400/10">
                      <Icon className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    </div>
                    <span className="font-mono text-[10px] font-bold tracking-wider text-slate-500">
                      {f.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3-Step Workflow */}
        <section id="how-it-works" className="py-12">
          <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/80 sm:p-8">
            <div className="flex items-center gap-2.5">
              <Zap className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-slate-900 dark:text-slate-50">
                How Kinetix Gate Works
              </h2>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-[#131928]/70">
                <div className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                  STEP 01
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Sign In &amp; Pool Your Keys
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Add multiple API keys per AI provider with encrypted storage
                  and per-key health monitoring.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-[#131928]/70">
                <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  STEP 02
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Pick Your Routing Strategy
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Balance traffic by fastest latency, least load, or weighted
                  priority with automatic 429 recovery.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-[#131928]/70">
                <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  STEP 03
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Monitor Live Performance
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Track real-time latency, failover hops, token usage, and
                  estimated spend from one console.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-500 dark:border-slate-800/70">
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
    </div>
  );
}
