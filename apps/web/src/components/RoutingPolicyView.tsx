"use client";

import React from "react";
import type { RoutingStrategy } from "@kinetix/shared";
import { CheckCircle2, Gauge, ShieldCheck } from "lucide-react";

interface RoutingPolicyViewProps {
  strategy: RoutingStrategy;
  onChangeStrategy: (s: RoutingStrategy) => void;
}

const STRATEGIES: Array<{
  id: RoutingStrategy;
  title: string;
  tag?: string;
  desc: string;
}> = [
  {
    id: "speed-availability",
    title: "Fastest Available",
    tag: "Recommended",
    desc: "Routes each request to the quickest healthy key right now.",
  },
  {
    id: "least-loaded",
    title: "Most Capacity",
    desc: "Prefers keys with the most remaining rate-limit headroom.",
  },
  {
    id: "weighted-round-robin",
    title: "Weighted Split",
    desc: "Distributes traffic based on each key's weight percentage.",
  },
  {
    id: "round-robin",
    title: "Round-Robin",
    desc: "Rotates evenly across every active key in your pool.",
  },
];

const FAILOVER_RULES = [
  {
    title: "Rate Limit (429)",
    badge: "30s Cooldown",
    badgeTone:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    desc: "Pauses the rate-limited key and switches to your next healthy key.",
  },
  {
    title: "Provider Error (5xx / Quota)",
    badge: "Auto-Switch",
    badgeTone:
      "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
    desc: "Automatically retries across backup keys and secondary providers.",
  },
  {
    title: "Slow Response Timeout",
    badge: "15s Limit",
    badgeTone:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    desc: "Aborts stalled requests early and routes to a healthy backup.",
  },
];

export function RoutingPolicyView({
  strategy,
  onChangeStrategy,
}: RoutingPolicyViewProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Routing Mode */}
      <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90 lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
              Routing Mode
            </h2>
          </div>
          <span className="rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
            Live Sync
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          {STRATEGIES.map((s) => {
            const active = strategy === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeStrategy(s.id)}
                className={`flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all ${
                  active
                    ? "border-indigo-500/60 bg-indigo-50/80 shadow-xs dark:border-indigo-400/50 dark:bg-indigo-500/12"
                    : "border-slate-200/80 bg-slate-50/80 hover:border-slate-300 dark:border-slate-800/80 dark:bg-[#141e36]/70 dark:hover:border-slate-700"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        active
                          ? "text-indigo-700 dark:text-indigo-300"
                          : "text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {s.title}
                    </span>
                    {s.tag && (
                      <span className="rounded-full bg-indigo-600/12 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
                        {s.tag}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {s.desc}
                  </p>
                </div>
                {active && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Right: Failover Protection */}
      <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
              Failover Protection
            </h2>
          </div>
          <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            Active
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          {FAILOVER_RULES.map((rule) => (
            <div
              key={rule.title}
              className="rounded-xl border border-slate-200/80 bg-slate-50/85 p-3.5 dark:border-slate-800/80 dark:bg-[#141e36]/75"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {rule.title}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${rule.badgeTone}`}
                >
                  {rule.badge}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {rule.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
