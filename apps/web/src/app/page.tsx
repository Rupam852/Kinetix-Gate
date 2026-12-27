"use client";

import React, { useEffect, useState } from "react";
import type {
  ActivityLogEntry,
  ApiKeyPoolEntry,
  RoutingStrategy,
} from "@kinetix/shared";
import { Check, Copy, Pause, Play, Plus } from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { CommandCenterView } from "@/components/CommandCenterView";
import { PlaygroundView } from "@/components/PlaygroundView";
import { ProviderPoolsView } from "@/components/ProviderPoolsView";
import { RoutingPolicyView } from "@/components/RoutingPolicyView";
import { Sidebar, type NavTab } from "@/components/Sidebar";
import {
  INITIAL_LOGS,
  KEY_POOL,
  PROVIDERS,
} from "@/data/mockGatewayData";

const CONTROL_API_URL = process.env.NEXT_PUBLIC_CONTROL_API_URL ?? "";
const GATEWAY_URL =
  process.env.NEXT_PUBLIC_GATEWAY_URL ?? "https://gate.kinetix.ai/v1";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [motionPaused, setMotionPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [strategy, setStrategy] =
    useState<RoutingStrategy>("speed-availability");
  const [keys, setKeys] = useState<ApiKeyPoolEntry[]>(KEY_POOL);
  const [logs, setLogs] = useState<ActivityLogEntry[]>(INITIAL_LOGS);
  const [isLiveApi, setIsLiveApi] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKeyLabel, setNewKeyLabel] = useState("");
  const [newKeySecret, setNewKeySecret] = useState("");
  const [newKeyProvider, setNewKeyProvider] = useState<
    "gemini" | "cloudflare" | "grok" | "openrouter"
  >("gemini");

  useEffect(() => {
    if (!CONTROL_API_URL) return;
    let active = true;

    fetch(`${CONTROL_API_URL}/api/overview`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setIsLiveApi(true);
        if (Array.isArray(data.keys) && data.keys.length > 0) {
          setKeys(
            data.keys.map((k: ApiKeyPoolEntry) => ({
              ...k,
              rpmUsed: k.rpmUsed ?? 0,
              state: k.state ?? "HEALTHY",
            }))
          );
        }
        if (Array.isArray(data.logs) && data.logs.length > 0) {
          setLogs(data.logs);
        }
        if (data.policy?.strategy) {
          setStrategy(data.policy.strategy);
        }
      })
      .catch(() => {
        // Keep demo preview state when Control API is not running locally
      });

    const sse = new EventSource(`${CONTROL_API_URL}/api/logs/stream`);
    sse.addEventListener("logs", (ev) => {
      try {
        const incoming = JSON.parse(ev.data) as ActivityLogEntry[];
        if (Array.isArray(incoming) && incoming.length > 0) {
          setLogs((prev) => [...incoming, ...prev].slice(0, 50));
        }
      } catch {
        // Ignore malformed SSE frame
      }
    });

    return () => {
      active = false;
      sse.close();
    };
  }, []);

  const copyEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(GATEWAY_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleStrategyChange = async (next: RoutingStrategy) => {
    setStrategy(next);
    if (!CONTROL_API_URL) return;
    try {
      await fetch(`${CONTROL_API_URL}/api/policy`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ strategy: next }),
      });
    } catch {
      // Non-blocking in demo mode
    }
  };

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyLabel.trim()) return;

    if (CONTROL_API_URL && newKeySecret.trim()) {
      try {
        const res = await fetch(`${CONTROL_API_URL}/api/keys`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            providerId: newKeyProvider,
            label: newKeyLabel.trim(),
            rawKey: newKeySecret.trim(),
          }),
        });
        if (res.ok) {
          const created = (await res.json()) as ApiKeyPoolEntry;
          setKeys((prev) => [
            { ...created, rpmUsed: 0, state: "HEALTHY" },
            ...prev,
          ]);
          setNewKeyLabel("");
          setNewKeySecret("");
          setShowAddModal(false);
          return;
        }
      } catch {
        // Fall through to local state update
      }
    }

    setKeys((prev) => [
      {
        id: `key-${Date.now()}`,
        label: newKeyLabel.trim(),
        providerId: newKeyProvider,
        maskedKey: "kg_••••new1",
        environment: "PROD",
        rpmUsed: 0,
        rpmLimit: 2000,
        weightPct: 25,
        state: "HEALTHY",
      },
      ...prev,
    ]);
    setNewKeyLabel("");
    setNewKeySecret("");
    setShowAddModal(false);
  };

  const pageMeta: Record<NavTab, { title: string; subtitle: string }> = {
    overview: {
      title: "Command Center",
      subtitle:
        "Unified OpenAI-compatible gateway with sub-second multi-key failover",
    },
    pools: {
      title: "Multi-Key Provider Pools",
      subtitle:
        "Multiply rate-limit headroom, isolate environments, and track per-key health",
    },
    routing: {
      title: "Routing & Failover Policy",
      subtitle:
        "Configure dynamic load balancing and automatic 429/5xx circuit breakers",
    },
    activity: {
      title: "Live Activity Stream",
      subtitle:
        "Real-time telemetry across Cloudflare Edge Workers & Render nodes",
    },
    playground: {
      title: "API Playground",
      subtitle: "Test unified /v1/chat/completions routing and failover hops",
    },
  };

  return (
    <div
      className={`relative min-h-screen w-full ${
        motionPaused ? "motion-paused" : ""
      }`}
    >
      <AmbientBackground />

      <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          providerCount={PROVIDERS.length}
        />

        <main className="flex-1 px-5 py-6 sm:px-8">
          {/* Top Header */}
          <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-slate-50 sm:text-[26px]">
                {pageMeta[activeTab].title}
              </h1>
              <p className="mt-1 text-[13px] text-slate-400">
                {pageMeta[activeTab].subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* WCAG 2.2.2 Motion Pause/Play Control */}
              <button
                type="button"
                onClick={() => setMotionPaused((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0D111C]/90 px-3 py-2 font-mono text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100"
              >
                {motionPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-sky-400" />
                    <span>Play Motion</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-slate-400" />
                    <span>Pause Motion</span>
                  </>
                )}
              </button>

              {/* Endpoint Pill */}
              <button
                type="button"
                onClick={copyEndpoint}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0D111C]/90 px-3 py-2 font-mono text-xs text-slate-200 transition-colors hover:border-slate-700"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isLiveApi ? "bg-emerald-400" : "bg-sky-400"
                  }`}
                />
                <span>{GATEWAY_URL}</span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                )}
              </button>

              {/* Primary CTA */}
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.25)] transition-colors hover:bg-sky-300"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Provider Key</span>
              </button>
            </div>
          </header>

          {/* Active View */}
          {(activeTab === "overview" || activeTab === "activity") && (
            <CommandCenterView
              providers={PROVIDERS}
              logs={logs}
              onOpenPools={() => setActiveTab("pools")}
            />
          )}
          {activeTab === "pools" && <ProviderPoolsView keys={keys} />}
          {activeTab === "routing" && (
            <RoutingPolicyView
              strategy={strategy}
              onChangeStrategy={handleStrategyChange}
            />
          )}
          {activeTab === "playground" && <PlaygroundView />}
        </main>
      </div>

      {/* Add Key Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-key-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleAddKey}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-800 bg-[#0D111C] p-6 shadow-2xl"
          >
            <h2
              id="add-key-title"
              className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-50"
            >
              Add Provider API Key
            </h2>
            <div>
              <label
                htmlFor="key-provider"
                className="block font-mono text-[11px] text-slate-400"
              >
                Provider
              </label>
              <select
                id="key-provider"
                value={newKeyProvider}
                onChange={(e) =>
                  setNewKeyProvider(
                    e.target.value as
                      | "gemini"
                      | "cloudflare"
                      | "grok"
                      | "openrouter"
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-800 bg-[#141A29] px-3 py-2 text-xs text-slate-100"
              >
                <option value="gemini">Google Gemini</option>
                <option value="cloudflare">Cloudflare Workers AI</option>
                <option value="grok">Grok (xAI)</option>
                <option value="openrouter">OpenRouter</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="key-label"
                className="block font-mono text-[11px] text-slate-400"
              >
                Key Label
              </label>
              <input
                id="key-label"
                type="text"
                placeholder="e.g. prod-gemini-primary-03"
                value={newKeyLabel}
                onChange={(e) => setNewKeyLabel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-[#141A29] px-3 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                required
              />
            </div>
            <div>
              <label
                htmlFor="key-secret"
                className="block font-mono text-[11px] text-slate-400"
              >
                API Key (Encrypted via AES-256-GCM)
              </label>
              <input
                id="key-secret"
                type="password"
                placeholder="Paste provider API key (optional in demo)"
                value={newKeySecret}
                onChange={(e) => setNewKeySecret(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-[#141A29] px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/60"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300"
              >
                Save to Vault
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
