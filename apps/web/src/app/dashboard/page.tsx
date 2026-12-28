"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type {
  ActivityLogEntry,
  ApiKeyPoolEntry,
  ProviderId,
  ProviderSummary,
  RoutingStrategy,
  VirtualKeyEntry,
} from "@kinetix/shared";
import QRCode from "qrcode";
import { Check, Copy, Eye, EyeOff, LogOut, Plus, X } from "lucide-react";
import { CommandCenterView } from "@/components/CommandCenterView";
import { CustomSelect } from "@/components/CustomSelect";
import { PlaygroundView } from "@/components/PlaygroundView";
import { ProviderPoolsView } from "@/components/ProviderPoolsView";
import { RoutingPolicyView } from "@/components/RoutingPolicyView";
import { Sidebar, type NavTab } from "@/components/Sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { VirtualKeysView } from "@/components/VirtualKeysView";

const CONTROL_API_URL = process.env.NEXT_PUBLIC_CONTROL_API_URL ?? "";
const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL ?? "";

interface SessionUser {
  sub: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  provider: "github" | "google";
  totpEnabled?: boolean;
}

interface RawProviderRow {
  id: ProviderId;
  name: string;
  baseUrl?: string;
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
  virtualKeyId?: string | null;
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
    virtualKeyId: r.virtualKeyId ?? null,
  };
}

function getModelOptionsForProvider(providerId: ProviderId) {
  const presets: Record<ProviderId, Array<{ value: string; label: string }>> = {
    gemini: [
      { value: "gemini-3-flash-preview", label: "gemini-3-flash-preview" },
      {
        value: "gemini-3.1-flash-lite-preview",
        label: "gemini-3.1-flash-lite-preview",
      },
      { value: "gemma-4-31b-it", label: "gemma-4-31b-it" },
    ],
    cloudflare: [
      {
        value: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        label: "llama-3.3-70b-instruct-fp8-fast",
      },
      { value: "@cf/openai/gpt-oss-120b", label: "gpt-oss-120b" },
      { value: "@cf/zai-org/glm-4.7-flash", label: "glm-4.7-flash" },
    ],
    grok: [
      { value: "grok-3-fast", label: "grok-3-fast" },
      { value: "grok-3", label: "grok-3" },
    ],
    groq: [
      { value: "openai/gpt-oss-120b", label: "openai/gpt-oss-120b" },
      { value: "openai/gpt-oss-20b", label: "openai/gpt-oss-20b" },
      { value: "qwen/qwen3.8-27b", label: "qwen/qwen3.8-27b" },
      { value: "allam-2-7b", label: "allam-2-7b" },
    ],
    openrouter: [
      { value: "openrouter/free", label: "openrouter/free" },
      {
        value: "google/gemma-4-31b-it:free",
        label: "google/gemma-4-31b-it:free",
      },
      {
        value: "nvidia/nemotron-3.5-super-vl:free",
        label: "nvidia/nemotron-3.5-super-vl:free",
      },
      { value: "openai/gpt-4o-mini", label: "openai/gpt-4o-mini" },
    ],
    nvidia: [
      {
        value: "nvidia/nemotron-3.5-super-vl-120b-a12b",
        label: "nvidia/nemotron-3.5-super-vl-120b-a12b",
      },
      {
        value: "nvidia/nemotron-3.5-lightning-30b-a3b",
        label: "nvidia/nemotron-3.5-lightning-30b-a3b",
      },
    ],
    custom: [
      { value: "gpt-4o-mini", label: "gpt-4o-mini" },
      { value: "gpt-4o", label: "gpt-4o" },
    ],
  };
  return [
    ...presets[providerId],
    { value: "__custom__", label: "Custom Model (Type your own)" },
  ];
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [loadingData, setLoadingData] = useState(true);
  const [copied, setCopied] = useState(false);
  const [strategy, setStrategy] =
    useState<RoutingStrategy>("speed-availability");
  const [rawProviders, setRawProviders] = useState<RawProviderRow[]>([]);
  const [keys, setKeys] = useState<ApiKeyPoolEntry[]>([]);
  const [virtualKeys, setVirtualKeys] = useState<VirtualKeyEntry[]>([]);
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [isLiveApi, setIsLiveApi] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingKey, setEditingKey] = useState<ApiKeyPoolEntry | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editRawKey, setEditRawKey] = useState("");
  const [editRpmLimit, setEditRpmLimit] = useState(2000);
  const [editWeightPct, setEditWeightPct] = useState(25);
  const [editModelChoice, setEditModelChoice] = useState("gemini-2.5-pro");
  const [editCustomModel, setEditCustomModel] = useState("");
  const [editCfAccountId, setEditCfAccountId] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [newKeyLabel, setNewKeyLabel] = useState("");
  const [newKeySecret, setNewKeySecret] = useState("");
  const [showNewKeySecret, setShowNewKeySecret] = useState(false);
  const [showEditRawKey, setShowEditRawKey] = useState(false);
  const [newKeyProvider, setNewKeyProvider] = useState<ProviderId | "">("");
  const [newKeyModelChoice, setNewKeyModelChoice] = useState("");
  const [newKeyCustomModel, setNewKeyCustomModel] = useState("");
  const [newCfAccountId, setNewCfAccountId] = useState("");
  const [customProviderName, setCustomProviderName] = useState("");
  const [customBaseUrl, setCustomBaseUrl] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signOutModalRef = useRef<HTMLDivElement>(null);
  const signOutCancelRef = useRef<HTMLButtonElement>(null);
  const signOutOpenerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (showSignOutModal) {
      signOutOpenerRef.current = document.activeElement as HTMLElement | null;
      requestAnimationFrame(() => signOutCancelRef.current?.focus());
    } else if (signOutOpenerRef.current) {
      signOutOpenerRef.current.focus();
      signOutOpenerRef.current = null;
    }
  }, [showSignOutModal]);

  useEffect(() => {
    if (!showSignOutModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !signingOut) {
        setShowSignOutModal(false);
        return;
      }
      if (e.key === "Tab" && signOutModalRef.current) {
        const focusable = Array.from(
          signOutModalRef.current.querySelectorAll<HTMLElement>(
            "button:not(:disabled)"
          )
        );
        if (focusable.length === 0) {
          e.preventDefault();
          signOutModalRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showSignOutModal, signingOut]);

  useEffect(() => {
    if (activeTab !== "pools" || !CONTROL_API_URL) return;
    const token = localStorage.getItem("kinetix_session") ?? "";
    if (!token) return;
    const interval = setInterval(() => {
      fetch(`${CONTROL_API_URL}/api/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.keys)) {
            setKeys(
              data.keys.map((k: ApiKeyPoolEntry) => ({
                ...k,
                rpmUsed: k.rpmUsed ?? 0,
                state: k.state ?? "HEALTHY",
              }))
            );
          }
        })
        .catch(() => {});
    }, 30_000);
    return () => clearInterval(interval);
  }, [activeTab]);
  const [twoFASecret, setTwoFASecret] = useState("");
  const [twoFAQrUrl, setTwoFAQrUrl] = useState("");
  const [twoFACode, setTwoFACode] = useState("");
  const [twoFAError, setTwoFAError] = useState<string | null>(null);
  const [twoFALoading, setTwoFALoading] = useState(false);

  const selectTab = (tab: NavTab) => {
    setActiveTab(tab);
    localStorage.setItem("kinetix_active_tab", tab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", url.pathname + url.search);
  };

  useEffect(() => {
    // Capture OAuth token from URL if redirected back from GitHub/Google callback
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("token");
    const validTabs: NavTab[] = [
      "overview",
      "pools",
      "keys",
      "routing",
      "activity",
      "playground",
    ];
    const urlTab = params.get("tab") as NavTab | null;
    const savedTab = localStorage.getItem("kinetix_active_tab") as NavTab | null;
    const initialTab =
      urlTab && validTabs.includes(urlTab)
        ? urlTab
        : savedTab && validTabs.includes(savedTab)
          ? savedTab
          : "overview";
    setActiveTab(initialTab);
    localStorage.setItem("kinetix_active_tab", initialTab);

    if (urlToken) {
      localStorage.setItem("kinetix_session", urlToken);
      window.history.replaceState({}, "", `/dashboard?tab=${initialTab}`);
    } else if (!urlTab) {
      window.history.replaceState({}, "", `/dashboard?tab=${initialTab}`);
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

    if (!CONTROL_API_URL) {
      setLoadingData(false);
      return;
    }
    let active = true;

    fetch(`${CONTROL_API_URL}/api/overview`, {
      headers: { Authorization: `Bearer ${storedToken}` },
    })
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
        if (Array.isArray(data.virtualKeys)) setVirtualKeys(data.virtualKeys);
        if (data.policy?.strategy) setStrategy(data.policy.strategy);
      })
      .catch(() => setIsLiveApi(false))
      .finally(() => {
        if (active) setLoadingData(false);
      });

    const sse = new EventSource(
      `${CONTROL_API_URL}/api/logs/stream?token=${encodeURIComponent(storedToken)}`
    );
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
    const token = localStorage.getItem("kinetix_session") ?? "";
    try {
      await fetch(`${CONTROL_API_URL}/api/policy`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ strategy: next }),
      });
    } catch {}
  };

  const handleDeleteKey = async (id: string) => {
    if (!CONTROL_API_URL) {
      setKeys((prev) => prev.filter((k) => k.id !== id));
      return;
    }
    const token = localStorage.getItem("kinetix_session") ?? "";
    const target = keys.find((k) => k.id === id);
    setKeys((prev) => prev.filter((k) => k.id !== id));
    const restore = () => {
      if (!target) return;
      setKeys((prev) =>
        prev.some((k) => k.id === id) ? prev : [target, ...prev]
      );
    };
    try {
      const res = await fetch(`${CONTROL_API_URL}/api/keys/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) restore();
    } catch {
      restore();
    }
  };

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyProvider) {
      setFormError("Please choose a provider.");
      return;
    }
    if (!newKeyModelChoice) {
      setFormError("Please choose a model.");
      return;
    }
    if (!newKeyLabel.trim() || !newKeySecret.trim() || !CONTROL_API_URL) {
      setFormError("Please enter both a label and a valid API key.");
      return;
    }
    setSavingKey(true);
    setFormError(null);
    const token = localStorage.getItem("kinetix_session") ?? "";
    try {
      const res = await fetch(`${CONTROL_API_URL}/api/keys`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          providerId: newKeyProvider,
          label: newKeyLabel.trim(),
          rawKey: newKeySecret.trim(),
          defaultModel:
            newKeyModelChoice === "__custom__"
              ? newKeyCustomModel.trim() || undefined
              : newKeyModelChoice,
          ...(newKeyProvider === "cloudflare" && newCfAccountId.trim()
            ? { cloudflareAccountId: newCfAccountId.trim() }
            : {}),
          ...(newKeyProvider === "custom"
            ? {
                customProviderName: customProviderName.trim() || undefined,
                customBaseUrl: customBaseUrl.trim() || undefined,
              }
            : {}),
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
      setNewKeyProvider("");
      setNewKeyModelChoice("");
      setNewKeyCustomModel("");
      setNewCfAccountId("");
      setCustomProviderName("");
      setCustomBaseUrl("");
      setShowAddModal(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSavingKey(false);
    }
  };

  const open2FASetup = async () => {
    setShow2FAModal(true);
    setTwoFAError(null);
    setTwoFACode("");
    if (user?.totpEnabled || !CONTROL_API_URL) return;
    const token = localStorage.getItem("kinetix_session") ?? "";
    try {
      const res = await fetch(`${CONTROL_API_URL}/auth/2fa/setup`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        secret?: string;
        otpauthUrl?: string;
      };
      if (data.secret && data.otpauthUrl) {
        setTwoFASecret(data.secret);
        const qr = await QRCode.toDataURL(data.otpauthUrl, {
          width: 180,
          margin: 1,
        });
        setTwoFAQrUrl(qr);
      }
    } catch {
      setTwoFAError("Could not initialize 2FA setup");
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!CONTROL_API_URL) return;
    setTwoFALoading(true);
    setTwoFAError(null);
    const token = localStorage.getItem("kinetix_session") ?? "";
    try {
      const res = await fetch(`${CONTROL_API_URL}/auth/2fa/enable`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ secret: twoFASecret, code: twoFACode }),
      });
      const data = (await res.json()) as {
        totpEnabled?: boolean;
        error?: string;
      };
      if (!res.ok || !data.totpEnabled) {
        setTwoFAError(data.error ?? "Invalid 6-digit code");
        return;
      }
      setUser((prev) => (prev ? { ...prev, totpEnabled: true } : prev));
      setShow2FAModal(false);
    } catch {
      setTwoFAError("Network error");
    } finally {
      setTwoFALoading(false);
    }
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!CONTROL_API_URL) return;
    setTwoFALoading(true);
    setTwoFAError(null);
    const token = localStorage.getItem("kinetix_session") ?? "";
    try {
      const res = await fetch(`${CONTROL_API_URL}/auth/2fa/disable`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: twoFACode }),
      });
      const data = (await res.json()) as {
        totpEnabled?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setTwoFAError(data.error ?? "Invalid 6-digit code");
        return;
      }
      setUser((prev) => (prev ? { ...prev, totpEnabled: false } : prev));
      setTwoFASecret("");
      setTwoFAQrUrl("");
      setShow2FAModal(false);
    } catch {
      setTwoFAError("Network error");
    } finally {
      setTwoFALoading(false);
    }
  };

  const handleCreateVirtualKey = async (
    name: string,
    rateLimitRpm: number
  ): Promise<string | null> => {
    const token = localStorage.getItem("kinetix_session") ?? "";
    if (!CONTROL_API_URL || !token) return null;
    const res = await fetch(`${CONTROL_API_URL}/api/virtual-keys`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, rateLimitRpm }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.virtualKey) {
      setVirtualKeys((prev) => [data.virtualKey, ...prev]);
    }
    return data.rawKey ?? null;
  };

  const handleToggleVirtualKey = async (id: string, nextActive: boolean) => {
    const token = localStorage.getItem("kinetix_session") ?? "";
    setVirtualKeys((prev) =>
      prev.map((vk) => (vk.id === id ? { ...vk, isActive: nextActive } : vk))
    );
    if (!CONTROL_API_URL || !token) return;
    await fetch(`${CONTROL_API_URL}/api/virtual-keys/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isActive: nextActive }),
    });
  };

  const handleDeleteVirtualKey = async (id: string) => {
    const token = localStorage.getItem("kinetix_session") ?? "";
    if (!CONTROL_API_URL || !token) {
      setVirtualKeys((prev) => prev.filter((vk) => vk.id !== id));
      return;
    }
    const target = virtualKeys.find((vk) => vk.id === id);
    setVirtualKeys((prev) => prev.filter((vk) => vk.id !== id));
    const restore = () => {
      if (!target) return;
      setVirtualKeys((prev) =>
        prev.some((vk) => vk.id === id) ? prev : [target, ...prev]
      );
    };
    try {
      const res = await fetch(`${CONTROL_API_URL}/api/virtual-keys/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) restore();
    } catch {
      restore();
    }
  };

  const openEditKeyModal = (entry: ApiKeyPoolEntry) => {
    setEditingKey(entry);
    setEditLabel(entry.label);
    setEditRawKey("");
    setEditRpmLimit(entry.rpmLimit);
    setEditWeightPct(entry.weightPct);
    const currentModel =
      entry.model ||
      rawProviders.find((p) => p.id === entry.providerId)?.defaultModel ||
      "";
    const options = getModelOptionsForProvider(entry.providerId);
    const matchesPreset = options.some(
      (o) => o.value !== "__custom__" && o.value === currentModel
    );
    if (matchesPreset) {
      setEditModelChoice(currentModel);
      setEditCustomModel("");
    } else {
      setEditModelChoice("__custom__");
      setEditCustomModel(currentModel);
    }
    const cfBase =
      rawProviders.find((p) => p.id === entry.providerId)?.baseUrl ?? "";
    const cfMatch = cfBase.match(/\/accounts\/([^/]+)\//);
    setEditCfAccountId(
      cfMatch && cfMatch[1] !== "ACCOUNT_ID" ? cfMatch[1] : ""
    );
    setEditError(null);
  };

  const handleSaveEditKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKey) return;
    if (editLabel.trim().length < 2) {
      setEditError("Key label must be at least 2 characters.");
      return;
    }
    if (editRawKey.trim() && editRawKey.trim().length < 8) {
      setEditError("New API key must be at least 8 characters.");
      return;
    }
    const token = localStorage.getItem("kinetix_session") ?? "";
    if (!CONTROL_API_URL || !token) return;
    setSavingEdit(true);
    setEditError(null);
    const resolvedEditModel =
      editModelChoice === "__custom__"
        ? editCustomModel.trim() || undefined
        : editModelChoice;
    try {
      const res = await fetch(`${CONTROL_API_URL}/api/keys/${editingKey.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          label: editLabel.trim(),
          rpmLimit: Math.max(1, Number(editRpmLimit) || 2000),
          weightPct: Math.min(100, Math.max(1, Number(editWeightPct) || 25)),
          ...(editRawKey.trim() ? { rawKey: editRawKey.trim() } : {}),
          ...(resolvedEditModel ? { defaultModel: resolvedEditModel } : {}),
          ...(editingKey.providerId === "cloudflare" && editCfAccountId.trim()
            ? { cloudflareAccountId: editCfAccountId.trim() }
            : {}),
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        setEditError(err || "Failed to update key");
        return;
      }
      const updated = (await res.json()) as ApiKeyPoolEntry;
      setKeys((prev) =>
        prev.map((k) => (k.id === updated.id ? { ...k, ...updated } : k))
      );
      setEditingKey(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleClearLogs = async () => {
    const token = localStorage.getItem("kinetix_session") ?? "";
    if (!CONTROL_API_URL || !token) {
      setLogs([]);
      return;
    }
    const previousLogs = logs;
    setLogs([]);
    const restore = () => {
      setLogs((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...previousLogs.filter((p) => !seen.has(p.id))].slice(
          0,
          50
        );
      });
    };
    try {
      const res = await fetch(`${CONTROL_API_URL}/api/logs`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) restore();
    } catch {
      restore();
    }
  };

  const signOut = () => {
    setShowSignOutModal(true);
  };

  const confirmSignOut = () => {
    setSigningOut(true);
    setTimeout(() => {
      localStorage.removeItem("kinetix_session");
      setUser(null);
      window.location.replace("/");
    }, 450);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen w-full bg-[#f4f6fa] dark:bg-[#030712]">
        <div className="flex min-h-screen flex-col lg:flex-row">
          <div className="hidden w-64 shrink-0 border-r border-slate-200 bg-white/80 p-5 dark:border-slate-800/80 dark:bg-[#0f172a]/80 lg:block">
            <div className="h-8 w-36 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="mt-8 space-y-2.5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-10 w-full animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800/70"
                />
              ))}
            </div>
          </div>
          <div className="flex-1 space-y-6 p-6 sm:p-8">
            <div className="space-y-2">
              <div className="h-7 w-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800/60" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-32 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80 p-5 dark:border-slate-800 dark:bg-[#0f172a]/80"
                />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80 dark:border-slate-800 dark:bg-[#0f172a]/80" />
          </div>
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
    keys: {
      title: "Application API Keys",
      subtitle:
        "Issue per-app kg_... virtual keys with isolated RPM limits and instant revocation",
    },
    routing: {
      title: "Routing & Failover Policy",
      subtitle:
        "Configure dynamic load balancing and automatic 429/5xx circuit breakers",
    },
    activity: {
      title: "Live Activity",
      subtitle:
        "Real-time request logs, latency, and failover status across your apps",
    },
    playground: {
      title: "API Playground",
      subtitle: "Test unified /v1/chat/completions routing and failover hops",
    },
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f6fa] dark:bg-[#030712]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={selectTab}
          providerCount={keys.length}
          user={user}
          onOpen2FA={open2FASetup}
          onSignOut={signOut}
        />

        <main className="flex-1 px-4 py-5 sm:px-8 sm:py-6">
          <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-[26px]">
                {pageMeta[activeTab].title}
              </h1>
              <p className="mt-1 text-[13px] text-slate-600 dark:text-slate-400">
                {pageMeta[activeTab].subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <ThemeToggle />

              {activeTab === "pools" && (
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Provider Key</span>
                </button>
              )}
            </div>
          </header>

          {(activeTab === "overview" || activeTab === "activity") && (
            <CommandCenterView
              providers={providerSummaries}
              logs={logs}
              virtualKeys={virtualKeys}
              loading={loadingData}
              totalKeysCount={keys.length}
              strategyLabel={strategy}
              view={activeTab === "activity" ? "activity" : "overview"}
              onOpenPools={() => selectTab("pools")}
              onOpenRouting={() => selectTab("routing")}
              onOpenKeys={() => selectTab("keys")}
              onOpenPlayground={() => selectTab("playground")}
              onOpenAddKey={() => setShowAddModal(true)}
              onClearLogs={handleClearLogs}
            />
          )}
          {activeTab === "pools" && (
            <ProviderPoolsView
              keys={keys}
              loading={loadingData}
              onEditKey={openEditKeyModal}
              onDeleteKey={handleDeleteKey}
            />
          )}
          {activeTab === "keys" && (
            <VirtualKeysView
              virtualKeys={virtualKeys}
              loading={loadingData}
              gatewayUrl={GATEWAY_URL}
              onCreateKey={handleCreateVirtualKey}
              onToggleKey={handleToggleVirtualKey}
              onDeleteKey={handleDeleteVirtualKey}
            />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/70"
        >
          <form
            onSubmit={handleAddKey}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0D111C]"
          >
            <h2
              id="add-key-title"
              className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50"
            >
              Add Provider API Key
            </h2>
            <div>
              <label
                htmlFor="key-provider"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Provider
              </label>
              <CustomSelect<ProviderId>
                id="key-provider"
                className="mt-1"
                value={newKeyProvider}
                placeholder="Choose Provider"
                onChange={(val) => {
                  setNewKeyProvider(val);
                  setNewKeyModelChoice("");
                  setNewKeyCustomModel("");
                }}
                options={[
                  { value: "gemini", label: "Google Gemini" },
                  { value: "cloudflare", label: "Cloudflare Workers AI" },
                  { value: "groq", label: "Groq" },
                  { value: "grok", label: "Grok (xAI)" },
                  { value: "openrouter", label: "OpenRouter" },
                  { value: "nvidia", label: "NVIDIA NIM" },
                  { value: "custom", label: "Custom Provider (OpenAI-Compatible)" },
                ]}
              />
              {newKeyProvider === "cloudflare" && (
                <div className="mt-2">
                  <label
                    htmlFor="new-cf-account"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Cloudflare Account ID
                  </label>
                  <input
                    id="new-cf-account"
                    type="text"
                    placeholder="Enter Cloudflare Account ID"
                    value={newCfAccountId}
                    onChange={(e) => setNewCfAccountId(e.target.value)}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                  />
                </div>
              )}
              {newKeyProvider === "custom" && (
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Enter provider name"
                    value={customProviderName}
                    onChange={(e) => setCustomProviderName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                  />
                  <input
                    type="url"
                    placeholder="Base URL (https://.../v1)"
                    value={customBaseUrl}
                    onChange={(e) => setCustomBaseUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                  />
                </div>
              )}
            </div>
            {newKeyProvider && (
              <div>
                <label
                  htmlFor="key-model"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Model
                </label>
                <CustomSelect
                  id="key-model"
                  className="mt-1"
                  value={newKeyModelChoice}
                  placeholder="Choose Model"
                  onChange={(val) => setNewKeyModelChoice(val)}
                  options={getModelOptionsForProvider(newKeyProvider)}
                />
                {newKeyModelChoice === "__custom__" && (
                  <input
                    type="text"
                    placeholder="Enter custom model name"
                    value={newKeyCustomModel}
                    onChange={(e) => setNewKeyCustomModel(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                  />
                )}
              </div>
            )}
            <div>
              <label
                htmlFor="key-label"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Key Label
              </label>
              <input
                id="key-label"
                type="text"
                placeholder="Enter key label"
                value={newKeyLabel}
                onChange={(e) => setNewKeyLabel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#141A29] dark:text-slate-100 dark:focus:border-sky-400"
                required
              />
            </div>
            <div>
              <label
                htmlFor="key-secret"
                className="block font-mono text-[11px] text-slate-600 dark:text-slate-400"
              >
                API Key (Encrypted via AES-256-GCM)
              </label>
              <div className="relative mt-1">
                <input
                  id="key-secret"
                  type={showNewKeySecret ? "text" : "password"}
                  placeholder="Paste provider API key"
                  value={newKeySecret}
                  onChange={(e) => setNewKeySecret(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-10 pl-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewKeySecret((v) => !v)}
                  aria-label={showNewKeySecret ? "Hide API key" : "Show API key"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showNewKeySecret ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            {formError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                {formError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingKey}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-500 disabled:opacity-60"
              >
                {savingKey ? "Encrypting..." : "Save to Vault"}
              </button>
            </div>
          </form>
        </div>
      )}

      {editingKey && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-key-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/70"
        >
          <form
            onSubmit={handleSaveEditKey}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a]"
          >
            <div className="flex items-center justify-between">
              <h2
                id="edit-key-title"
                className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Edit Provider Key
              </h2>
              <button
                type="button"
                onClick={() => setEditingKey(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label
                htmlFor="edit-key-label"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Key Label
              </label>
              <input
                id="edit-key-label"
                type="text"
                value={editLabel}
                onChange={(e) => setEditLabel(e.target.value)}
                placeholder="Enter key label"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
              />
            </div>

            <div>
              <label
                htmlFor="edit-key-model"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Model
              </label>
              <CustomSelect
                id="edit-key-model"
                className="mt-1"
                value={editModelChoice}
                onChange={(val) => setEditModelChoice(val)}
                options={getModelOptionsForProvider(editingKey.providerId)}
              />
              {editModelChoice === "__custom__" && (
                <input
                  type="text"
                  placeholder="Enter custom model name"
                  value={editCustomModel}
                  onChange={(e) => setEditCustomModel(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                />
              )}
            </div>

            {editingKey.providerId === "cloudflare" && (
              <div>
                <label
                  htmlFor="edit-cf-account"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Cloudflare Account ID
                </label>
                <input
                  id="edit-cf-account"
                  type="text"
                  placeholder="Enter Cloudflare Account ID"
                  value={editCfAccountId}
                  onChange={(e) => setEditCfAccountId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="edit-key-secret"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Replace API Key (leave blank to keep {editingKey.maskedKey})
              </label>
              <div className="relative mt-1">
                <input
                  id="edit-key-secret"
                  type={showEditRawKey ? "text" : "password"}
                  value={editRawKey}
                  onChange={(e) => setEditRawKey(e.target.value)}
                  placeholder="Enter new API key (optional)"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-10 pl-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100 dark:focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => setShowEditRawKey((v) => !v)}
                  aria-label={showEditRawKey ? "Hide API key" : "Show API key"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showEditRawKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="edit-key-rpm"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  RPM Limit
                </label>
                <input
                  id="edit-key-rpm"
                  type="number"
                  min={1}
                  value={editRpmLimit || ""}
                  onChange={(e) => setEditRpmLimit(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-key-weight"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Weight (%)
                </label>
                <input
                  id="edit-key-weight"
                  type="number"
                  min={1}
                  max={100}
                  value={editWeightPct || ""}
                  onChange={(e) => setEditWeightPct(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-100"
                />
              </div>
            </div>

            {editError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {editError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingKey(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-500 disabled:opacity-50"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {show2FAModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="twofa-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/70"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0D111C]">
            <div className="flex items-center justify-between">
              <h2
                id="twofa-title"
                className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Google Authenticator 2FA
              </h2>
              <button
                type="button"
                onClick={() => setShow2FAModal(false)}
                aria-label="Close 2FA modal"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {user?.totpEnabled ? (
              <form onSubmit={handleDisable2FA} className="mt-4 space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  2FA is currently active on your account. Enter a 6-digit code
                  from Google Authenticator to disable it.
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={twoFACode}
                  onChange={(e) =>
                    setTwoFACode(e.target.value.replace(/\D/g, ""))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-center font-mono text-lg font-bold tracking-[0.3em] text-slate-900 dark:border-slate-700 dark:bg-[#141A29] dark:text-slate-50"
                  required
                />
                {twoFAError && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                    {twoFAError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={twoFALoading || twoFACode.length !== 6}
                  className="w-full rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  {twoFALoading ? "Disabling..." : "Disable 2FA"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleEnable2FA} className="mt-4 space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Scan this QR code in Google Authenticator, then enter the
                  6-digit code below.
                </p>
                {twoFAQrUrl && (
                  <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-3">
                    <img
                      src={twoFAQrUrl}
                      alt="Google Authenticator QR Code"
                      className="h-40 w-40"
                    />
                  </div>
                )}
                {twoFASecret && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center font-mono text-[11px] text-slate-700 dark:border-slate-800 dark:bg-[#141A29] dark:text-slate-300">
                    Secret: {twoFASecret}
                  </div>
                )}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  value={twoFACode}
                  onChange={(e) =>
                    setTwoFACode(e.target.value.replace(/\D/g, ""))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-center font-mono text-lg font-bold tracking-[0.3em] text-slate-900 dark:border-slate-700 dark:bg-[#141A29] dark:text-slate-50"
                  required
                />
                {twoFAError && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                    {twoFAError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={twoFALoading || twoFACode.length !== 6}
                  className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-60 dark:bg-sky-400 dark:text-slate-950"
                >
                  {twoFALoading ? "Activating..." : "Verify & Enable 2FA"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {showSignOutModal && (
        <div
          ref={signOutModalRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm focus:outline-none dark:bg-black/75"
        >
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
                  <LogOut className="h-4 w-4" />
                </div>
                <div>
                  <h2
                    id="signout-title"
                    className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 dark:text-slate-50"
                  >
                    Sign Out
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    End your current console session?
                  </p>
                </div>
              </div>
              {!signingOut && (
                <button
                  type="button"
                  onClick={() => setShowSignOutModal(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                ref={signOutCancelRef}
                type="button"
                disabled={signingOut}
                onClick={() => setShowSignOutModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={confirmSignOut}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-rose-500 disabled:opacity-70"
              >
                {signingOut ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Signing out...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
