"use client";

import React, { useState } from "react";
import { Check, Copy, Eye, EyeOff, Play, Terminal } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";

interface PlaygroundViewProps {
  gatewayUrl: string;
}

interface ParsedMeta {
  status: number;
  latencyMs: number;
  model?: string;
  tokens?: number;
  reply?: string;
}

export function PlaygroundView({ gatewayUrl }: PlaygroundViewProps) {
  const [model, setModel] = useState("");
  const [customModel, setCustomModel] = useState("");
  const [virtualKey, setVirtualKey] = useState("");
  const [showVirtualKey, setShowVirtualKey] = useState(false);
  const [prompt, setPrompt] = useState(
    "Hello from Kinetix Gate! Reply in one short sentence."
  );
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const [meta, setMeta] = useState<ParsedMeta | null>(null);
  const [copied, setCopied] = useState(false);

  const resolvedModel = model === "__custom__" ? customModel.trim() : model;

  const runLiveRequest = async () => {
    if (!resolvedModel) {
      setMeta(null);
      setOutput("Please choose a target model first.");
      return;
    }
    setLoading(true);
    setOutput(null);
    setMeta(null);
    const endpoint = `${gatewayUrl.replace(/\/$/, "")}/chat/completions`;
    const startedAt = Date.now();
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (virtualKey.trim()) {
        headers.Authorization = `Bearer ${virtualKey.trim()}`;
      }
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: resolvedModel,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const latencyMs = Date.now() - startedAt;
      const text = await res.text();
      try {
        const json = JSON.parse(text);
        setMeta({
          status: res.status,
          latencyMs,
          model: json.model,
          tokens: json.usage?.total_tokens,
          reply: json.choices?.[0]?.message?.content,
        });
        setOutput(JSON.stringify(json, null, 2));
      } catch {
        setMeta({ status: res.status, latencyMs });
        setOutput(text);
      }
    } catch (err) {
      setOutput(
        `Request failed: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setLoading(false);
    }
  };

  const copyResponse = async () => {
    if (!output || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Request Builder */}
      <section className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90 lg:col-span-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
                Request Builder
              </h2>
            </div>
            <span className="rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              POST /v1/chat/completions
            </span>
          </div>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="pg-model"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Target Model
              </label>
              <CustomSelect
                id="pg-model"
                className="mt-1.5"
                value={model}
                placeholder="Choose Model"
                onChange={(val) => setModel(val)}
                options={[
                  {
                    value: "auto/fastest",
                    label: "auto/fastest",
                    hint: "Smart Routing",
                  },
                  {
                    value: "gemini-3-flash-preview",
                    label: "gemini-3-flash-preview",
                    hint: "Google Gemini",
                  },
                  {
                    value: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
                    label: "llama-3.3-70b-fp8",
                    hint: "Cloudflare Workers AI",
                  },
                  {
                    value: "openrouter/free",
                    label: "openrouter/free",
                    hint: "OpenRouter",
                  },
                  {
                    value: "nvidia/nemotron-3.5-super-vl-120b-a12b",
                    label: "nemotron-3.5-super-vl-120b",
                    hint: "NVIDIA NIM",
                  },
                  {
                    value: "__custom__",
                    label: "Custom Model (Type your own)",
                  },
                ]}
              />
              {model === "__custom__" && (
                <input
                  type="text"
                  placeholder="Enter custom model name"
                  value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="pg-vkey"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                App API Key
              </label>
              <div className="relative mt-1.5">
                <input
                  id="pg-vkey"
                  type={showVirtualKey ? "text" : "password"}
                  placeholder="Paste kg_... key from App API Keys"
                  value={virtualKey}
                  onChange={(e) => setVirtualKey(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-10 pl-3.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => setShowVirtualKey((v) => !v)}
                  aria-label={showVirtualKey ? "Hide virtual key" : "Show virtual key"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showVirtualKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="pg-prompt"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Message
              </label>
              <textarea
                id="pg-prompt"
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={runLiveRequest}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-500 disabled:opacity-50 sm:w-auto"
        >
          <Play className="h-3.5 w-3.5" />
          <span>{loading ? "Sending..." : "Send Request"}</span>
        </button>
      </section>

      {/* Right: Response Inspector */}
      <section className="flex flex-col rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0f172a]/90 lg:col-span-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
              Response
            </h2>
            {meta ? (
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  meta.status >= 200 && meta.status < 300
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                }`}
              >
                {meta.status} • {meta.latencyMs} ms
                {meta.tokens ? ` • ${meta.tokens} tok` : ""}
              </span>
            ) : (
              <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                Ready
              </span>
            )}
          </div>

          {output && (
            <button
              type="button"
              onClick={copyResponse}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-500/40 dark:border-slate-700 dark:bg-[#141e36] dark:text-slate-300"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>
          )}
        </div>

        {meta?.reply && (
          <div className="mb-3 rounded-xl border border-indigo-500/25 bg-indigo-50/70 p-3.5 text-xs leading-relaxed text-slate-900 dark:border-indigo-400/25 dark:bg-indigo-500/10 dark:text-slate-100">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
              Assistant Reply {meta.model ? `• ${meta.model}` : ""}
            </div>
            <p className="whitespace-pre-wrap">{meta.reply}</p>
          </div>
        )}

        <pre className="min-h-[240px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200/80 bg-[#0a1128] p-4 font-mono text-[11px] leading-relaxed text-indigo-100 dark:border-slate-800">
          {loading
            ? "Routing request across your active provider pool..."
            : output ??
              '{\n  "status": "ready",\n  "message": "Select a model, paste your App API Key, and click Send Request."\n}'}
        </pre>
      </section>
    </div>
  );
}
