"use client";

import React, { useState } from "react";
import type { VirtualKeyEntry } from "@kinetix/shared";
import {
  Check,
  Copy,
  KeyRound,
  Pause,
  Play,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";

interface VirtualKeysViewProps {
  virtualKeys: VirtualKeyEntry[];
  gatewayUrl: string;
  onCreateKey: (name: string, rateLimitRpm: number) => Promise<string | null>;
  onToggleKey: (id: string, nextActive: boolean) => Promise<void>;
  onDeleteKey: (id: string) => Promise<void>;
}

export function VirtualKeysView({
  virtualKeys,
  gatewayUrl,
  onCreateKey,
  onToggleKey,
  onDeleteKey,
}: VirtualKeysViewProps) {
  const [name, setName] = useState("");
  const [rpm, setRpm] = useState(600);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const normalizedBaseUrl = gatewayUrl
    ? `${gatewayUrl.replace(/\/$/, "").replace(/\/v1$/, "")}/v1`
    : "https://your-gateway-worker.workers.dev/v1";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Application name is required.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const rawKey = await onCreateKey(name.trim(), Number(rpm) || 600);
      if (rawKey) {
        setRevealedKey(rawKey);
        setName("");
      } else {
        setError("Failed to generate virtual key. Check API connection.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create key");
    } finally {
      setCreating(false);
    }
  };

  const copyText = (text: string, which: "key" | "snippet") => {
    navigator.clipboard?.writeText(text);
    if (which === "key") {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } else {
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    }
  };

  const sdkSnippet = revealedKey
    ? `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${normalizedBaseUrl}",
  apiKey: "${revealedKey}",
});`
    : "";

  return (
    <div className="space-y-5">
      {/* Create App API Key Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
              Generate Application API Key
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Create a dedicated <code className="font-mono">kg_...</code>{" "}
              virtual key for each app, bot, or IDE with isolated rate limits.
            </p>
          </div>
          <span className="rounded-full bg-sky-500/12 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
            SHA-256 HASHED
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <div className="sm:col-span-6">
            <label
              htmlFor="vk-name"
              className="block font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-400"
            >
              Application Name
            </label>
            <input
              id="vk-name"
              type="text"
              placeholder="e.g. Support Chatbot, Mobile App, Cursor IDE"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#131928] dark:text-slate-100 dark:focus:border-sky-400"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="vk-rpm"
              className="block font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-400"
            >
              Rate Limit (RPM)
            </label>
            <input
              id="vk-rpm"
              type="number"
              min={1}
              max={100000}
              value={rpm}
              onChange={(e) => setRpm(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#131928] dark:text-slate-100 dark:focus:border-sky-400"
            />
          </div>

          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-sky-500 disabled:opacity-50 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{creating ? "Generating..." : "Create App Key"}</span>
            </button>
          </div>
        </form>

        {error && (
          <p className="mt-3 font-mono text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
      </section>

      {/* One-time reveal banner */}
      {revealedKey && (
        <section className="rounded-2xl border border-emerald-500/40 bg-emerald-50/90 p-5 shadow-xs dark:border-emerald-500/35 dark:bg-emerald-950/25">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <ShieldAlert className="h-4 w-4" />
                <span>SAVE THIS KEY NOW — IT WILL NOT BE SHOWN AGAIN</span>
              </div>
              <p className="mt-1 text-xs text-emerald-900/80 dark:text-emerald-200/80">
                Copy this key into your application environment variables. Only
                its SHA-256 hash is stored in D1.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRevealedKey(null)}
              className="font-mono text-[11px] font-semibold text-emerald-800 underline dark:text-emerald-300"
            >
              Dismiss
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-white/90 px-3.5 py-2.5 dark:bg-[#0A0E17]">
            <code className="break-all font-mono text-xs font-semibold text-slate-900 dark:text-emerald-300">
              {revealedKey}
            </code>
            <button
              type="button"
              onClick={() => copyText(revealedKey, "key")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-mono text-[11px] font-semibold text-white hover:bg-emerald-500"
            >
              {copiedKey ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Key</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-3 rounded-xl border border-emerald-500/25 bg-slate-950 p-3.5 text-slate-100">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold text-slate-400">
                OPENAI SDK QUICKSTART
              </span>
              <button
                type="button"
                onClick={() => copyText(sdkSnippet, "snippet")}
                className="inline-flex items-center gap-1 font-mono text-[10px] text-sky-400 hover:text-sky-300"
              >
                {copiedSnippet ? (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-sky-200">
              {sdkSnippet}
            </pre>
          </div>
        </section>
      )}

      {/* Existing Virtual Keys List */}
      <section className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85">
        <div className="flex items-center justify-between">
          <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-slate-900 dark:text-slate-50">
            Active Application Keys ({virtualKeys.length})
          </h3>
        </div>

        {virtualKeys.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-8 text-center dark:border-slate-800 dark:bg-[#131928]/40">
            <KeyRound className="mx-auto mb-2.5 h-6 w-6 text-slate-400 dark:text-slate-500" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No application keys created yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Create your first app key above to authenticate requests sent to
              your gateway.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {virtualKeys.map((vk) => (
              <div
                key={vk.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/85 px-4 py-3 dark:border-slate-800/80 dark:bg-[#131928]/70"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {vk.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold ${
                        vk.isActive
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {vk.isActive ? "ACTIVE" : "PAUSED"}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{vk.keyPrefix}</span>
                    <span>•</span>
                    <span>{vk.rateLimitRpm} RPM</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleKey(vk.id, !vk.isActive)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-sky-500/40 dark:border-slate-700 dark:bg-[#0D111C] dark:text-slate-300"
                  >
                    {vk.isActive ? (
                      <>
                        <Pause className="h-3 w-3" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" />
                        <span>Resume</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteKey(vk.id)}
                    aria-label={`Delete ${vk.name}`}
                    className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-500 transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-[#0D111C] dark:text-slate-400 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
