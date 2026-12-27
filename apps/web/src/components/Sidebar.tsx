"use client";

import React from "react";
import {
  Activity,
  GitBranch,
  KeyRound,
  Layers,
  LogOut,
  ShieldCheck,
  Terminal,
  User,
  Zap,
} from "lucide-react";
import { KinetixLogo } from "@/components/KinetixLogo";

export type NavTab =
  | "overview"
  | "pools"
  | "keys"
  | "routing"
  | "activity"
  | "playground";

export interface SidebarUser {
  name: string;
  email: string;
  provider: "github" | "google";
  totpEnabled?: boolean;
}

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  providerCount: number;
  user: SidebarUser | null;
  onOpen2FA: () => void;
  onSignOut: () => void;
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
    badge: "0",
    badgeTone: "neutral",
  },
  { id: "keys", label: "App API Keys", icon: KeyRound },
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
  user,
  onOpen2FA,
  onSignOut,
}: SidebarProps) {
  return (
    <aside className="relative z-10 flex w-full shrink-0 flex-col justify-between border-b border-slate-200/90 bg-white/85 px-4 py-3.5 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0B0F1A]/85 lg:w-68 lg:border-r lg:border-b-0 lg:py-5">
      <div className="space-y-3 lg:space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-1 lg:justify-start lg:gap-3 lg:px-2">
          <div className="flex items-center gap-3">
            <KinetixLogo className="h-8 w-8 rounded-xl shadow-xs lg:h-9 lg:w-9" />
            <div>
              <div className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50 lg:text-base">
                Kinetix Gate
              </div>
              <div className="font-mono text-[10px] font-semibold tracking-wider text-sky-600 dark:text-sky-400">
                CONSOLE
              </div>
            </div>
          </div>

          {/* Mobile compact account + 2FA actions */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={onOpen2FA}
              aria-label="2FA Security"
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold ${
                user?.totpEnabled
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-[#131928] dark:text-slate-300"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              <span>{user?.totpEnabled ? "2FA" : "Setup 2FA"}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="rounded-lg border border-slate-300 bg-slate-50 p-1.5 text-slate-600 hover:text-rose-600 dark:border-slate-700 dark:bg-[#131928] dark:text-slate-400"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation: horizontal scroll on mobile/tablet, vertical sidebar on lg+ */}
        <nav
          aria-label="Primary"
          className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:space-y-1 lg:overflow-visible lg:pb-0"
        >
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
                className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium whitespace-nowrap transition-colors lg:w-full lg:py-2.5 lg:text-[13px] ${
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

      {/* Desktop Account Section */}
      <div className="mt-6 hidden space-y-3 lg:block">
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-3.5 dark:border-slate-800/80 dark:bg-[#111726]/85">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Account
            </span>
            <span className="rounded-full bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-sky-700 dark:text-sky-300">
              {user?.provider ?? "oauth"}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#0D111C]">
              <User className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {user?.name ?? "Owner"}
              </div>
              <div className="truncate font-mono text-[10px] text-slate-500">
                {user?.email ?? "Authenticated"}
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpen2FA}
              className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[10px] font-semibold transition-colors ${
                user?.totpEnabled
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:text-emerald-300"
                  : "border-slate-300/80 bg-white text-slate-700 hover:border-sky-500/50 dark:border-slate-700 dark:bg-[#0D111C] dark:text-slate-300"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              <span>{user?.totpEnabled ? "2FA On" : "2FA Off"}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300/80 bg-white px-2.5 py-1.5 font-mono text-[10px] font-semibold text-slate-700 transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-[#0D111C] dark:text-slate-300 dark:hover:text-rose-400"
            >
              <LogOut className="h-3 w-3" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
