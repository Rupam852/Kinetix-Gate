"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Code2,
  GitBranch,
  KeyRound,
  RotateCcw,
} from "lucide-react";

const FLOW_STEPS = [
  {
    id: 0,
    tag: "01 CREATE KEY",
    title: "Generate Virtual Key",
    subtitle: "kg_live_••••9a4f",
    desc: "User creates a scoped API key inside Kinetix Gate.",
    icon: KeyRound,
  },
  {
    id: 1,
    tag: "02 INTEGRATE",
    title: "Call from Any App",
    subtitle: "POST /v1/chat/completions",
    desc: "Your app sends standard OpenAI-compatible requests.",
    icon: Code2,
  },
  {
    id: 2,
    tag: "03 ROUTE & RECOVER",
    title: "Smart Pool Routing",
    subtitle: "429? Auto-rotate < 5ms",
    desc: "Picks fastest healthy key & fails over automatically.",
    icon: GitBranch,
  },
  {
    id: 3,
    tag: "04 DELIVERED",
    title: "200 OK Response",
    subtitle: "84 ms • 0 dropped",
    desc: "Response returns cleanly with live usage & cost logs.",
    icon: CheckCircle2,
  },
] as const;

export function WorkflowVisualizer() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      setActiveStep(3);
      return;
    }
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % FLOW_STEPS.length);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white/85 p-6 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
            <span className="live-pulse-dot h-2 w-2 rounded-full bg-sky-500 dark:bg-sky-400" />
            <span>Interactive Request Lifecycle</span>
          </div>
          <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-xl font-bold text-slate-900 dark:text-slate-50">
            See How Every Request Succeeds
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setActiveStep(0)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-sky-500/40 hover:text-sky-700 dark:border-slate-800 dark:bg-[#131928] dark:text-slate-300 dark:hover:border-sky-400/40 dark:hover:text-sky-300"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Replay Flow</span>
        </button>
      </div>

      {/* Animated Progress Bar */}
      <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-500 transition-all duration-500 ease-out"
          style={{ width: `${((activeStep + 1) / FLOW_STEPS.length) * 100}%` }}
        />
      </div>

      {/* 4-Step Animated Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {FLOW_STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isCurrent = activeStep === idx;
          const isPassed = activeStep > idx;

          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveStep(idx)}
              className={`rounded-xl border p-4 text-left transition-all duration-300 ${
                isCurrent
                  ? "scale-[1.01] border-sky-500/60 bg-sky-50/90 shadow-md dark:border-sky-400/60 dark:bg-sky-400/12 dark:shadow-[0_0_24px_rgba(56,189,248,0.14)]"
                  : isPassed
                    ? "border-emerald-500/35 bg-emerald-50/60 dark:border-emerald-400/30 dark:bg-emerald-500/5"
                    : "border-slate-200/80 bg-slate-50/80 opacity-75 hover:opacity-100 dark:border-slate-800 dark:bg-[#131928]/70"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`font-mono text-[10px] font-bold tracking-wider ${
                    isCurrent
                      ? "text-sky-700 dark:text-sky-300"
                      : isPassed
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-slate-500"
                  }`}
                >
                  {step.tag}
                </span>
                <Icon
                  className={`h-4 w-4 ${
                    isCurrent
                      ? "text-sky-600 dark:text-sky-400"
                      : isPassed
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-400"
                  }`}
                />
              </div>

              <div className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {step.title}
              </div>

              <div className="mt-1 inline-block rounded-md bg-slate-200/70 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700 dark:bg-slate-800/90 dark:text-slate-300">
                {step.subtitle}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {step.desc}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
