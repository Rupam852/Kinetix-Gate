"use client";

import React, { useEffect, useMemo, useState } from "react";
import type {
  ActivityLogEntry,
  ProviderSummary,
  VirtualKeyEntry,
} from "@kinetix/shared";
import { Activity, KeyRound, Maximize2, Trash2, X } from "lucide-react";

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
}

export function CommandCenterView({
  providers,
  logs,
  virtualKeys = [],
  loading = false,
  view = "overview",
}: CommandCenterViewProps) {
  const [showActivityDialog, setShowActivityDialog] = useState(false);
  const [clearedIds, setClearedIds] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = localStorage.getItem("kinetix_cleared_live_ids");
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });
  const [autoClear, setAutoClear] = useState(true);

  const persistCleared = (next: Set<string>) => {
    try {
      localStorage.setItem(
        "kinetix_cleared_live_ids",
        JSON.stringify(Array.from(next).slice(-100))
      );
    } catch {}
  };

  const keyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const vk of virtualKeys) {
      map.set(vk.id, vk.name);
    }
    return map;
  }, [virtualKeys]);

  // Visible live feed items (excluding cleared ones)
  const liveFeed = useMemo(
    () => logs.filter((l) => !clearedIds.has(l.id)),
    [logs, clearedIds]
  );

  // Auto-clear completed items after 10s when enabled
  useEffect(() => {
    if (!autoClear || liveFeed.length === 0) return;
    const timer = setTimeout(() => {
      setClearedIds((prev) => {
        const next = new Set(prev);
        for (const item of liveFeed) {
          next.add(item.id);
        }
        persistCleared(next);
        return next;
      });
    }, 10000);
    return () => clearTimeout(timer);
  }, [autoClear, liveFeed]);

  const handleClearFeed = () => {
    setClearedIds((prev) => {
      const next = new Set(prev);
      for (const l of logs) {
        next.add(l.id);
      }
      persistCleared(next);
      return next;
    });
  };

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

  const renderFeedRows = (items: ActivityLogEntry[]) => {
    if (items.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#141e36]/40">
          Idle — waiting for real-time requests from your connected applications.
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {items.map((log) => {
          const appName = log.virtualKeyId
            ? keyNameMap.get(log.virtualKeyId) ?? "App Key"
            : "Direct / Playground";
          const recovered = Boolean(log.recoveredFrom);
          return (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/90 px-4 py-3 dark:border-slate-800/80 dark:bg-[#141e36]/70"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {appName}
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {recovered
                        ? `${log.recoveredFrom} → ${log.statusCode}`
                        : `${log.statusCode} OK`}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <code className="font-mono">{log.model}</code>
                    <span>•</span>
                    <span>{log.providerRoute}</span>
                    <span>•</span>
                    <span>{log.timestamp}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {log.latencyMs} ms
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {log.tokens.toLocaleString()} tok
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-5">
        {view === "overview" && (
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
        )}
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
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {view === "overview" && (
        <>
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

          {/* Real-Time Application Activity Card + Dialog Trigger */}
          <section className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="live-pulse-dot h-2 w-2 rounded-full bg-emerald-500" />
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                    Live App Activity
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Real-time requests by Application API Key (auto-clears after
                    completion)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={autoClear}
                    onChange={(e) => setAutoClear(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  <span>Auto-clear</span>
                </label>

                {liveFeed.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearFeed}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-[#141e36] dark:text-slate-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowActivityDialog(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-500"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Open Activity Dialog</span>
                </button>
              </div>
            </div>

            <div className="mt-4">{renderFeedRows(liveFeed.slice(0, 5))}</div>
          </section>
        </>
      )}

      {view === "activity" && (
        <section
          aria-labelledby="live-activity-heading"
          className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="live-pulse-dot h-2 w-2 rounded-full bg-emerald-500" />
              <h2
                id="live-activity-heading"
                className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50"
              >
                Live Activity Stream
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Masked Keys • Real-Time Telemetry
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="live-activity-heading"
            className="activity-table-wrapper mt-4 max-h-[380px] overflow-auto"
          >
            {logs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#141e36]/40">
                No live requests recorded yet. Send a request via API Playground
                or /v1/chat/completions to see live logs here.
              </div>
            ) : (
              <table className="activity-table w-full border-separate border-spacing-y-1.5 text-left">
                <thead className="sticky top-0 z-10 bg-white dark:bg-[#0f172a]">
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">Application</th>
                    <th className="px-3 py-2">Model</th>
                    <th className="px-3 py-2">Provider</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Latency</th>
                    <th className="px-3 py-2">Tokens</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => {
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
                          data-label="Application"
                          className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100"
                        >
                          {appName}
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
                          className="px-3 py-2.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400"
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

      {/* Real-Time App Activity Dialog */}
      {showActivityDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="activity-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/75"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0f172a]">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Activity className="h-4 w-4 text-emerald-500" />
                <div>
                  <h3
                    id="activity-dialog-title"
                    className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50"
                  >
                    Real-Time Application Activity
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tracks live requests per App API Key • Auto-clears after 10s
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {liveFeed.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearFeed}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowActivityDialog(false)}
                  aria-label="Close activity dialog"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {renderFeedRows(liveFeed)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
