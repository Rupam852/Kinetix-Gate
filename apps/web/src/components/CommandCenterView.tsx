"use client";

import React from "react";
import type { ActivityLogEntry, ProviderSummary } from "@kinetix/shared";
import { ArrowRight, ShieldCheck, Zap } from "lucide-react";

interface CommandCenterViewProps {
  providers: ProviderSummary[];
  logs: ActivityLogEntry[];
  onOpenPools: () => void;
}

const KPI_CARDS = [
  {
    label: "TOTAL REQUESTS (24H)",
    value: "1,428,910",
    delta: "+18.4% • 99.98% uptime",
    accent: "text-sky-400",
  },
  {
    label: "AVG P50 LATENCY",
    value: "142 ms",
    delta: "-24 ms vs direct SDK",
    accent: "text-emerald-400",
  },
  {
    label: "AUTO-FAILOVERS",
    value: "312",
    delta: "0 dropped • 429/5xx recovered",
    accent: "text-amber-400",
  },
  {
    label: "EST. COST SAVED",
    value: "$418.90",
    delta: "Speed & cheapest routing",
    accent: "text-indigo-400",
  },
];

export function CommandCenterView({
  providers,
  logs,
  onOpenPools,
}: CommandCenterViewProps) {
  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <section
        aria-label="Gateway key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {KPI_CARDS.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-800/80 bg-[#0D111C]/80 p-4 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-colors hover:border-slate-700/80"
          >
            <div className="font-mono text-[10px] font-bold tracking-[0.08em] text-slate-500">
              {kpi.label}
            </div>
            <div className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-50">
              {kpi.value}
            </div>
            <div className={`mt-1.5 text-xs font-medium ${kpi.accent}`}>
              {kpi.delta}
            </div>
          </div>
        ))}
      </section>

      {/* Middle Split: Provider Pool Health + Routing Strategy */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Provider Pool Health */}
        <section className="rounded-2xl border border-slate-800/80 bg-[#0D111C]/80 p-5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-50">
              Provider Pool Health &amp; Latency
            </h2>
            <button
              type="button"
              onClick={onOpenPools}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              <span>4 Providers • 21 Active Keys</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {providers.map((p) => {
              const isHealthy = p.status === "HEALTHY";
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/70 bg-[#131928]/75 px-4 py-3 transition-colors hover:border-slate-700/80"
                >
                  <div>
                    <div className="text-[13px] font-semibold text-slate-100">
                      {p.name}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {p.model}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-mono text-xs text-slate-400">
                      {p.healthyKeys}/{p.totalKeys} keys
                    </span>
                    <span className="font-mono text-xs font-bold text-sky-400">
                      {p.p50LatencyMs} ms
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${
                        isHealthy
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {isHealthy ? "HEALTHY" : "1 COOLDOWN"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Routing & Failover Strategy */}
        <section className="rounded-2xl border border-sky-400/25 bg-[#0D111C]/80 p-5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(56,189,248,0.1)] xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-50">
              Active Routing &amp; Failover
            </h2>
            <ShieldCheck className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-1 font-mono text-xs font-medium text-sky-400">
            Strategy: Speed + Least-Loaded Pool
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="rounded-xl border border-sky-400/30 bg-[#131928]/85 px-3.5 py-3">
              <div className="font-mono text-[10px] font-bold tracking-wider text-sky-400">
                01 PRIMARY
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-100">
                Cloudflare AI / Gemini (Fastest &lt;100ms)
              </div>
            </div>

            <div className="rounded-xl border border-amber-400/30 bg-[#131928]/85 px-3.5 py-3">
              <div className="font-mono text-[10px] font-bold tracking-wider text-amber-400">
                02 ON 429 RATE LIMIT
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-100">
                Rotate next healthy key in pool (0ms overhead)
              </div>
            </div>

            <div className="rounded-xl border border-indigo-400/30 bg-[#131928]/85 px-3.5 py-3">
              <div className="font-mono text-[10px] font-bold tracking-wider text-indigo-400">
                03 ON 5XX / TIMEOUT
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-100">
                Failover → OpenRouter → Grok (xAI)
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom: Live Activity Stream */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0D111C]/85 p-5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-sky-400" />
            <h2
              id="live-activity-heading"
              className="text-[15px] font-semibold tracking-tight text-slate-50"
            >
              Live Activity Stream
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            Streaming via Telemetry Worker • Masked Keys
          </span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="live-activity-heading"
          className="activity-table-wrapper mt-4 max-h-[320px] overflow-auto"
        >
          <table className="activity-table w-full border-separate border-spacing-y-1.5 text-left">
            <thead className="sticky top-0 z-10 bg-[#0D111C]">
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
                    className="rounded-xl bg-[#131928]/70 text-xs transition-colors hover:bg-[#192136]/80"
                  >
                    <td
                      data-label="Time"
                      className="rounded-l-lg px-3 py-2.5 font-mono text-[11px] text-slate-500"
                    >
                      {log.timestamp}
                    </td>
                    <td
                      data-label="Model"
                      className="px-3 py-2.5 font-mono text-xs font-medium text-slate-100"
                    >
                      {log.model}
                    </td>
                    <td
                      data-label="Provider"
                      className="px-3 py-2.5 font-medium text-slate-300"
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
                            ? "bg-amber-500/15 text-amber-400"
                            : "bg-emerald-500/15 text-emerald-400"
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
                          ? "font-semibold text-amber-400"
                          : "text-slate-500"
                      }`}
                    >
                      {log.failoverHops}{" "}
                      {log.failoverHops === 1 ? "hop" : "hops"}
                    </td>
                    <td
                      data-label="Latency"
                      className="px-3 py-2.5 font-mono text-[11px] font-bold text-sky-400"
                    >
                      {log.latencyMs} ms
                    </td>
                    <td
                      data-label="Tokens"
                      className="px-3 py-2.5 font-mono text-[11px] text-slate-400"
                    >
                      {log.tokens.toLocaleString()} tok
                    </td>
                    <td
                      data-label="Cost"
                      className="rounded-r-lg px-3 py-2.5 text-right font-mono text-[11px] font-medium text-slate-200"
                    >
                      ${log.costUsd.toFixed(4)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
