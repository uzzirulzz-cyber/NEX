"use client";

import * as React from "react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Area,
  AreaChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DollarSign,
  Download,
  FileSpreadsheet,
  TrendingUp,
  Users as UsersIcon,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fmtMoney, SectionShell, StatCard } from "./shared";

type Period = "daily" | "weekly" | "monthly";

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSeries(period: Period) {
  const points = period === "daily" ? 30 : period === "weekly" ? 12 : 12;
  const labels: string[] = [];
  const rng = mulberry32(period === "daily" ? 1 : period === "weekly" ? 2 : 3);
  const now = new Date();
  for (let i = points - 1; i >= 0; i--) {
    if (period === "daily") {
      const d = new Date(now.getTime() - i * 86400_000);
      labels.push(`${d.getMonth() + 1}/${d.getDate()}`);
    } else if (period === "weekly") {
      labels.push(`W${points - i}`);
    } else {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(d.toLocaleString("en-US", { month: "short" }));
    }
  }
  let rev = 8000, dep = 6000, wd = 4000, vol = 200, users = 1200;
  const data = labels.map((label, i) => {
    rev = Math.max(500, rev + (rng() - 0.45) * 2500);
    dep = Math.max(500, dep + (rng() - 0.4) * 2000);
    wd = Math.max(300, wd + (rng() - 0.5) * 1800);
    vol = Math.max(20, vol + (rng() - 0.45) * 60);
    users = Math.max(100, users + (rng() - 0.3) * 80);
    return {
      label,
      revenue: Math.round(rev),
      deposits: Math.round(dep),
      withdrawals: Math.round(wd),
      volume: Math.round(vol),
      users: Math.round(users),
      _i: i,
    };
  });
  return data;
}

const tooltipStyle = {
  background: "rgba(10,17,31,0.95)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12,
  color: "#e8eef7",
  fontSize: 12,
};

export function ReportsSection() {
  const [period, setPeriod] = useState<Period>("daily");
  const data = useMemo(() => buildSeries(period), [period]);

  const totals = useMemo(() => {
    const revenue = data.reduce((a, b) => a + b.revenue, 0);
    const deposits = data.reduce((a, b) => a + b.deposits, 0);
    const withdrawals = data.reduce((a, b) => a + b.withdrawals, 0);
    const volume = data.reduce((a, b) => a + b.volume, 0);
    return { revenue, deposits, withdrawals, volume };
  }, [data]);

  return (
    <SectionShell>
      {/* period selector */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 nx-glass rounded-xl p-1">
          {(["daily", "weekly", "monthly"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs font-medium capitalize transition-all",
                period === p ? "nx-brand-gradient text-white" : "text-muted-foreground hover:text-white"
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => toast.success("PDF exported (demo)")}>
            <Download className="size-3.5 mr-1.5" /> Export PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => toast.success("Excel exported (demo)")}>
            <FileSpreadsheet className="size-3.5 mr-1.5" /> Export Excel
          </Button>
        </div>
      </div>

      {/* summary */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={DollarSign} label="Total Revenue" value={fmtMoney(totals.revenue)} delta={`${period}`} tone="green" />
        <StatCard icon={TrendingUp} label="Trade Volume" value={totals.volume.toLocaleString()} delta={`${period}`} tone="violet" />
        <StatCard icon={Wallet} label="Total Deposits" value={fmtMoney(totals.deposits)} delta={`${period}`} tone="teal" />
        <StatCard icon={UsersIcon} label="Net Users Added" value={`+${data.reduce((a, b) => a + Math.round(b.users / 100), 0)}`} delta={`${period}`} tone="blue" />
      </div>

      {/* charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        <ChartCard title="Revenue" subtitle={`${period === "daily" ? "Daily" : period === "weekly" ? "Weekly" : "Monthly"} revenue`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="revBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2dd4bf" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#8a98b3", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#8a98b3", fontSize: 10 }} axisLine={false} tickLine={false} width={50} tickFormatter={(v) => `$${v / 1000}k`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmtMoney(v), "Revenue"]} />
              <Bar dataKey="revenue" fill="url(#revBar)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="User Growth" subtitle="Cumulative user count">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#8a98b3", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#8a98b3", fontSize: 10 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [v.toLocaleString(), "Users"]} />
              <Area type="monotone" dataKey="users" stroke="#06b6d4" strokeWidth={2} fill="url(#userGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Deposits vs Withdrawals" subtitle="Stacked comparison">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#8a98b3", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#8a98b3", fontSize: 10 }} axisLine={false} tickLine={false} width={50} tickFormatter={(v) => `$${v / 1000}k`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number, n: string) => [fmtMoney(v), n === "deposits" ? "Deposits" : "Withdrawals"]} />
              <Legend wrapperStyle={{ fontSize: 11, color: "#8a98b3" }} />
              <Bar dataKey="deposits" stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} />
              <Bar dataKey="withdrawals" stackId="a" fill="#ef4444" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Trade Volume" subtitle="Trades per period">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#8a98b3", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#8a98b3", fontSize: 10 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [v.toLocaleString(), "Trades"]} />
              <Line type="monotone" dataKey="volume" stroke="#c084fc" strokeWidth={2.5} dot={{ r: 3, fill: "#c084fc" }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </SectionShell>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="nx-glass rounded-2xl p-5">
      <div className="mb-3">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="h-56">{children}</div>
    </div>
  );
}
