"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Cpu,
  Gauge,
  GitBranch,
  KeyRound,
  Layers,
  Pause,
  Play,
  ShieldCheck,
} from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";

const CONTROL_API_URL = process.env.NEXT_PUBLIC_CONTROL_API_URL ?? "";
const GATEWAY_URL =
  process.env.NEXT_PUBLIC_GATEWAY_URL ?? "https://your-gateway.workers.dev/v1";

const FEATURES = [
  {
    icon: Layers,
    title: "Unified Provider Aggregation",
    desc: "Single OpenAI-compatible endpoint across Cloudflare Workers AI, Google Gemini, Grok (xAI), OpenRouter, and custom backends.",
  },
  {
    icon: KeyRound,
    title: "Multi-Key Pool per Provider",
    desc: "Attach multiple encrypted AES-256-GCM API keys per provider to multiply rate-limit headroom and isolate environments.",
  },
  {
    icon: GitBranch,
    title: "Dynamic Load Balancing",
    desc: "Distribute traffic intelligently using speed-availability, least-loaded, weighted, or round-robin strategies.",
  },
  {
    icon: ShieldCheck,
    title: "Automatic Failover & Retries",
    desc: "Intercept HTTP 429 rate limits, 5xx errors, and timeouts at the edge and reroute in milliseconds with zero dropped requests.",
  },
  {
    icon: Gauge,
    title: "Speed & Availability Routing",
    desc: "Background Cron probes continuously score provider latency in Redis so every request hits the fastest healthy endpoint.",
  },
  {
    icon: Activity,
    title: "Live Telemetry & Cost Logs",
    desc: "Non-blocking Queue logging to Cloudflare D1 with real-time SSE streaming of masked keys, failover hops, tokens, and cost.",
  },
];

export default function LandingPage() {
  const [motionPaused, setMotionPaused] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  React.useEffect(() => {
    setHasSession(Boolean(localStorage.getItem("kinetix_session")));
  }, []);

  const githubLoginUrl = CONTROL_API_URL
    ? `${CONTROL_API_URL}/auth/github`
    : "#";
  const googleLoginUrl = CONTROL_API_URL
    ? `${CONTROL_API_URL}/auth/google`
    : "#";

  return (
    <div
      className={`relative min-h-screen w-full ${
        motionPaused ? "motion-paused" : ""
      }`}
    >
      <AmbientBackground />

      <div className="relative z-10 mx-auto max-w-6xl px-5 py-6 sm:px-8">
        {/* Top Navbar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/70 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-400/10 shadow-[0_0_20px_rgba(56,189,248,0.18)]">
              <KeyRound className="h-4 w-4 text-sky-400" />
            </div>
            <div>
              <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-slate-50">
                Kinetix Gate
              </span>
              <span className="ml-2 rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                OPEN SOURCE
              </span>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMotionPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D111C]/90 px-3 py-2 font-mono text-[11px] text-slate-300 hover:border-slate-700"
            >
              {motionPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-sky-400" />
                  <span>Play Motion</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-slate-400" />
                  <span>Pause Motion</span>
                </>
              )}
            </button>

            <a
              href="#features"
              className="px-2 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-50"
            >
              Features
            </a>
            <a
              href="#architecture"
              className="px-2 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-50"
            >
              Architecture
            </a>
            {hasSession ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.25)] transition-colors hover:bg-sky-300"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <a
                href="#login-actions"
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.25)] transition-colors hover:bg-sky-300"
              >
                <span>Sign In</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            )}
          </nav>
        </header>

        {/* Hero Section */}
        <section className="grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-medium text-emerald-300">
              <span className="live-pulse-dot h-2 w-2 rounded-full bg-emerald-400" />
              <span>Multi-Worker Edge + Multi-Render Failover</span>
            </div>

            <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.1] tracking-tight text-slate-50 sm:text-5xl">
              Zero-Downtime AI API Router &amp;{" "}
              <span className="bg-gradient-to-r from-sky-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent">
                Multi-Key Gateway
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-400">
              Aggregate Cloudflare Workers AI, Google Gemini, Grok (xAI), and
              OpenRouter behind one OpenAI-compatible endpoint. Multiply rate
              limits, auto-recover from 429s, and stream live telemetry.
            </p>

            {/* OAuth Login CTAs */}
            <div id="login-actions" className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={githubLoginUrl}
                className="inline-flex items-center gap-2.5 rounded-xl border border-slate-700 bg-[#121826] px-4 py-3 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-[#182033]"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span>Continue with GitHub</span>
              </a>

              <a
                href={googleLoginUrl}
                className="inline-flex items-center gap-2.5 rounded-xl border border-slate-700 bg-[#121826] px-4 py-3 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-[#182033]"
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

          {/* Right Code Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800/90 bg-[#0D111C]/90 p-5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <span className="font-mono text-[11px] font-semibold text-sky-400">
                  drop-in-openai-sdk.ts
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                  0ms FAILOVER
                </span>
              </div>
              <pre className="mt-4 overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-300">
{`import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${GATEWAY_URL}",
  apiKey: process.env.KINETIX_VIRTUAL_KEY,
});

const res = await client.chat.completions.create({
  model: "auto/fastest",
  messages: [{ role: "user", content: "Hello!" }],
});`}
              </pre>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-12">
          <div className="mb-8">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-50">
              Built for Zero-Downtime AI Production
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Everything you need to pool keys, eliminate 429s, and route across
              models.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-800/80 bg-[#0D111C]/80 p-5 backdrop-blur-md transition-colors hover:border-sky-400/35"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-400/10">
                    <Icon className="h-4 w-4 text-sky-400" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-slate-100">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Architecture Strip */}
        <section
          id="architecture"
          className="my-8 rounded-2xl border border-slate-800/80 bg-[#0D111C]/80 p-6 backdrop-blur-md"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <Cpu className="h-5 w-5 text-sky-400" />
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-50">
                  100% Open-Source Hybrid Edge Architecture
                </h2>
                <p className="text-xs text-slate-400">
                  3 Cloudflare Workers + Dual Upstash Redis + Cloudflare D1 +
                  Multi-Render Fallback Nodes
                </p>
              </div>
            </div>
            <a
              href="#login-actions"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-400/10 px-4 py-2 font-mono text-xs font-semibold text-sky-300 hover:bg-sky-400/20"
            >
              <span>Sign In to Access</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/70 pt-6 text-xs text-slate-500">
          <span>© 2026 Kinetix Gate • Open-Source AI API Router</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-slate-300">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-slate-300">
              Terms of Service
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
