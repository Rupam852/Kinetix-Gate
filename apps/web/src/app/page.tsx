"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Gauge,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  X,
} from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { KinetixLogo } from "@/components/KinetixLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WorkflowVisualizer } from "@/components/WorkflowVisualizer";

const CONTROL_API_URL = process.env.NEXT_PUBLIC_CONTROL_API_URL ?? "";

const SAAS_CARDS = [
  {
    icon: Layers,
    title: "Unified Provider Aggregation",
    desc: "Connect Cloudflare Workers AI, Google Gemini, Grok (xAI), OpenRouter, and custom models behind one OpenAI-compatible endpoint.",
  },
  {
    icon: KeyRound,
    title: "Multi-Key Pool per Provider",
    desc: "Attach multiple encrypted API keys per provider to multiply rate-limit headroom, isolate environments, and track per-key health.",
  },
  {
    icon: GitBranch,
    title: "Dynamic Load Balancing",
    desc: "Distribute traffic intelligently across keys and providers using speed-based, least-loaded, weighted, or round-robin strategies.",
  },
  {
    icon: ShieldCheck,
    title: "Automatic Failover & Retries",
    desc: "Instantly detect HTTP 429 rate limits, 5xx errors, or timeouts and reroute requests to the next healthy key or fallback provider.",
  },
  {
    icon: Gauge,
    title: "Speed & Availability Routing",
    desc: "Real-time latency and uptime scoring automatically routes each request to the fastest healthy model endpoint.",
  },
  {
    icon: Activity,
    title: "Live Activity & Cost Insights",
    desc: "Monitor real-time request logs with provider routes, masked keys, latency, token usage, failover hops, and cost estimates.",
  },
];

const SUPPORTED_PROVIDERS = [
  "Google Gemini",
  "Cloudflare Workers AI",
  "Grok (xAI)",
  "OpenRouter",
  "Custom OpenAI Endpoints",
];

const FAQS = [
  {
    q: "Do I need to rewrite my existing OpenAI SDK code?",
    a: "No. Kinetix Gate exposes a drop-in OpenAI-compatible /v1/chat/completions endpoint. Simply point your baseURL to your gateway and keep your existing client code.",
  },
  {
    q: "How are my provider API keys secured?",
    a: "Every provider API key is encrypted at rest using AES-256-GCM before storage, and only masked previews (such as AIza••••9a4f) are ever shown in logs or dashboards.",
  },
  {
    q: "What happens when a provider hits a 429 rate limit or 5xx error?",
    a: "Kinetix Gate immediately places that key in a temporary cooldown, rotates to the next healthy key in your pool, or fails over to your fallback provider without dropping the request.",
  },
  {
    q: "Can I attach multiple API keys for the same provider?",
    a: "Yes. You can pool multiple keys per provider, assign custom weights, separate PROD and STAGING environments, and track per-key RPM headroom in real time.",
  },
];

export default function LandingPage() {
  const [hasSession, setHasSession] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [copiedSupport, setCopiedSupport] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [authError, setAuthError] = useState<string | null>(null);

  const supportEmail =
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "rupambairagya08@gmail.com";

  const copySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText(supportEmail);
      setCopiedSupport(true);
      setTimeout(() => setCopiedSupport(false), 1800);
    } catch {}
  };

  useEffect(() => {
    setHasSession(Boolean(localStorage.getItem("kinetix_session")));
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth_error") === "access_denied") {
      setAuthError(
        "Access denied: this instance is restricted to authorized owner accounts only."
      );
      window.history.replaceState({}, "", "/");
    }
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
        {/* Sticky Floating Rounded-Square Navbar */}
        <header className="sticky top-3 z-50 mx-auto flex max-w-5xl items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white/85 px-3.5 py-2.5 shadow-[0_10px_32px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-slate-700/60 dark:bg-[#0B0F1A]/85 dark:shadow-[0_12px_40px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.06)] sm:top-4 sm:gap-4 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <KinetixLogo className="h-8 w-8 shrink-0 rounded-xl shadow-xs" />
            <span className="truncate font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-base">
              Kinetix Gate
            </span>
          </div>

          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("features")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="hidden rounded-xl px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-50 sm:inline-block"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("how-it-works")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="hidden rounded-xl px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-50 sm:inline-block"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("faq")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="hidden rounded-xl px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-50 sm:inline-block"
            >
              FAQ
            </button>

            <a
              href={process.env.NEXT_PUBLIC_GITHUB_PROFILE_URL ?? "https://github.com/Rupam852"}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Profile"
              title="GitHub Profile"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-300/80 bg-white/80 text-slate-700 transition-colors hover:border-sky-500/50 hover:text-sky-600 dark:border-slate-700/80 dark:bg-[#121826]/85 dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
            </a>

            <ThemeToggle />

            {hasSession ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setShowSignInModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </nav>
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-4xl pt-12 pb-10 text-center sm:pt-20 lg:pt-24">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-[1.1] tracking-tight text-slate-900 dark:text-slate-50 sm:text-5xl lg:text-6xl">
            One AI Gateway.{" "}
            <span className="bg-gradient-to-r from-sky-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-sky-400 dark:via-indigo-400 dark:to-violet-400">
              Zero Downtime.
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:mt-5 sm:text-lg">
            Unify multiple LLM providers behind a single OpenAI-compatible
            endpoint. Eliminate 429 rate-limit bottlenecks, accelerate response
            times, and keep your AI apps online 24/7.
          </p>

          <div
            id="login-actions"
            className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-3.5"
          >
            <a
              href={githubLoginUrl}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300/90 bg-white/95 px-5 py-3 text-xs font-semibold text-slate-800 shadow-sm transition-all hover:border-sky-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121826]/90 dark:text-slate-100 dark:shadow-lg dark:hover:border-sky-400/50 dark:hover:bg-[#182033] sm:w-auto"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>Continue with GitHub</span>
            </a>

            <a
              href={googleLoginUrl}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300/90 bg-white/95 px-5 py-3 text-xs font-semibold text-slate-800 shadow-sm transition-all hover:border-sky-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121826]/90 dark:text-slate-100 dark:shadow-lg dark:hover:border-sky-400/50 dark:hover:bg-[#182033] sm:w-auto"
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

          {authError && (
            <div className="mx-auto mt-4 max-w-md rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <p className="mx-auto mt-3.5 max-w-lg font-mono text-[11px] text-slate-500 dark:text-slate-400">
            Note: This live instance is for private owner use only — public
            logins are disabled. Developers can clone or fork the open-source
            repo to self-host their own gateway.
          </p>

          {/* Supported Providers Strip */}
          <div className="mt-12">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Works seamlessly with leading AI providers
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {SUPPORTED_PROVIDERS.map((name) => (
                <span
                  key={name}
                  className="rounded-xl border border-slate-200/90 bg-white/80 px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0D111C]/80 dark:text-slate-300"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Clean SaaS Feature Cards */}
        <section id="features" className="py-12">
          <div className="mb-10 text-center">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
              Everything You Need to Scale AI Inference
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Built for developers and teams who want predictable latency and
              effortless multi-key management.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SAAS_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="group rounded-2xl border border-slate-200/90 bg-white/85 p-6 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-sky-500/40 hover:shadow-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 dark:hover:border-sky-400/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 dark:border-sky-400/30 dark:bg-sky-400/10">
                    <Icon className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                  </div>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {card.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Animated Workflow Visualizer */}
        <section id="how-it-works" className="py-10">
          <WorkflowVisualizer />
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="mx-auto max-w-3xl py-12">
          <div className="mb-8 text-center">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-900 dark:text-slate-50">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Quick answers on integration, security, and failover behavior.
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-slate-200/90 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-sky-600 dark:text-sky-400" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-200/70 px-5 pt-3 pb-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800/70 dark:text-slate-400">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Upgraded Bottom Footer */}
        <footer className="mt-10 rounded-2xl border border-slate-200/90 bg-white/85 p-6 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <KinetixLogo className="h-9 w-9 rounded-xl shadow-xs" />
              <div>
                <div className="font-[family-name:var(--font-display)] text-sm font-bold text-slate-900 dark:text-slate-50">
                  Kinetix Gate
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Zero-downtime AI API Router &amp; Multi-Key Gateway
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400">
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("features")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="rounded-lg px-2 py-1 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("how-it-works")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="rounded-lg px-2 py-1 hover:text-slate-900 dark:hover:text-slate-100"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("faq")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="rounded-lg px-2 py-1 hover:text-slate-900 dark:hover:text-slate-100"
              >
                FAQ
              </button>
              <Link
                href="/privacy"
                className="rounded-lg px-2 py-1 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Privacy
              </Link>
              <Link
                href="/terms"
                className="rounded-lg px-2 py-1 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Terms
              </Link>
              <button
                type="button"
                onClick={() => setShowSupportModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-500/50 hover:text-sky-600 dark:border-slate-700 dark:bg-[#131928] dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Support</span>
              </button>
              {hasSession ? (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                >
                  <span>Open App</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSignInModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                >
                  <span>Open App</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-slate-200/70 pt-4 text-center text-[11px] text-slate-500 dark:border-slate-800/70 sm:text-left">
            © 2026 Kinetix Gate. Built for predictable, resilient AI inference.
          </div>
        </footer>
      </div>

      {/* Support Email Popup Modal */}
      {showSupportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/70"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0D111C]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                <h2
                  id="support-modal-title"
                  className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50"
                >
                  Contact Support
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                aria-label="Close support dialog"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Need help with Kinetix Gate, API pools, or OAuth access? Reach
              out directly via email:
            </p>

            <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#131928]">
              <span className="truncate font-mono text-xs font-medium text-slate-800 dark:text-slate-200">
                {supportEmail}
              </span>
              <button
                type="button"
                onClick={copySupportEmail}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-200/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copiedSupport ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <a
              href={`mailto:${supportEmail}`}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Open Mail App</span>
            </a>
          </div>
        </div>
      )}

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
              Private instance: only authorized owner emails can sign in.
              Self-host via GitHub to run your own gateway.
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
