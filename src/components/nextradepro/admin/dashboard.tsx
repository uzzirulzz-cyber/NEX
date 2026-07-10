"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  DollarSign,
  Layers,
  TrendingUp,
  Users as UsersIcon,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth-store";
import {
  CardSkeleton,
  fmtMoney,
  SectionShell,
  StatCard,
  type AdminStats,
} from "./shared";

const STATUS_PILLS = [
  { label: "Trading Engine", value: "Operational" },
  { label: "API Gateway", value: "Operational" },
  { label: "Database", value: "Operational" },
  { label: "Wallet Sync", value: "Operational" },
];

const COIN_COLORS: Record<string, string> = {
  BTC: "#f7931a",
  ETH: "#627eea",
  BNB: "#f3ba2f",
  SOL: "#14f195",
  XRP: "#94a3b8",
  ADA: "#0033ad",
  DOGE: "#c2a633",
  AVAX: "#e84142",
  DOT: "#e6007a",
  MATIC: "#8247e5",
  LINK: "#2a5ada",
  USDT: "#26a17b",
};

export function DashboardSection({ syncTick }: { syncTick: number }) {
  const user = useAuth((s) => s.user);
  const userId = user?.id ?? "";
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<number>(Date.now());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const headers: Record<string, string> = userId
      ? { "x-user-id": userId }
      : {};
    (async () => {
      try {
        const res = await fetch("/api/admin/stats", { headers });
        const data = await res.json();
        if (!mountedRef.current) return;
        if (res.ok) {
          setStats(data as AdminStats);
          setError(null);
          setLastSync(Date.now());
        } else {
          setError(data?.error || "Failed to load stats");
        }
      } catch {
        if (mountedRef.current) setError("Network error");
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    })();
    return () => {
      mountedRef.current = false;
    };
  }, [syncTick, userId]);

  // refresh "Xs ago" string every 5s
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => (t + 1) % 1_000_000);
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const secondsAgo = Math.max(0, Math.floor((Date.now() - lastSync) / 1000));

  if (loading && !stats) {
    return (
      <SectionShell>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </SectionShell>
    );
  }

  if (error && !stats) {
    return (
      <SectionShell>
        <div className="nx-glass rounded-2xl p-8 text-center">
          <AlertTriangle className="size-8 mx-auto text-amber-400 mb-2" />
          <div className="text-sm font-semibold text-white">{error}</div>
          <div className="text-xs text-muted-foreground mt-1">
            Make sure the API server is running and your admin session is valid.
          </div>
        </div>
      </SectionShell>
    );
  }

  const s = stats!;
  const maxVol = Math.max(1, ...s.coinVolume.map((c) => c.count));

  return (
    <SectionShell>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={UsersIcon}
          label="Total Users"
          value={s.totalUsers.toLocaleString()}
          delta={`${s.activeUsers} active 24h`}
          deltaTone="up"
          tone="teal"
        />
        <StatCard
          icon={Activity}
          label="Active Users 24h"
          value={s.activeUsers.toLocaleString()}
          delta="Unique traders"
          deltaTone="neutral"
          tone="blue"
        />
        <StatCard
          icon={TrendingUp}
          label="Total Trades"
          value={s.totalTrades.toLocaleString()}
          delta={`${s.activeTrades} active now`}
          deltaTone="up"
          tone="violet"
        />
        <StatCard
          icon={Layers}
          label="Active Trades"
          value={s.activeTrades.toLocaleString()}
          delta="Live positions"
          deltaTone="neutral"
          tone="amber"
        />
        <StatCard
          icon={DollarSign}
          label="Revenue"
          value={fmtMoney(s.revenue)}
          delta="House profit"
          deltaTone={s.revenue >= 0 ? "up" : "down"}
          tone="green"
        />
        <StatCard
          icon={ArrowUpFromLine}
          label="Today's Deposits"
          value={fmtMoney(s.todayDeposits)}
          delta={`${fmtMoney(s.totalDeposits)} all-time`}
          deltaTone="up"
          tone="teal"
        />
        <StatCard
          icon={ArrowDownToLine}
          label="Today's Withdrawals"
          value={fmtMoney(s.todayWithdrawals)}
          delta={`${fmtMoney(s.totalWithdrawals)} all-time`}
          deltaTone="down"
          tone="red"
        />
        <StatCard
          icon={AlertTriangle}
          label="Pending Approvals"
          value={s.pendingApprovals.toLocaleString()}
          delta="Awaiting action"
          deltaTone={s.pendingApprovals > 0 ? "down" : "neutral"}
          tone="amber"
        />
      </div>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-4">
        <div className="nx-glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Revenue · Last 7 days</h3>
              <p className="text-xs text-muted-foreground">
                House profit from settled trades
              </p>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-emerald-400">
                {fmtMoney(s.revenueSeries.reduce((a, b) => a + b.revenue, 0))}
              </div>
              <div className="text-[11px] text-muted-foreground">7d total</div>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={s.revenueSeries}
                margin={{ top: 6, right: 6, bottom: 0, left: 0 }}
              >
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.55} />
                    <stop offset="50%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#8a98b3", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#8a98b3", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={50}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(10,17,31,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 12,
                    color: "#e8eef7",
                  }}
                  formatter={(v: number) => [fmtMoney(v), "Revenue"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="nx-glass rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white mb-1">Top Coins by Volume</h3>
          <p className="text-xs text-muted-foreground mb-4">Trade count · all-time</p>
          {s.coinVolume.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No trade volume yet.
            </div>
          ) : (
            <div className="space-y-3">
              {s.coinVolume.map((c) => {
                const pct = Math.round((c.count / maxVol) * 100);
                const color = COIN_COLORS[c.symbol] || "#06b6d4";
                return (
                  <div key={c.symbol}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-2 font-medium text-white">
                        <span
                          className="size-2 rounded-full"
                          style={{ background: color }}
                        />
                        {c.symbol}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {c.count} trades
                      </span>
                    </div>
                    <Progress value={pct} className="h-1.5 bg-white/5" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="nx-glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white">System Status</h3>
          <span className="text-[11px] text-muted-foreground">
            Last sync: {secondsAgo}s ago
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {STATUS_PILLS.map((p) => (
            <div
              key={p.label}
              className="nx-glass-soft rounded-xl px-3 py-2.5 flex items-center gap-2"
            >
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-medium text-white truncate">{p.label}</div>
                <div className="text-[10px] text-emerald-400">{p.value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}
