"use client";

import React from "react";
import type { RoutingStrategy } from "@kinetix/shared";
import { AlertTriangle, CheckCircle2, Gauge } from "lucide-react";

interface RoutingPolicyViewProps {
  strategy: RoutingStrategy;
  onChangeStrategy: (s: RoutingStrategy) => void;
}

const STRATEGIES: Array<{
  id: RoutingStrategy;
  title: string;
  desc: string;
}> = [
  {
    id: "speed-availability",
    title: "Speed & Availability Routing",
    desc: "Scores real-time TTFB latency and uptime in Redis to route each request to the fastest healthy endpoint.",
  },
  {
    id: "least-loaded",
    title: "Least-Loaded Pool",
    desc: "Balances traffic across keys with the highest remaining RPM/TPM rate-limit headroom.",
  },
  {
    id: "weighted-round-robin",
    title: "Weighted Round-Robin",
    desc: "Distributes requests proportionally using custom per-key and per-provider percentage weights.",
  },
  {
    id: "round-robin",
    title: "Strict Round-Robin",
    desc: "Cycles evenly across all healthy keys in the active pool.",
  },
];

export function RoutingPolicyView({
  strategy,
  onChangeStrategy,
}: RoutingPolicyViewProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 lg:col-span-7">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
            Dynamic Load Balancing Strategy
          </h2>
        </div>

        <div className="space-y-2.5 pt-1">
          {STRATEGIES.map((s) => {
            const active = strategy === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeStrategy(s.id)}
                className={`flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? "border-sky-500/50 bg-sky-50/90 dark:border-sky-400/50 dark:bg-sky-400/12"
                    : "border-slate-200/80 bg-slate-50/80 hover:border-slate-300 dark:border-slate-800/80 dark:bg-[#131928]/70 dark:hover:border-slate-700"
                }`}
              >
                <div>
                  <div
                    className={`text-[13px] font-semibold ${
                      active
                        ? "text-sky-700 dark:text-sky-300"
                        : "text-slate-900 dark:text-slate-100"
                    }`}
                  >
                    {s.title}
                  </div>
                  <div className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {s.desc}
                  </div>
                </div>
                {active && (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-amber-500/30 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-amber-400/25 dark:bg-[#0D111C]/85 lg:col-span-5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
            Automatic Failover &amp; Circuit Breaker
          </h2>
        </div>

        <div className="space-y-3 font-mono text-xs">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-[#131928]/80">
            <div className="text-[10px] font-bold tracking-wider text-amber-700 dark:text-amber-400">
              HTTP 429 RATE LIMIT
            </div>
            <div className="mt-1 text-slate-700 dark:text-slate-200">
              30s key cooldown + instant retry on next healthy key
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-[#131928]/80">
            <div className="text-[10px] font-bold tracking-wider text-rose-700 dark:text-rose-400">
              HTTP 5XX / PROVIDER OUTAGE
            </div>
            <div className="mt-1 text-slate-700 dark:text-slate-200">
              Immediate fallback hop to secondary provider (max 3 hops)
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-[#131928]/80">
            <div className="text-[10px] font-bold tracking-wider text-sky-700 dark:text-sky-400">
              TTFB TIMEOUT THRESHOLD
            </div>
            <div className="mt-1 text-slate-700 dark:text-slate-200">
              3,000 ms timeout → reroute to backup pool
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
