"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/* ----------------------------- types ----------------------------- */

export type AdminSection =
  | "dashboard"
  | "users"
  | "trades"
  | "wallet"
  | "market"
  | "payments"
  | "messaging"
  | "reports"
  | "security"
  | "settings";

export interface SafeUserLite {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: "CUSTOMER" | "SUB_AGENT" | "SUPER_ADMIN";
  phone?: string | null;
  country?: string | null;
  balance: number;
  frozenFunds: number;
  vipLevel: number;
  kycStatus?: string;
  walletLocked?: boolean;
  frozen?: boolean;
  mustChangePassword: boolean;
  invitationCode?: string | null;
  linkedSubAgentId?: string | null;
}

export interface AdminUser extends SafeUserLite {
  tradesCount: number;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminTrade {
  id: string;
  userId: string;
  symbol: string;
  direction: "UP" | "DOWN";
  duration: number;
  amount: number;
  entryPrice: number | null;
  exitPrice: number | null;
  result: "WIN" | "LOSE" | "PENDING";
  status: "ACTIVE" | "SETTLED" | "CANCELLED";
  profit: number;
  createdAt: string;
  settledAt: string | null;
  user: { id: string; name: string; email: string };
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalTrades: number;
  activeTrades: number;
  revenue: number;
  totalDeposits: number;
  totalWithdrawals: number;
  todayDeposits: number;
  todayWithdrawals: number;
  pendingApprovals: number;
  revenueSeries: { date: string; revenue: number }[];
  coinVolume: { symbol: string; count: number }[];
}

/* ----------------------------- helpers ----------------------------- */

export function fmtMoney(n: number): string {
  const v = Number.isFinite(n) ? n : 0;
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  return `${sign}$${abs.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function fmtDate(d: string | Date | null | undefined): string {
  if (!d) return "—";
  try {
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "—";
    return dt.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export function shortId(id: string): string {
  return id ? id.slice(0, 8) : "—";
}

/* ----------------------------- components ----------------------------- */

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  delta?: string;
  deltaTone?: "up" | "down" | "neutral";
  sublabel?: string;
  tone?: "teal" | "blue" | "amber" | "green" | "red" | "violet";
}

const TONE_GRADIENT: Record<NonNullable<StatCardProps["tone"]>, string> = {
  teal: "from-teal-500/20 to-cyan-500/10 text-teal-300",
  blue: "from-blue-500/20 to-indigo-500/10 text-blue-300",
  amber: "from-amber-500/20 to-orange-500/10 text-amber-300",
  green: "from-emerald-500/20 to-green-500/10 text-emerald-300",
  red: "from-rose-500/20 to-red-500/10 text-rose-300",
  violet: "from-violet-500/20 to-purple-500/10 text-violet-300",
};

export function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  deltaTone = "neutral",
  sublabel,
  tone = "teal",
}: StatCardProps) {
  const deltaColor =
    deltaTone === "up"
      ? "text-emerald-400"
      : deltaTone === "down"
      ? "text-rose-400"
      : "text-muted-foreground";
  return (
    <div className="nx-glass rounded-2xl p-5 relative overflow-hidden">
      <div
        className={cn(
          "absolute -right-6 -top-6 size-24 rounded-full blur-2xl bg-gradient-to-br opacity-60",
          TONE_GRADIENT[tone]
        )}
      />
      <div className="relative flex items-start justify-between">
        <div className="min-w-0">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {label}
          </div>
          <div className="mt-1.5 text-2xl font-bold text-white tabular-nums truncate">
            {value}
          </div>
          {sublabel && (
            <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
              {sublabel}
            </div>
          )}
          {delta && (
            <div className={cn("mt-1 text-xs font-semibold", deltaColor)}>
              {delta}
            </div>
          )}
        </div>
        <div
          className={cn(
            "size-10 rounded-xl grid place-items-center bg-gradient-to-br shrink-0",
            TONE_GRADIENT[tone]
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>
    </div>
  );
}

interface SectionHeaderProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap">
      <div className="flex items-start gap-3">
        <div className="size-10 rounded-xl nx-brand-gradient grid place-items-center text-white shrink-0">
          <Icon className="size-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white leading-tight">{title}</h2>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ status }: { status: boolean | "frozen" | "active" | "pending" }) {
  const frozen =
    status === "frozen" || status === true || status === "pending";
  if (status === "pending") {
    return (
      <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/15">
        Pending
      </Badge>
    );
  }
  return frozen ? (
    <Badge className="bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/15">
      Frozen
    </Badge>
  ) : (
    <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15">
      Active
    </Badge>
  );
}

export function ResultBadge({ result }: { result: string }) {
  if (result === "WIN") {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15">
        Win
      </Badge>
    );
  }
  if (result === "LOSE") {
    return (
      <Badge className="bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/15">
        Lose
      </Badge>
    );
  }
  return (
    <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/15">
      Pending
    </Badge>
  );
}

export function DirectionBadge({ direction }: { direction: "UP" | "DOWN" }) {
  return direction === "UP" ? (
    <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15">
      ▲ Up
    </Badge>
  ) : (
    <Badge className="bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/15">
      ▼ Down
    </Badge>
  );
}

export function RoleBadge({ role }: { role: string }) {
  if (role === "SUPER_ADMIN") {
    return (
      <Badge className="bg-cyan-500/15 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/15">
        Super Admin
      </Badge>
    );
  }
  if (role === "SUB_AGENT") {
    return (
      <Badge className="bg-violet-500/15 text-violet-300 border-violet-500/30 hover:bg-violet-500/15">
        Sub-Agent
      </Badge>
    );
  }
  return (
    <Badge className="bg-slate-500/15 text-slate-300 border-slate-500/30 hover:bg-slate-500/15">
      Customer
    </Badge>
  );
}

export function SectionShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={cn("space-y-5", className)}
    >
      {children}
    </motion.div>
  );
}

export function RowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2.5">
          {Array.from({ length: cols }).map((__, j) => (
            <Skeleton key={j} className="h-5 flex-1 bg-white/5" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="nx-glass rounded-2xl p-6 space-y-3">
      <Skeleton className="h-5 w-32 bg-white/5" />
      <Skeleton className="h-8 w-40 bg-white/5" />
      <Skeleton className="h-3 w-24 bg-white/5" />
    </div>
  );
}

export function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="py-12 text-center">
      <div className="text-sm font-medium text-white">{title}</div>
      {subtitle && (
        <div className="text-xs text-muted-foreground mt-1">{subtitle}</div>
      )}
    </div>
  );
}
