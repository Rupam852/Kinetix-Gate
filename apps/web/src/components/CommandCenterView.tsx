"use client";

import React, { useMemo, useState } from "react";
import type {
  ActivityLogEntry,
  ProviderSummary,
  VirtualKeyEntry,
} from "@kinetix/shared";
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  KeyRound,
  Plus,
  Terminal,
  Trash2,
} from "lucide-react";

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
  onOpenKeys?: () => void;
  onOpenPlayground?: () => void;
  onOpenAddKey?: () => void;
  onClearLogs?: () => Promise<void>;
}

export function CommandCenterView({
  providers,
  logs,
  virtualKeys = [],
  loading = false,
  totalKeysCount,
  strategyLabel,
  view = "overview",
  onOpenPools,
  onOpenKeys,
  onOpenPlayground,
  onOpenAddKey,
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
      return logs.filter(
        (l) => (l.failoverHops ?? 0) > 0 || Boolean(l.recoveredFrom)
      );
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

  // Real-time model + provider breakdown from logs
  const topModels = useMemo(() => {
    const counts = new Map<
      string,
      { key: string; model: string; provider: string; count: number; totalLat: number }
    >();
    for (const l of logs) {
      const key = `${l.model}::${l.providerRoute}`;
      const prev = counts.get(key);
      if (prev) {
        prev.count += 1;
        prev.totalLat += l.latencyMs ?? 0;
      } else {
        counts.set(key, {
          key,
          model: l.model,
          provider: l.providerRoute,
          count: 1,
          totalLat: l.latencyMs ?? 0,
        });
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [logs]);

  // Success rate & min/max latency
  const stats = useMemo(() => {
    if (logs.length === 0) {
      return { successRate: 100, fastestMs: 0, slowestMs: 0 };
    }
    const okCount = logs.filter(
      (l) => l.statusCode >= 200 && l.statusCode < 400
    ).length;
    const latencies = logs.map((l) => l.latencyMs ?? 0).filter((n) => n > 0);
    return {
      successRate: Math.round((okCount / logs.length) * 100),
      fastestMs: latencies.length > 0 ? Math.min(...latencies) : 0,
      slowestMs: latencies.length > 0 ? Math.max(...latencies) : 0,
    };
  }, [logs]);

  const activeAppsCount = virtualKeys.filter((v) => v.isActive).length;
  const pausedAppsCount = virtualKeys.length - activeAppsCount;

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
          <>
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
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="h-56 animate-pulse rounded-2xl border border-slate-200/90 bg-white/95 dark:border-slate-800/80 dark:bg-[#0f172a]/90 xl:col-span-7" />
              <div className="h-56 animate-pulse rounded-2xl border border-slate-200/90 bg-white/95 dark:border-slate-800/80 dark:bg-[#0f172a]/90 xl:col-span-5" />
            </div>
          </>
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
        <>
          {/* Row 1: 3 KPI Cards */}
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

          {/* Row 2: Top Models Usage + Success & Latency Gauge */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Top Models Breakdown */}
            <section className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90 xl:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                    Top Models &amp; Traffic
                  </h2>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Based on last {totalRequests} requests
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {topModels.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#141e36]/40">
                    Send a request via API Playground or an App Key to see model
                    usage here.
                  </div>
                ) : (
                  topModels.map((item) => {
                    const sharePct = Math.round(
                      (item.count / Math.max(1, totalRequests)) * 100
                    );
                    const avgMs = Math.round(item.totalLat / item.count);
                    return (
                      <div key={item.key} className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              {item.model}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {item.provider}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px]">
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                              {avgMs} ms
                            </span>
                            <span className="text-slate-600 dark:text-slate-400">
                              {item.count} req ({sharePct}%)
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                            style={{ width: `${sharePct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Success Rate & Speed Snapshot */}
            <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90 xl:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                      Success &amp; Speed
                    </h2>
                  </div>
                  <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {totalRequests > 0 ? `${stats.successRate}% OK` : "Ready"}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Request Success Rate
                    </span>
                    <span className="font-[family-name:var(--font-display)] text-xl font-bold text-slate-900 dark:text-slate-50">
                      {totalRequests > 0 ? `${stats.successRate}%` : "—"}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${totalRequests > 0 ? stats.successRate : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/85 p-3 dark:border-slate-800 dark:bg-[#141e36]/75">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Fastest Response
                  </div>
                  <div className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-emerald-600 dark:text-emerald-400">
                    {stats.fastestMs > 0 ? `${stats.fastestMs} ms` : "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/85 p-3 dark:border-slate-800 dark:bg-[#141e36]/75">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Slowest Response
                  </div>
                  <div className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-slate-800 dark:text-slate-200">
                    {stats.slowestMs > 0 ? `${stats.slowestMs} ms` : "—"}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Row 3: Connected Apps + Quick Actions & Gateway Health */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Connected Apps Overview */}
            <section className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90 xl:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                    Connected Apps
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {activeAppsCount} active
                    {pausedAppsCount > 0 ? ` • ${pausedAppsCount} paused` : ""}
                  </span>
                </div>
                {onOpenKeys && (
                  <button
                    type="button"
                    onClick={onOpenKeys}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    <span>Manage</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-4 space-y-2">
                {virtualKeys.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#141e36]/40">
                    No App API Keys created yet.
                  </div>
                ) : (
                  virtualKeys.slice(0, 3).map((vk) => (
                    <div
                      key={vk.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/85 px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#141e36]/70"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {vk.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {vk.rateLimitRpm.toLocaleString()} RPM limit
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          vk.isActive
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {vk.isActive ? "Active" : "Paused"}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Quick Actions & Gateway Health */}
            <section className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90 xl:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                    Gateway Status &amp; Shortcuts
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="live-pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Online
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={onOpenPools}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 hover:border-indigo-500/40 dark:border-slate-800 dark:bg-[#141e36]"
                  >
                    Pool Keys:{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {totalKeysCount}
                    </strong>
                  </button>
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-800 dark:bg-[#141e36]">
                    Mode:{" "}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {strategyLabel}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {onOpenAddKey && (
                  <button
                    type="button"
                    onClick={onOpenAddKey}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Pool Key</span>
                  </button>
                )}
                {onOpenKeys && (
                  <button
                    type="button"
                    onClick={onOpenKeys}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-500/40 dark:border-slate-700 dark:bg-[#141e36] dark:text-slate-200"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>App Keys</span>
                  </button>
                )}
                {onOpenPlayground && (
                  <button
                    type="button"
                    onClick={onOpenPlayground}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-500/40 dark:border-slate-700 dark:bg-[#141e36] dark:text-slate-200"
                  >
                    <Terminal className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Playground</span>
                  </button>
                )}
              </div>
            </section>
          </div>
        </>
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
                  Avg{" "}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {avgLatency} ms
                  </strong>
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
