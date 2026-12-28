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
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { DeleteConfirmModal } from "@/components/DeleteConfirmModal";

interface VirtualKeysViewProps {
  virtualKeys: VirtualKeyEntry[];
  loading?: boolean;
  gatewayUrl: string;
  onCreateKey: (name: string, rateLimitRpm: number) => Promise<string | null>;
  onToggleKey: (id: string, nextActive: boolean) => Promise<void>;
  onDeleteKey: (id: string) => Promise<void>;
}

const RPM_PRESETS = [60, 300, 600, 2000];
const APP_PRESETS = ["Support Chatbot", "Mobile App", "Cursor IDE", "Backend API"];

export function VirtualKeysView({
  virtualKeys,
  loading = false,
  gatewayUrl,
  onCreateKey,
  onToggleKey,
  onDeleteKey,
}: VirtualKeysViewProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState("");
  const [rpm, setRpm] = useState(600);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [snippetLang, setSnippetLang] = useState<"js" | "py" | "curl" | "env">("js");
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedBaseUrl, setCopiedBaseUrl] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [guideKeyId, setGuideKeyId] = useState<string | null>(null);
  const [pendingDeleteKey, setPendingDeleteKey] =
    useState<VirtualKeyEntry | null>(null);

  const normalizedBaseUrl = gatewayUrl
    ? `${gatewayUrl.replace(/\/$/, "").replace(/\/v1$/, "")}/v1`
    : "https://your-gateway-worker.workers.dev/v1";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter an application name.");
      return;
    }
    const safeRpm = Math.max(1, Number(rpm) || 600);
    setCreating(true);
    setError(null);
    try {
      const rawKey = await onCreateKey(name.trim(), safeRpm);
      if (rawKey) {
        setRevealedKey(rawKey);
        setName("");
        setRpm(600);
        setShowCreateModal(false);
      } else {
        setError("Failed to generate virtual key. Check API connection.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create key");
    } finally {
      setCreating(false);
    }
  };

  const copyText = (text: string, which: "key" | "base" | "snippet") => {
    navigator.clipboard?.writeText(text);
    if (which === "key") {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } else if (which === "base") {
      setCopiedBaseUrl(true);
      setTimeout(() => setCopiedBaseUrl(false), 1800);
    } else {
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    }
  };

  const buildSnippet = (apiKeyPlaceholder: string) => {
    if (snippetLang === "js") {
      return `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${normalizedBaseUrl}",
  apiKey: "${apiKeyPlaceholder}",
});`;
    }
    if (snippetLang === "py") {
      return `from openai import OpenAI

client = OpenAI(
    base_url="${normalizedBaseUrl}",
    api_key="${apiKeyPlaceholder}",
)`;
    }
    if (snippetLang === "env") {
      return `OPENAI_BASE_URL=${normalizedBaseUrl}
OPENAI_API_KEY=${apiKeyPlaceholder}`;
    }
    return `curl ${normalizedBaseUrl}/chat/completions \\
  -H "Authorization: Bearer ${apiKeyPlaceholder}" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"auto/fastest","messages":[{"role":"user","content":"Hello!"}]}'`;
  };

  const sdkSnippet = revealedKey ? buildSnippet(revealedKey) : "";

  return (
    <div className="space-y-5">
      {/* Clean Action Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 dark:border-indigo-400/25 dark:bg-indigo-500/15">
            <KeyRound className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                Application Keys
              </h2>
              <span className="rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                {virtualKeys.length} total
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Issue dedicated <code className="font-mono">kg_...</code> keys
              for each app with isolated RPM limits and instant revocation.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowCreateModal(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          <span>Create App Key</span>
        </button>
      </section>

      {/* One-time reveal banner */}
      {revealedKey && (
        <section className="rounded-2xl border border-emerald-500/40 bg-emerald-50/90 p-5 shadow-xs dark:border-emerald-500/35 dark:bg-emerald-950/25">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <ShieldAlert className="h-4 w-4" />
                <span>Save this key now — it will not be shown again</span>
              </div>
              <p className="mt-1 text-xs text-emerald-900/80 dark:text-emerald-200/80">
                Paste this key into your app config. Only its SHA-256 hash is
                stored in D1.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRevealedKey(null)}
              className="text-xs font-semibold text-emerald-800 underline dark:text-emerald-300"
            >
              Dismiss
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {/* Step 1: Base URL */}
            <div>
              <div className="mb-1 text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                1. Gateway Base URL (paste into your app&apos;s Base URL / Endpoint)
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-white/95 px-3.5 py-2.5 dark:bg-[#030712]">
                <code className="break-all font-mono text-xs font-semibold text-slate-900 dark:text-indigo-300">
                  {normalizedBaseUrl}
                </code>
                <button
                  type="button"
                  onClick={() => copyText(normalizedBaseUrl, "base")}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  {copiedBaseUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Step 2: API Key */}
            <div>
              <div className="mb-1 text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                2. Your Application API Key
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-white/95 px-3.5 py-2.5 dark:bg-[#030712]">
                <code className="break-all font-mono text-xs font-semibold text-slate-900 dark:text-emerald-300">
                  {revealedKey}
                </code>
                <button
                  type="button"
                  onClick={() => copyText(revealedKey, "key")}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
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
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-emerald-500/25 bg-[#0a1128] p-3.5 text-slate-100">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-slate-900/80 p-0.5">
                {(
                  [
                    { id: "js", label: "Node.js" },
                    { id: "py", label: "Python" },
                    { id: "curl", label: "cURL" },
                    { id: "env", label: ".env" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSnippetLang(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      snippetLang === tab.id
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => copyText(sdkSnippet, "snippet")}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-indigo-200"
              >
                {copiedSnippet ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-indigo-200">
              {sdkSnippet}
            </pre>
          </div>
        </section>
      )}

      {/* Existing Virtual Keys List */}
      <section className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50/85 px-4 py-3.5 dark:border-slate-800/80 dark:bg-[#141e36]/70"
              >
                <div className="space-y-2">
                  <div className="h-4 w-36 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-48 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800/80" />
                </div>
                <div className="flex gap-2">
                  <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                  <div className="h-7 w-16 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : virtualKeys.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-10 text-center dark:border-slate-800 dark:bg-[#141e36]/40">
            <KeyRound className="mx-auto mb-3 h-7 w-7 text-indigo-500/70" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No application keys created yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Create your first app key to authenticate requests sent to your
              gateway endpoint.
            </p>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setShowCreateModal(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create First Key</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {virtualKeys.map((vk) => {
              const showGuide = guideKeyId === vk.id;
              return (
                <div
                  key={vk.id}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/85 px-4 py-3 transition-colors hover:border-indigo-500/30 dark:border-slate-800/80 dark:bg-[#141e36]/70"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {vk.name}
                        </span>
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
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <code className="font-mono text-[11px]">
                          {vk.keyPrefix}
                        </code>
                        <span>•</span>
                        <span>{vk.rateLimitRpm.toLocaleString()} RPM</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setGuideKeyId(showGuide ? null : vk.id)
                        }
                        className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-500/15 dark:text-indigo-300"
                      >
                        {showGuide ? "Hide Setup" : "How to Use"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleKey(vk.id, !vk.isActive)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-500/40 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-300"
                      >
                        {vk.isActive ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span>Resume</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteKey(vk)}
                        aria-label={`Delete ${vk.name}`}
                        className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-500 transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-400 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {showGuide && (
                    <div className="mt-3 space-y-2.5 border-t border-slate-200/80 pt-3 dark:border-slate-700/70">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#0f172a]">
                        <div className="min-w-0">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            Gateway Base URL
                          </div>
                          <code className="break-all font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                            {normalizedBaseUrl}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(normalizedBaseUrl, "base")}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                        >
                          <Copy className="h-3 w-3" />
                          <span>{copiedBaseUrl ? "Copied" : "Copy URL"}</span>
                        </button>
                      </div>
                      <pre className="overflow-x-auto rounded-lg bg-[#0a1128] p-3 font-mono text-[11px] leading-relaxed text-indigo-200">
                        {buildSnippet("<YOUR_SAVED_KG_KEY>")}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Create App Key Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-vkey-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/70"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3
                  id="create-vkey-title"
                  className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50"
                >
                  Create Application Key
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label
                htmlFor="vk-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Application Name
              </label>
              <input
                id="vk-name"
                type="text"
                autoFocus
                placeholder="Enter application name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {APP_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setName(preset)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-indigo-500/40 hover:text-indigo-600 dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-400 dark:hover:text-indigo-300"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="vk-rpm"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Rate Limit (Requests / min)
                </label>
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {rpm.toLocaleString()} RPM
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-4 gap-2">
                {RPM_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRpm(preset)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                      rpm === preset
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-500/40 dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-300"
                    }`}
                  >
                    {preset.toLocaleString()}
                  </button>
                ))}
              </div>
              <input
                id="vk-rpm"
                type="number"
                min={1}
                max={100000}
                value={rpm || ""}
                onChange={(e) => setRpm(Math.max(1, Number(e.target.value) || 1))}
                placeholder="Custom RPM"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-500 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{creating ? "Generating..." : "Generate Key"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <DeleteConfirmModal
        open={Boolean(pendingDeleteKey)}
        title="Delete Application Key"
        itemName={pendingDeleteKey?.name ?? ""}
        description="Applications using this key will immediately receive 401 Unauthorized."
        onCancel={() => setPendingDeleteKey(null)}
        onConfirm={async () => {
          if (pendingDeleteKey) await onDeleteKey(pendingDeleteKey.id);
          setPendingDeleteKey(null);
        }}
      />
    </div>
  );
}
