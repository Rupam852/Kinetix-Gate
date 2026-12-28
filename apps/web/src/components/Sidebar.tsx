"use client";

import React, { useState } from "react";
import {
  Activity,
  GitBranch,
  KeyRound,
  Layers,
  LogOut,
  Menu,
  ShieldCheck,
  Terminal,
  User,
  X,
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
  avatarUrl?: string | null;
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
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile Compact Header Bar (Neo Files style) */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0f172a]/95 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-200"
          >
            <Menu className="h-4 w-4" />
          </button>
          <KinetixLogo className="h-7 w-7 rounded-lg" />
          <span className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Kinetix Gate
          </span>
        </div>

        <button
          type="button"
          onClick={onOpen2FA}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
            user?.totpEnabled
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-[#141e36] dark:text-slate-300"
          }`}
        >
          <ShieldCheck className="h-3 w-3" />
          <span>{user?.totpEnabled ? "2FA On" : "2FA"}</span>
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Neo-style Sticky Sidebar (w-64) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out dark:border-slate-800/80 dark:bg-[#0f172a] lg:sticky lg:top-0 lg:z-10 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header (h-16) */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <KinetixLogo className="h-8 w-8 rounded-xl shadow-xs" />
            <div>
              <div className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Kinetix Gate
              </div>
              <div className="text-[11px] font-semibold tracking-wide text-indigo-600 dark:text-indigo-400">
                CONSOLE
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links (Solid Indigo active pill) */}
        <nav
          aria-label="Primary"
          className="flex-1 space-y-1.5 overflow-y-auto p-3.5"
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
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-[14px] font-medium transition-all ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/25"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] ${
                      isActive
                        ? "text-white"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {badgeText && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : item.badgeTone === "live"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {badgeText}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Account Card */}
        <div className="mt-auto border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800/80 dark:bg-[#0a1128]/70">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Account
            </span>
            <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-700 dark:text-indigo-300">
              {user?.provider ?? "oauth"}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#141e36]">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name || "Profile"}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {user?.name ?? "Owner"}
              </div>
              <div className="truncate text-[11px] text-slate-500">
                {user?.email ?? "Authenticated"}
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpen2FA}
              className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                user?.totpEnabled
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:text-emerald-300"
                  : "border-slate-300/80 bg-white text-slate-700 hover:border-indigo-500/50 dark:border-slate-700 dark:bg-[#141e36] dark:text-slate-300"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              <span>{user?.totpEnabled ? "2FA On" : "2FA Off"}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300/80 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-[#141e36] dark:text-slate-300 dark:hover:text-rose-400"
            >
              <LogOut className="h-3 w-3" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
