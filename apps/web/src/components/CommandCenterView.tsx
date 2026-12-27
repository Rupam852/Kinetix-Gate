"use client";

import React from "react";
import type { ActivityLogEntry, ProviderSummary } from "@kinetix/shared";
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  ShieldCheck,
  Zap,
} from "lucide-react";

interface CommandCenterViewProps {
  providers: ProviderSummary[];
  logs: ActivityLogEntry[];
  totalKeysCount: number;
  strategyLabel: string;
  onOpenPools: () => void;
  onOpenRouting: () => void;
}

export function CommandCenterView({
  providers,
  logs,
  totalKeysCount,
  strategyLabel,
  onOpenPools,
  onOpenRouting,
}: CommandCenterViewProps) {
  const totalRequests = logs.length;
  const avgLatency =
    logs.length > 0
      ? Math.round(
          logs.reduce((acc, l) => acc + (l.latencyMs ?? 0), 0) / logs.length
        )
      : 0;
  const failovers = logs.filter((l) => (l.failoverHops ?? 0) > 0).length;
  const totalCost = logs.reduce((acc, l) => acc + Number(l.costUsd ?? 0), 0);

  const kpiCards = [
    {
      label: "RECENT REQUESTS",
      value: totalRequests.toLocaleString(),
      delta: `${providers.length} providers ready`,
      stateLabel: totalRequests > 0 ? "ACTIVE" : "IDLE",
      stateTone:
        totalRequests > 0
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
          : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    },
    {
      label: "AVG LATENCY",
      value: totalRequests > 0 ? `${avgLatency} ms` : "—",
      delta:
        totalRequests > 0 ? "Measured end-to-end" : "Waiting for requests",
      stateLabel: totalRequests > 0 ? "HEALTHY" : "STANDBY",
      stateTone:
        "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    },
    {
      label: "AUTO-FAILOVERS",
      value: String(failovers),
      delta: "429 / 5xx automatic hops",
      stateLabel: failovers > 0 ? "RECOVERED" : "0 ERRORS",
      stateTone:
        failovers > 0
          ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "EST. COST",
      value: `$${totalCost.toFixed(4)}`,
      delta: `${totalKeysCount} pool keys stored`,
      stateLabel: totalKeysCount > 0 ? "PROTECTED" : "NEEDS KEYS",
      stateTone:
        totalKeysCount > 0
          ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
          : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Bento KPI Row */}
      <section
        aria-label="Gateway key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-md transition-colors hover:border-sky-500/35 dark:border-slate-800/80 dark:bg-[#0D111C]/85 dark:hover:border-slate-700"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold tracking-[0.08em] text-slate-500">
                {kpi.label}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold ${kpi.stateTone}`}
              >
                {kpi.stateLabel}
              </span>
            </div>
            <div className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {kpi.value}
            </div>
            <div className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              {kpi.delta}
            </div>
          </div>
        ))}
      </section>

      {/* Bento Middle Split: Provider Pools + Workflow & Policy */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Provider Pool Health */}
        <section className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                Provider Pool Health
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {providers.length} providers • {totalKeysCount} active keys
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPools}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-[11px] font-semibold text-sky-700 transition-colors hover:border-sky-500/40 dark:border-slate-800 dark:bg-[#131928] dark:text-sky-400"
            >
              <span>Manage Keys</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {providers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#131928]/40">
                Loading provider pools...
              </div>
            ) : (
              providers.map((p) => {
                const isHealthy = p.status === "HEALTHY";
                return (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/90 px-4 py-3 transition-colors hover:border-slate-300 dark:border-slate-800/70 dark:bg-[#131928]/75 dark:hover:border-slate-700/80"
                  >
                    <div>
                      <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                        {p.name}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {p.model}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4">
                      <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                        {p.healthyKeys}/{p.totalKeys} keys
                      </span>
                      <span className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                        {p.p50LatencyMs > 0 ? `${p.p50LatencyMs} ms` : "—"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${
                          p.totalKeys === 0
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            : isHealthy
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {p.totalKeys === 0
                          ? "NEEDS KEY"
                          : isHealthy
                            ? "HEALTHY"
                            : "COOLDOWN"}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active Routing & Workflow Card */}
        <section className="rounded-2xl border border-sky-500/30 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-sky-400/25 dark:bg-[#0D111C]/85 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                Routing &amp; Failover Policy
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenRouting}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-700 hover:border-sky-500/40 dark:border-slate-800 dark:bg-[#131928] dark:text-slate-300"
            >
              <GitBranch className="h-3 w-3" />
              <span>Edit</span>
            </button>
          </div>

          <div className="mt-1 font-mono text-xs font-medium text-sky-600 dark:text-sky-400">
            Active: {strategyLabel}
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2 rounded-xl border border-sky-500/25 bg-sky-50/80 px-3.5 py-3 dark:border-sky-400/30 dark:bg-[#131928]/85">
              <div>
                <div className="font-mono text-[10px] font-bold tracking-wider text-sky-700 dark:text-sky-400">
                  01 PRIMARY ROUTE
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-800 dark:text-slate-100">
                  Fastest healthy provider key
                </div>
              </div>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
            </div>

            <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-50/80 px-3.5 py-3 dark:border-amber-400/30 dark:bg-[#131928]/85">
              <div>
                <div className="font-mono text-[10px] font-bold tracking-wider text-amber-700 dark:text-amber-400">
                  02 ON 429 RATE LIMIT
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-800 dark:text-slate-100">
                  30s cooldown + instant key rotation
                </div>
              </div>
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[9px] font-bold text-amber-700 dark:text-amber-300">
                AUTO
              </span>
            </div>

            <div className="flex items-start justify-between gap-2 rounded-xl border border-indigo-500/25 bg-indigo-50/80 px-3.5 py-3 dark:border-indigo-400/30 dark:bg-[#131928]/85">
              <div>
                <div className="font-mono text-[10px] font-bold tracking-wider text-indigo-700 dark:text-indigo-400">
                  03 ON 5XX / TIMEOUT
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-800 dark:text-slate-100">
                  Automatic backup provider failover
                </div>
              </div>
              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[9px] font-bold text-indigo-700 dark:text-indigo-300">
                READY
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom: Live Activity Stream */}
      <section className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <h2
              id="live-activity-heading"
              className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50"
            >
              Live Activity Stream
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            Masked Keys • Real-Time Telemetry
          </span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="live-activity-heading"
          className="activity-table-wrapper mt-4 max-h-[320px] overflow-auto"
        >
          {logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center font-mono text-xs text-slate-500 dark:border-slate-800 dark:bg-[#131928]/40">
              No live requests recorded yet. Send a request via API Playground
              or /v1/chat/completions to see live logs here.
            </div>
          ) : (
            <table className="activity-table w-full border-separate border-spacing-y-1.5 text-left">
              <thead className="sticky top-0 z-10 bg-white dark:bg-[#0D111C]">
                <tr className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Model</th>
                  <th className="px-3 py-2">Provider</th>
                  <th className="px-3 py-2">Masked Key</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Hops</th>
                  <th className="px-3 py-2">Latency</th>
                  <th className="px-3 py-2">Tokens</th>
                  <th className="px-3 py-2 text-right">Cost</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const recovered = Boolean(log.recoveredFrom);
                  return (
                    <tr
                      key={log.id}
                      className="rounded-xl bg-slate-50/90 text-xs transition-colors hover:bg-slate-100/90 dark:bg-[#131928]/70 dark:hover:bg-[#192136]/80"
                    >
                      <td
                        data-label="Time"
                        className="rounded-l-lg px-3 py-2.5 font-mono text-[11px] text-slate-500"
                      >
                        {log.timestamp}
                      </td>
                      <td
                        data-label="Model"
                        className="px-3 py-2.5 font-mono text-xs font-medium text-slate-900 dark:text-slate-100"
                      >
                        {log.model}
                      </td>
                      <td
                        data-label="Provider"
                        className="px-3 py-2.5 font-medium text-slate-700 dark:text-slate-300"
                      >
                        {log.providerRoute}
                      </td>
                      <td
                        data-label="Key"
                        className="px-3 py-2.5 font-mono text-[11px] text-slate-500"
                      >
                        {log.maskedKey}
                      </td>
                      <td data-label="Status" className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                            recovered
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                              : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          }`}
                        >
                          {recovered
                            ? `${log.recoveredFrom} → ${log.statusCode}`
                            : `${log.statusCode} OK`}
                        </span>
                      </td>
                      <td
                        data-label="Hops"
                        className={`px-3 py-2.5 font-mono text-[11px] ${
                          log.failoverHops > 0
                            ? "font-semibold text-amber-600 dark:text-amber-400"
                            : "text-slate-500"
                        }`}
                      >
                        {log.failoverHops}{" "}
                        {log.failoverHops === 1 ? "hop" : "hops"}
                      </td>
                      <td
                        data-label="Latency"
                        className="px-3 py-2.5 font-mono text-[11px] font-bold text-sky-600 dark:text-sky-400"
                      >
                        {log.latencyMs} ms
                      </td>
                      <td
                        data-label="Tokens"
                        className="px-3 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-400"
                      >
                        {log.tokens.toLocaleString()} tok
                      </td>
                      <td
                        data-label="Cost"
                        className="rounded-r-lg px-3 py-2.5 text-right font-mono text-[11px] font-medium text-slate-800 dark:text-slate-200"
                      >
                        ${Number(log.costUsd ?? 0).toFixed(4)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
