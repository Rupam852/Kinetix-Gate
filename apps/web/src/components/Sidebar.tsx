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
    <aside className="relative z-10 flex w-full shrink-0 flex-col justify-between border-b border-slate-200/80 bg-white/80 px-4 py-5 backdrop-blur-xl dark:border-slate-800/70 dark:bg-[#0B0F1A]/80 lg:w-64 lg:border-r lg:border-b-0">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/40 bg-sky-500/10 dark:border-sky-400/40 dark:bg-sky-400/10 dark:shadow-[0_0_20px_rgba(56,189,248,0.18)]">
            <KeyRound className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div>
            <div className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Kinetix Gate
            </div>
            <div className="font-mono text-[10px] font-semibold tracking-wider text-sky-600 dark:text-sky-400">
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
                    ? "border border-sky-500/35 bg-sky-500/10 text-slate-900 dark:border-sky-400/35 dark:bg-sky-400/12 dark:text-slate-50"
                    : "border border-transparent text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/45 dark:hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive
                        ? "text-sky-600 dark:text-sky-400"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {badgeText && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider ${
                      item.badgeTone === "live"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : "bg-slate-200/80 text-slate-700 dark:bg-slate-800/90 dark:text-slate-300"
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

      {/* Gateway Mesh Status */}
      <div className="mt-6 rounded-xl border border-slate-200/90 bg-slate-50/90 p-3.5 dark:border-slate-800/80 dark:bg-[#111726]/85">
        <div className="flex items-center gap-2">
          <span className="live-pulse-dot h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          <span className="font-mono text-[11px] font-bold tracking-wider text-emerald-700 dark:text-emerald-400">
            GATEWAY ONLINE
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
          <Cpu className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
          <span>Multi-Region Active Mesh</span>
        </div>
        <div className="mt-1 font-mono text-[11px] text-slate-500">
          Sub-5ms Routing Active
        </div>
      </div>
    </aside>
  );
}
