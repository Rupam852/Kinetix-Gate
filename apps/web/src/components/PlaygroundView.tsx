"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Play, Terminal } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";

interface PlaygroundViewProps {
  gatewayUrl: string;
}

export function PlaygroundView({ gatewayUrl }: PlaygroundViewProps) {
  const [model, setModel] = useState("auto/fastest");
  const [customModel, setCustomModel] = useState("");
  const [virtualKey, setVirtualKey] = useState("");
  const [showVirtualKey, setShowVirtualKey] = useState(false);
  const [prompt, setPrompt] = useState(
    "Hello from Kinetix Gate! Reply in one short sentence."
  );
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState<string | null>(null);

  const resolvedModel =
    model === "__custom__" ? customModel.trim() || "auto/fastest" : model;

  const runLiveRequest = async () => {
    setLoading(true);
    setOutput(null);
    const endpoint = `${gatewayUrl.replace(/\/$/, "")}/chat/completions`;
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
      const text = await res.text();
      try {
        setOutput(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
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

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <section className="space-y-4 rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 lg:col-span-6">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50">
            Live OpenAI-Compatible Endpoint
          </h2>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="pg-model"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Target Model / Alias
            </label>
            <CustomSelect
              id="pg-model"
              className="mt-1.5"
              value={model}
              onChange={(val) => setModel(val)}
              options={[
                {
                  value: "auto/fastest",
                  label: "auto/fastest",
                  hint: "Speed & Availability",
                },
                {
                  value: "gemini-2.5-flash",
                  label: "gemini-2.5-flash",
                  hint: "Google Gemini",
                },
                {
                  value: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
                  label: "llama-3.3-70b-fp8",
                  hint: "Cloudflare Workers AI",
                },
                {
                  value: "openai/gpt-oss-120b",
                  label: "openai/gpt-oss-120b",
                  hint: "Groq",
                },
                {
                  value: "openrouter/free",
                  label: "openrouter/free",
                  hint: "OpenRouter",
                },
                {
                  value: "nvidia/nemotron-3-ultra-550b-a55b",
                  label: "nemotron-3-ultra-550b",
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
              App Virtual Key (Bearer kg_...)
            </label>
            <div className="relative mt-1.5">
              <input
                id="pg-vkey"
                type={showVirtualKey ? "text" : "password"}
                placeholder="kg_... (generate in App API Keys)"
                value={virtualKey}
                onChange={(e) => setVirtualKey(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-10 pl-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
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
              User Message
            </label>
            <textarea
              id="pg-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#131928] dark:text-slate-100 dark:focus:border-sky-400"
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={runLiveRequest}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-60 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{loading ? "Routing..." : "Send Live Request"}</span>
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D111C]/85 lg:col-span-6">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Live Gateway Response
        </div>
        <pre className="mt-3 max-h-[300px] overflow-auto rounded-xl border border-slate-200/80 bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-sky-300 dark:border-slate-800/80 dark:bg-[#07090E]/90">
          {output ??
            `// POST ${gatewayUrl.replace(/\/$/, "")}/chat/completions\n// Click "Send Live Request" to test your deployed gateway.`}
        </pre>
      </section>
    </div>
  );
}
