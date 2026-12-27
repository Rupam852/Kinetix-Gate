"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type {
  ActivityLogEntry,
  ApiKeyPoolEntry,
  ProviderId,
  ProviderSummary,
  RoutingStrategy,
} from "@kinetix/shared";
import { Check, Copy, LogOut, Pause, Play, Plus, User } from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { CommandCenterView } from "@/components/CommandCenterView";
import { PlaygroundView } from "@/components/PlaygroundView";
import { ProviderPoolsView } from "@/components/ProviderPoolsView";
import { RoutingPolicyView } from "@/components/RoutingPolicyView";
import { Sidebar, type NavTab } from "@/components/Sidebar";

const CONTROL_API_URL = process.env.NEXT_PUBLIC_CONTROL_API_URL ?? "";
const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL ?? "";

interface SessionUser {
  sub: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  provider: "github" | "google";
}

interface RawProviderRow {
  id: ProviderId;
  name: string;
  defaultModel: string;
  enabled: boolean;
}

interface RawLogRow {
  id: string;
  createdAt?: string | number;
  model: string;
  providerRoute: string;
  maskedKey: string;
  statusCode: number;
  recoveredFrom?: number | null;
  failoverHops: number;
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
  costUsd: number;
}

function mapLog(r: RawLogRow): ActivityLogEntry {
  const dt = r.createdAt ? new Date(r.createdAt) : new Date();
  return {
    id: r.id,
    timestamp: dt.toLocaleTimeString("en-GB", { hour12: false }),
    model: r.model,
    providerRoute: r.providerRoute,
    maskedKey: r.maskedKey,
    statusCode: r.statusCode,
    recoveredFrom: r.recoveredFrom ?? undefined,
    failoverHops: r.failoverHops,
    latencyMs: r.latencyMs,
    tokens: (r.promptTokens ?? 0) + (r.completionTokens ?? 0),
    costUsd: Number(r.costUsd ?? 0),
  };
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [motionPaused, setMotionPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [strategy, setStrategy] =
    useState<RoutingStrategy>("speed-availability");
  const [rawProviders, setRawProviders] = useState<RawProviderRow[]>([]);
  const [keys, setKeys] = useState<ApiKeyPoolEntry[]>([]);
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [isLiveApi, setIsLiveApi] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKeyLabel, setNewKeyLabel] = useState("");
  const [newKeySecret, setNewKeySecret] = useState("");
  const [newKeyProvider, setNewKeyProvider] = useState<ProviderId>("gemini");
  const [savingKey, setSavingKey] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    // Capture OAuth token from URL if redirected back from GitHub/Google callback
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("token");
    if (urlToken) {
      localStorage.setItem("kinetix_session", urlToken);
      window.history.replaceState({}, "", "/dashboard");
    }

    const storedToken = localStorage.getItem("kinetix_session");
    if (!storedToken) {
      window.location.replace("/");
      return;
    }

    if (CONTROL_API_URL) {
      fetch(`${CONTROL_API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${storedToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.user) {
            setUser(data.user);
            setAuthChecking(false);
          } else {
            localStorage.removeItem("kinetix_session");
            window.location.replace("/");
          }
        })
        .catch(() => {
          window.location.replace("/");
        });
    } else {
      setAuthChecking(false);
    }

    if (!CONTROL_API_URL) return;
    let active = true;

    fetch(`${CONTROL_API_URL}/api/overview`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setIsLiveApi(true);
        if (Array.isArray(data.providers)) setRawProviders(data.providers);
        if (Array.isArray(data.keys)) {
          setKeys(
            data.keys.map((k: ApiKeyPoolEntry) => ({
              ...k,
              rpmUsed: k.rpmUsed ?? 0,
              state: k.state ?? "HEALTHY",
            }))
          );
        }
        if (Array.isArray(data.logs)) setLogs(data.logs.map(mapLog));
        if (data.policy?.strategy) setStrategy(data.policy.strategy);
      })
      .catch(() => setIsLiveApi(false));

    const sse = new EventSource(`${CONTROL_API_URL}/api/logs/stream`);
    sse.addEventListener("logs", (ev) => {
      try {
        const incoming = (JSON.parse(ev.data) as RawLogRow[]).map(mapLog);
        if (incoming.length > 0) {
          setLogs((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const unique = incoming.filter((i) => !seen.has(i.id));
            return [...unique, ...prev].slice(0, 50);
          });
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

  const providerSummaries: ProviderSummary[] = rawProviders.map((p) => {
    const pKeys = keys.filter((k) => k.providerId === p.id);
    const healthyCount = pKeys.filter((k) => k.state === "HEALTHY").length;
    const pLogs = logs.filter((l) =>
      l.providerRoute.toLowerCase().includes(p.id)
    );
    const avgLat =
      pLogs.length > 0
        ? Math.round(
            pLogs.reduce((acc, l) => acc + l.latencyMs, 0) / pLogs.length
          )
        : 0;
    return {
      id: p.id,
      name: p.name,
      model: p.defaultModel,
      healthyKeys: healthyCount,
      totalKeys: pKeys.length,
      p50LatencyMs: avgLat,
      uptimePct: 100,
      status:
        pKeys.length > 0 && healthyCount === 0 ? "COOLDOWN" : "HEALTHY",
    };
  });

  const copyEndpoint = async () => {
    if (!GATEWAY_URL) return;
    try {
      await navigator.clipboard.writeText(GATEWAY_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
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
    } catch {}
  };

  const handleDeleteKey = async (id: string) => {
    setKeys((prev) => prev.filter((k) => k.id !== id));
    if (!CONTROL_API_URL) return;
    try {
      await fetch(`${CONTROL_API_URL}/api/keys/${id}`, { method: "DELETE" });
    } catch {}
  };

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyLabel.trim() || !newKeySecret.trim() || !CONTROL_API_URL) {
      setFormError("Please enter both a label and a valid API key.");
      return;
    }
    setSavingKey(true);
    setFormError(null);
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
      if (!res.ok) {
        const err = await res.text();
        setFormError(err || "Failed to save key");
        return;
      }
      const created = (await res.json()) as ApiKeyPoolEntry;
      setKeys((prev) => [
        { ...created, rpmUsed: 0, state: "HEALTHY" },
        ...prev,
      ]);
      setNewKeyLabel("");
      setNewKeySecret("");
      setShowAddModal(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSavingKey(false);
    }
  };

  const signOut = () => {
    localStorage.removeItem("kinetix_session");
    setUser(null);
    window.location.replace("/");
  };

  if (authChecking) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center bg-[#07090E] text-slate-300">
        <AmbientBackground />
        <div className="relative z-10 font-mono text-xs text-sky-400">
          Verifying session...
        </div>
      </div>
    );
  }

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
          providerCount={providerSummaries.length}
        />

        <main className="flex-1 px-5 py-6 sm:px-8">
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

              <button
                type="button"
                onClick={copyEndpoint}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0D111C]/90 px-3 py-2 font-mono text-xs text-slate-200 transition-colors hover:border-slate-700"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isLiveApi ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span>{GATEWAY_URL || "Set NEXT_PUBLIC_GATEWAY_URL"}</span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.25)] transition-colors hover:bg-sky-300"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Provider Key</span>
              </button>

              {user ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0D111C]/90 px-2.5 py-1.5 text-xs text-slate-200">
                  <User className="h-3.5 w-3.5 text-sky-400" />
                  <span className="max-w-[120px] truncate font-medium">
                    {user.name}
                  </span>
                  <button
                    type="button"
                    onClick={signOut}
                    aria-label="Sign out"
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/"
                  className="rounded-lg border border-slate-800 bg-[#0D111C]/90 px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-slate-100"
                >
                  Sign In
                </Link>
              )}
            </div>
          </header>

          {(activeTab === "overview" || activeTab === "activity") && (
            <CommandCenterView
              providers={providerSummaries}
              logs={logs}
              totalKeysCount={keys.length}
              strategyLabel={strategy}
              onOpenPools={() => setActiveTab("pools")}
            />
          )}
          {activeTab === "pools" && (
            <ProviderPoolsView keys={keys} onDeleteKey={handleDeleteKey} />
          )}
          {activeTab === "routing" && (
            <RoutingPolicyView
              strategy={strategy}
              onChangeStrategy={handleStrategyChange}
            />
          )}
          {activeTab === "playground" && (
            <PlaygroundView gatewayUrl={GATEWAY_URL} />
          )}
        </main>
      </div>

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
                  setNewKeyProvider(e.target.value as ProviderId)
                }
                className="mt-1 w-full rounded-lg border border-slate-800 bg-[#141A29] px-3 py-2 text-xs text-slate-100"
              >
                <option value="gemini">Google Gemini</option>
                <option value="cloudflare">Cloudflare Workers AI</option>
                <option value="grok">Grok (xAI)</option>
                <option value="openrouter">OpenRouter</option>
                <option value="custom">Custom OpenAI-Compatible</option>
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
                placeholder="e.g. prod-gemini-primary-01"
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
                placeholder="Paste provider API key"
                value={newKeySecret}
                onChange={(e) => setNewKeySecret(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-[#141A29] px-3 py-2 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                required
              />
            </div>
            {formError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {formError}
              </div>
            )}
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
                disabled={savingKey}
                className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-60"
              >
                {savingKey ? "Encrypting..." : "Save to Vault"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
