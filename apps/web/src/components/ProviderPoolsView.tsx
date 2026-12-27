"use client";

import React, { useState } from "react";
import type { ApiKeyPoolEntry, ProviderId } from "@kinetix/shared";
import { KeyRound, Shield } from "lucide-react";

interface ProviderPoolsViewProps {
  keys: ApiKeyPoolEntry[];
}

const FILTERS: Array<{ id: "all" | ProviderId; label: string }> = [
  { id: "all", label: "All Providers" },
  { id: "gemini", label: "Google Gemini" },
  { id: "cloudflare", label: "Cloudflare AI" },
  { id: "grok", label: "Grok (xAI)" },
  { id: "openrouter", label: "OpenRouter" },
];

export function ProviderPoolsView({ keys }: ProviderPoolsViewProps) {
  const [filter, setFilter] = useState<"all" | ProviderId>("all");

  const visibleKeys =
    filter === "all" ? keys : keys.filter((k) => k.providerId === filter);

  return (
    <div className="space-y-5">
      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border border-sky-400/40 bg-sky-400/15 text-sky-300"
                    : "border border-slate-800 bg-[#0D111C]/75 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
          <Shield className="h-3.5 w-3.5 text-emerald-400" />
          <span>AES-256-GCM Encrypted • Redis Hot Health</span>
        </div>
      </div>

      {/* Key Pool Cards */}
      <div className="space-y-3">
        {visibleKeys.map((k) => {
          const pct = Math.min(100, Math.round((k.rpmUsed / k.rpmLimit) * 100));
          const isCooldown = k.state === "COOLDOWN";
          return (
            <div
              key={k.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800/80 bg-[#0D111C]/80 p-4 backdrop-blur-md transition-colors hover:border-slate-700/80 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#141A29]">
                  <KeyRound className="h-4 w-4 text-sky-400" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-slate-100">
                      {k.label}
                    </span>
                    <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-300">
                      {k.environment}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-500">
                    {k.maskedKey} • Weight {k.weightPct}%
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <div className="w-44">
                  <div className="flex justify-between font-mono text-[11px] text-slate-400">
                    <span>
                      {k.rpmUsed.toLocaleString()} /{" "}
                      {k.rpmLimit.toLocaleString()} RPM
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        isCooldown ? "bg-amber-400" : "bg-sky-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider ${
                    isCooldown
                      ? "bg-amber-500/15 text-amber-400"
                      : "bg-emerald-500/15 text-emerald-400"
                  }`}
                >
                  {isCooldown
                    ? `COOLDOWN (${k.cooldownRemainingSec ?? 15}s)`
                    : "HEALTHY"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
