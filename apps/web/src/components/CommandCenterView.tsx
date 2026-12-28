"use client";

import React, { useMemo, useState } from "react";
import type {
  ActivityLogEntry,
  ProviderSummary,
  VirtualKeyEntry,
} from "@kinetix/shared";
import { Trash2 } from "lucide-react";

interface CommandCenterViewProps {
  providers: ProviderSummary[];
  logs: ActivityLogEntry[];
  virtualKeys?: VirtualKeyEntry[];
  loading?: boolean;
  totalKeysCount: number;
  strategyLabel: string;
  view?: "overview" | "activity";
  onOpenPools: () => void;
  onOpenRouting: () => void;
  onClearLogs?: () => Promise<void>;
}

export function CommandCenterView({
  providers,
  logs,
  virtualKeys = [],
  loading = false,
  view = "overview",
  onClearLogs,
}: CommandCenterViewProps) {
  const [activityFilter, setActivityFilter] = useState<
    "all" | "apps" | "failovers"
  >("all");

  const keyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const vk of virtualKeys) {
      map.set(vk.id, vk.name);
    }
    return map;
  }, [virtualKeys]);

  const filteredLogs = useMemo(() => {
    if (activityFilter === "apps") {
      return logs.filter((l) => Boolean(l.virtualKeyId));
    }
    if (activityFilter === "failovers") {
      return logs.filter((l) => (l.failoverHops ?? 0) > 0 || Boolean(l.recoveredFrom));
    }
    return logs;
  }, [logs, activityFilter]);

  const totalRequests = logs.length;
  const avgLatency =
    logs.length > 0
      ? Math.round(
          logs.reduce((acc, l) => acc + (l.latencyMs ?? 0), 0) / logs.length
        )
      : 0;
  const failovers = logs.filter((l) => (l.failoverHops ?? 0) > 0).length;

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
      stateTone: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
    },
    {
      label: "AUTO-FAILOVERS",
      value: String(failovers),
      delta: "Automatic backup key switches",
      stateLabel: failovers > 0 ? "RECOVERED" : "0 ERRORS",
      stateTone:
        failovers > 0
          ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    },
  ];

  if (loading) {
    return (
      <div className="space-y-5">
        {view === "overview" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0f172a]/90"
              >
                <div className="flex items-center justify-between">
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-14 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="mt-4 h-8 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="mt-3 h-3 w-32 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800/80" />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0f172a]/90">
            <div className="h-5 w-40 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="mt-4 space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-[#141e36]"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {view === "overview" && (
        <section
          aria-label="Gateway key metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {kpiCards.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md transition-colors hover:border-indigo-500/35 dark:border-slate-800/80 dark:bg-[#0f172a]/90 dark:hover:border-slate-700"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${kpi.stateTone}`}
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
      )}

      {view === "activity" && (
        <section
          aria-labelledby="live-activity-heading"
          className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "all", label: `All (${logs.length})` },
                  { id: "apps", label: "App Keys" },
                  { id: "failovers", label: "Failovers" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivityFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    activityFilter === tab.id
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              {totalRequests > 0 && (
                <span>
                  Avg <strong className="text-slate-900 dark:text-slate-100">{avgLatency} ms</strong>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="live-pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
              {logs.length > 0 && onClearLogs && (
                <button
                  type="button"
                  onClick={onClearLogs}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-[#141e36] dark:text-slate-300 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Logs</span>
                </button>
              )}
            </div>
          </div>

          <div
            id="live-activity-heading"
            tabIndex={0}
            role="region"
            aria-label="Recent gateway requests"
            className="activity-table-wrapper mt-4 max-h-[480px] overflow-auto"
          >
            {filteredLogs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#141e36]/40">
                {logs.length === 0
                  ? "No requests recorded yet. Send a request via API Playground or your App Key to see live logs."
                  : "No matching requests for this filter."}
              </div>
            ) : (
              <table className="activity-table w-full border-separate border-spacing-y-1.5 text-left">
                <thead className="sticky top-0 z-10 bg-white dark:bg-[#0f172a]">
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">App</th>
                    <th className="px-3 py-2">Model</th>
                    <th className="px-3 py-2">Provider</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Latency</th>
                    <th className="px-3 py-2">Tokens</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => {
                    const recovered = Boolean(log.recoveredFrom);
                    const appName = log.virtualKeyId
                      ? keyNameMap.get(log.virtualKeyId) ?? "App Key"
                      : "Direct";
                    return (
                      <tr
                        key={log.id}
                        className="rounded-xl bg-slate-50/90 text-xs transition-colors hover:bg-slate-100/90 dark:bg-[#141e36]/70 dark:hover:bg-[#1a2642]/80"
                      >
                        <td
                          data-label="Time"
                          className="rounded-l-lg px-3 py-2.5 text-[11px] text-slate-500"
                        >
                          {log.timestamp}
                        </td>
                        <td
                          data-label="App"
                          className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100"
                        >
                          {appName}
                        </td>
                        <td
                          data-label="Model"
                          className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200"
                        >
                          {log.model}
                        </td>
                        <td
                          data-label="Provider"
                          className="px-3 py-2.5 text-slate-600 dark:text-slate-300"
                        >
                          {log.providerRoute}
                        </td>
                        <td data-label="Status" className="px-3 py-2.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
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
                          data-label="Latency"
                          className="px-3 py-2.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400"
                        >
                          {log.latencyMs} ms
                        </td>
                        <td
                          data-label="Tokens"
                          className="rounded-r-lg px-3 py-2.5 text-[11px] text-slate-600 dark:text-slate-400"
                        >
                          {log.tokens.toLocaleString()} tok
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
