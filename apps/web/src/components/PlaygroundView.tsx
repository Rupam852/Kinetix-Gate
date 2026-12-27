"use client";

import React, { useState } from "react";
import { Play, Terminal } from "lucide-react";

export function PlaygroundView() {
  const [model, setModel] = useState("auto/fastest");
  const [prompt, setPrompt] = useState(
    "Explain how Kinetix Gate eliminates 429 rate-limit downtime."
  );
  const [output, setOutput] = useState<string | null>(null);

  const runSimulation = () => {
    setOutput(
      JSON.stringify(
        {
          id: "kg-chatcmpl-9f2a1c",
          object: "chat.completion",
          model,
          kinetix_meta: {
            routed_provider: "google-gemini",
            masked_key: "AIza••••9a4f",
            failover_hops: 0,
            ttfb_ms: 92,
            edge_worker: "gateway-worker-sin",
          },
          choices: [
            {
              index: 0,
              message: {
                role: "assistant",
                content:
                  "Kinetix Gate pools multiple API keys per provider in Redis and intercepts HTTP 429/5xx at the edge, rotating to the next healthy key or fallback provider in <5ms with zero dropped client requests.",
              },
            },
          ],
        },
        null,
        2
      )
    );
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <section className="space-y-4 rounded-2xl border border-slate-800/80 bg-[#0D111C]/80 p-5 backdrop-blur-md lg:col-span-6">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-sky-400" />
          <h2 className="text-[15px] font-semibold text-slate-50">
            Unified OpenAI-Compatible Endpoint
          </h2>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="pg-model"
              className="block font-mono text-[11px] font-semibold text-slate-400"
            >
              Target Model / Alias
            </label>
            <select
              id="pg-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#131928] px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              <option value="auto/fastest">
                auto/fastest (Speed &amp; Availability)
              </option>
              <option value="gemini-2.5-pro">gemini-2.5-pro</option>
              <option value="llama-3.3-70b-fp8">
                llama-3.3-70b-fp8 (Cloudflare AI)
              </option>
              <option value="grok-3-fast">grok-3-fast (xAI)</option>
              <option value="claude-3.7-sonnet">
                claude-3.7-sonnet (OpenRouter)
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pg-prompt"
              className="block font-mono text-[11px] font-semibold text-slate-400"
            >
              User Message
            </label>
            <textarea
              id="pg-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#131928] p-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={runSimulation}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Test Gateway Route</span>
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800/80 bg-[#0D111C]/80 p-5 backdrop-blur-md lg:col-span-6">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Response &amp; Routing Telemetry
        </div>
        <pre className="mt-3 max-h-[300px] overflow-auto rounded-xl border border-slate-800/80 bg-[#07090E]/90 p-4 font-mono text-[11px] leading-relaxed text-sky-300">
          {output ??
            `// POST https://gate.kinetix.ai/v1/chat/completions\n// Click "Test Gateway Route" to inspect routing metadata.`}
        </pre>
      </section>
    </div>
  );
}
