"use client";

import * as React from "react";
import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  Settings as SettingsIcon,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/nextradepro/logo";
import { useAuth } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import { type AdminSection } from "./shared";

interface NavItem {
  id: AdminSection;
  label: string;
  icon: LucideIcon;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    group: "Overview",
    items: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    group: "Operations",
    items: [
      { id: "users", label: "User Management", icon: Users },
      { id: "trades", label: "Trade Management", icon: TrendingUp },
      { id: "wallet", label: "Wallet Management", icon: Wallet },
      { id: "market", label: "Market Management", icon: ShoppingBag },
      { id: "payments", label: "Payments", icon: CreditCard },
      { id: "messaging", label: "Messaging", icon: MessageSquare },
    ],
  },
  {
    group: "System",
    items: [
      { id: "security", label: "Security", icon: Lock },
      { id: "settings", label: "Settings", icon: SettingsIcon },
    ],
  },
];

export function AdminSidebar({
  section,
  setSection,
}: {
  section: AdminSection;
  setSection: (s: AdminSection) => void;
}) {
  const navigate = useAuth((s) => s.navigate);
  const logout = useAuth((s) => s.logout);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex sticky top-20 self-start h-[calc(100vh-6rem)] w-[260px] flex-col nx-glass rounded-2xl p-4">
        <div className="flex items-center gap-3 px-2 py-2 mb-3">
          <Logo size={36} showWordmark={false} />
          <div className="leading-none">
            <div className="text-sm font-bold text-white">NEXTRADEPRO</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-cyan-300/80 font-semibold">
              Admin Panel
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto nx-scroll space-y-4 pr-1">
          {NAV_GROUPS.map((g) => (
            <div key={g.group}>
              <div className="px-2 mb-1.5 text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
                {g.group}
              </div>
              <div className="space-y-1">
                {g.items.map((it) => {
                  const active = section === it.id;
                  const Icon = it.icon;
                  return (
                    <button
                      key={it.id}
                      onClick={() => setSection(it.id)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all relative group",
                        active
                          ? "nx-glass text-white border-l-2 border-teal-400 pl-[10px] nx-glow"
                          : "text-muted-foreground hover:text-white hover:bg-white/5"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          active ? "text-cyan-300" : "text-muted-foreground group-hover:text-cyan-300"
                        )}
                      />
                      {it.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 pt-3 border-t border-white/8 space-y-1">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:text-white"
            onClick={() => navigate("home")}
          >
            <LogOut className="size-4 mr-2" /> Back to Site
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
            onClick={() => {
              logout();
              navigate("home");
            }}
          >
            <LogOut className="size-4 mr-2" /> Logout
          </Button>
        </div>
      </aside>

      {/* Mobile pill bar */}
      <div className="lg:hidden -mx-4 px-4 mb-3 sticky top-16 z-30">
        <div className="flex gap-2 overflow-x-auto nx-scroll pb-2 nx-glass rounded-2xl p-2">
          {NAV_GROUPS.flatMap((g) => g.items).map((it) => {
            const active = section === it.id;
            const Icon = it.icon;
            return (
              <button
                key={it.id}
                onClick={() => setSection(it.id)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all shrink-0",
                  active
                    ? "nx-brand-gradient text-white nx-glow"
                    : "text-muted-foreground bg-white/5 hover:text-white"
                )}
              >
                <Icon className="size-3.5" />
                {it.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
