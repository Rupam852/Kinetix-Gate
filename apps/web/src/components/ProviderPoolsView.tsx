"use client";

import React, { useState } from "react";
import type { ApiKeyPoolEntry, ProviderId } from "@kinetix/shared";
import { KeyRound, Pencil, Shield, Trash2 } from "lucide-react";
import { DeleteConfirmModal } from "@/components/DeleteConfirmModal";

interface ProviderPoolsViewProps {
  keys: ApiKeyPoolEntry[];
  loading?: boolean;
  onEditKey: (entry: ApiKeyPoolEntry) => void;
  onDeleteKey: (id: string) => void | Promise<void>;
}

const FILTERS: Array<{ id: "all" | ProviderId; label: string }> = [
  { id: "all", label: "All Providers" },
  { id: "gemini", label: "Google Gemini" },
  { id: "cloudflare", label: "Cloudflare AI" },
  { id: "groq", label: "Groq" },
  { id: "grok", label: "Grok (xAI)" },
  { id: "openrouter", label: "OpenRouter" },
  { id: "nvidia", label: "NVIDIA NIM" },
  { id: "custom", label: "Custom" },
];

export function ProviderPoolsView({
  keys,
  loading = false,
  onEditKey,
  onDeleteKey,
}: ProviderPoolsViewProps) {
  const [filter, setFilter] = useState<"all" | ProviderId>("all");
  const [pendingDelete, setPendingDelete] = useState<ApiKeyPoolEntry | null>(
    null
  );

  const visibleKeys =
    filter === "all" ? keys : keys.filter((k) => k.providerId === filter);

  return (
    <div className="space-y-5">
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
                    ? "border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:border-sky-400/40 dark:bg-sky-400/15 dark:text-sky-300"
                    : "border border-slate-200 bg-white/80 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0D111C]/75 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
          <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>AES-256-GCM Encrypted Vault</span>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-white/90 p-4 dark:border-slate-800/80 dark:bg-[#0f172a]/85"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-2">
                  <div className="h-4 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-28 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800/80" />
                </div>
              </div>
              <div className="h-6 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : visibleKeys.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/85 p-10 text-center backdrop-blur-md dark:border-slate-800 dark:bg-[#0D111C]/60">
          <KeyRound className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-600" />
          <div className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-300">
            No API keys in this pool yet
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-500">
            Click &ldquo;+ Add Provider Key&rdquo; in the top bar to encrypt
            and store a key in your Vault.
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleKeys.map((k) => {
            const pct = Math.min(
              100,
              Math.round(((k.rpmUsed ?? 0) / (k.rpmLimit || 1)) * 100)
            );
            const isCooldown = k.state === "COOLDOWN";
            return (
              <div
                key={k.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-white/85 p-4 backdrop-blur-md transition-colors hover:border-slate-300 dark:border-slate-800/80 dark:bg-[#0D111C]/80 dark:hover:border-slate-700/80 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#141A29]">
                    <KeyRound className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                        {k.label}
                      </span>
                      <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800/90 dark:text-slate-300">
                        {k.environment}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-500">
                      {k.maskedKey}
                      {k.model ? ` • ${k.model}` : ""} • Weight {k.weightPct}%
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-40">
                    <div className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      <span>
                        {(k.rpmUsed ?? 0).toLocaleString()} /{" "}
                        {k.rpmLimit.toLocaleString()} RPM
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          isCooldown ? "bg-amber-500" : "bg-sky-500 dark:bg-sky-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      isCooldown
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    }`}
                  >
                    {isCooldown
                      ? `COOLDOWN (${k.cooldownRemainingSec ?? 15}s)`
                      : "HEALTHY"}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditKey(k)}
                      aria-label={`Edit ${k.label}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 dark:border-slate-800 dark:hover:text-indigo-400"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(k)}
                      aria-label={`Delete ${k.label}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-800 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DeleteConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Provider API Key"
        itemName={pendingDelete?.label ?? ""}
        description="Any routes using this key will stop using it immediately."
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) await onDeleteKey(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
