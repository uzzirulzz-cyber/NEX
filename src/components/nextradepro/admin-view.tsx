"use client";

import * as React from "react";
import { useState } from "react";
import { motion } from "framer-motion";
import { Lock, RefreshCw, ShieldAlert } from "lucide-react";
import { Toaster, toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth-store";
import { type LucideIcon } from "lucide-react";
import { AdminSidebar } from "./admin/sidebar";
import {
  type AdminSection,
} from "./admin/shared";
import { DashboardSection } from "./admin/dashboard";
import { UsersSection } from "./admin/users";
import { TradesSection } from "./admin/trades";
import { WalletSection } from "./admin/wallet";
import { MarketSection } from "./admin/market";
import { PaymentsSection } from "./admin/payments";
import { MessagingSection } from "./admin/messaging";
import { ReportsSection } from "./admin/reports";
import { SecuritySection } from "./admin/security";
import { SettingsSection } from "./admin/settings";

const SECTION_META: Record<AdminSection, { title: string; description: string; icon: LucideIcon }> = {
  dashboard: { title: "Dashboard", description: "Platform overview and key metrics", icon: Lock },
  users: { title: "User Management", description: "Manage customers, sub-agents and admins", icon: Lock },
  trades: { title: "Trade Management", description: "Monitor and control live and settled trades", icon: Lock },
  wallet: { title: "Wallet Management", description: "Deposits, withdrawals and balance adjustments", icon: Lock },
  market: { title: "Market Management", description: "Configure tradable coins and pricing", icon: Lock },
  payments: { title: "Payments", description: "Bank accounts, cards, gateways and manual review", icon: Lock },
  messaging: { title: "Messaging", description: "Broadcast, push, email and popup announcements", icon: Lock },
  reports: { title: "Reports", description: "Revenue, growth and trade analytics", icon: Lock },
  security: { title: "Security", description: "2FA, IP whitelist, permissions and audit logs", icon: Lock },
  settings: { title: "Settings", description: "Platform configuration", icon: Lock },
};

export function AdminView() {
  const user = useAuth((s) => s.user);
  const navigate = useAuth((s) => s.navigate);
  const [section, setSection] = useState<AdminSection>("dashboard");
  const [syncTick, setSyncTick] = useState(0);

  // 403 guard
  if (!user || user.role !== "SUPER_ADMIN") {
    return (
      <main className="flex-1 pt-20 pb-10 nx-fade-in flex items-center justify-center">
        <Toaster richColors position="top-center" />
        <div className="mx-auto max-w-md px-4 w-full">
          <div className="nx-glass rounded-3xl p-8 text-center nx-glow">
            <div className="size-16 rounded-full bg-rose-500/15 text-rose-300 grid place-items-center mx-auto mb-4">
              <Lock className="size-8" />
            </div>
            <h1 className="text-2xl font-bold text-white">403 · Access Denied</h1>
            <p className="text-sm text-muted-foreground mt-2">
              Super Admin access required to view the NEXTRADEPRO admin panel.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Button
                className="nx-brand-gradient text-white"
                onClick={() => navigate("home")}
              >
                Back to Home
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("admin-login")}
              >
                Try Staff Login
              </Button>
            </div>
            <div className="mt-6 nx-glass-soft rounded-lg p-3 text-[11px] text-muted-foreground text-left">
              <div className="flex items-center gap-1.5 text-amber-300 font-semibold mb-1">
                <ShieldAlert className="size-3.5" /> Demo Credentials
              </div>
              <div>Super Admin: <code className="text-cyan-300">admin@nextradepro.to</code> / <code className="text-cyan-300">NxAdmin2025!</code></div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const meta = SECTION_META[section];
  const SectionIcon = meta.icon;

  function handleSync() {
    setSyncTick((t) => t + 1);
    toast.success("Data refreshed");
  }

  return (
    <main className="flex-1 pt-20 pb-10 nx-fade-in">
      <Toaster richColors position="top-center" />
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid lg:grid-cols-[260px_1fr] gap-4">
          <AdminSidebar section={section} setSection={setSection} />

          <div className="space-y-4 min-w-0">
            {/* title bar */}
            <div className="nx-glass rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl nx-brand-gradient grid place-items-center text-white shrink-0">
                  <SectionIcon className="size-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-bold text-white leading-tight truncate">{meta.title}</h1>
                  <p className="text-xs text-muted-foreground truncate">{meta.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" onClick={handleSync}>
                  <RefreshCw className="size-3.5 mr-1.5" /> Sync
                </Button>
                <div className="flex items-center gap-2 nx-glass-soft rounded-xl px-2.5 py-1.5">
                  <Avatar className="size-7">
                    <AvatarFallback className="nx-brand-gradient text-white text-xs font-bold">
                      {user.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="leading-none">
                    <div className="text-xs font-semibold text-white">{user.name}</div>
                    <div className="text-[10px] text-cyan-300 uppercase tracking-wider">Super Admin</div>
                  </div>
                </div>
              </div>
            </div>

            {/* active section */}
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {section === "dashboard" && <DashboardSection syncTick={syncTick} />}
              {section === "users" && <UsersSection syncTick={syncTick} />}
              {section === "trades" && <TradesSection syncTick={syncTick} />}
              {section === "wallet" && <WalletSection />}
              {section === "market" && <MarketSection />}
              {section === "payments" && <PaymentsSection />}
              {section === "messaging" && <MessagingSection />}
              {section === "reports" && <ReportsSection />}
              {section === "security" && <SecuritySection />}
              {section === "settings" && <SettingsSection />}
            </motion.div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default AdminView;
