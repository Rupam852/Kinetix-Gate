"use client";

import React from "react";
import {
  Activity,
  Cpu,
  GitBranch,
  KeyRound,
  Layers,
  Terminal,
  Zap,
} from "lucide-react";

export type NavTab =
  | "overview"
  | "pools"
  | "routing"
  | "activity"
  | "playground";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  providerCount: number;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeTone?: "live" | "neutral";
}> = [
  { id: "overview", label: "Command Center", icon: Zap },
  {
    id: "pools",
    label: "Provider Pools",
    icon: Layers,
    badge: "4",
    badgeTone: "neutral",
  },
  { id: "routing", label: "Routing & Failover", icon: GitBranch },
  {
    id: "activity",
    label: "Live Activity",
    icon: Activity,
    badge: "LIVE",
    badgeTone: "live",
  },
  { id: "playground", label: "API Playground", icon: Terminal },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  providerCount,
}: SidebarProps) {
  return (
    <aside className="relative z-10 flex w-full shrink-0 flex-col justify-between border-b border-slate-800/70 bg-[#0B0F1A]/80 px-4 py-5 backdrop-blur-xl lg:w-64 lg:border-r lg:border-b-0">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-400/10 shadow-[0_0_20px_rgba(56,189,248,0.18)]">
            <KeyRound className="h-4 w-4 text-sky-400" />
          </div>
          <div>
            <div className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-slate-50">
              Kinetix Gate
            </div>
            <div className="font-mono text-[10px] font-semibold tracking-wider text-sky-400">
              AI ROUTER v2.4
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Primary" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badgeText =
              item.id === "pools" ? String(providerCount) : item.badge;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                  isActive
                    ? "border border-sky-400/35 bg-sky-400/12 text-slate-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                    : "border border-transparent text-slate-400 hover:bg-slate-800/45 hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-sky-400" : "text-slate-500"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {badgeText && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider ${
                      item.badgeTone === "live"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-slate-800/90 text-slate-300"
                    }`}
                  >
                    {badgeText}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Multi-Worker & Render Mesh Status */}
      <div className="mt-6 rounded-xl border border-slate-800/80 bg-[#111726]/85 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div className="flex items-center gap-2">
          <span className="live-pulse-dot h-2 w-2 rounded-full bg-emerald-400" />
          <span className="font-mono text-[11px] font-bold tracking-wider text-emerald-400">
            MESH ONLINE
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <Cpu className="h-3.5 w-3.5 text-sky-400" />
          <span>3 Edge Workers • 4 Render Nodes</span>
        </div>
        <div className="mt-1 font-mono text-[11px] text-slate-500">
          Redis Hot State: 2.1ms
        </div>
      </div>
    </aside>
  );
}
