"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Toaster } from "sonner";
import {
  Activity,
  Copy,
  Lock,
  RefreshCw,
  Search,
  Snowflake,
  Unlock,
  Users as UsersIcon,
  Wallet as WalletIcon,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import {
  DirectionBadge,
  fmtDate,
  fmtMoney,
  ResultBadge,
  RowSkeleton,
  shortId,
  StatCard,
  type AdminTrade,
  type AdminUser,
} from "./admin/shared";

export function SubAgentView() {
  const user = useAuth((s) => s.user);
  const navigate = useAuth((s) => s.navigate);

  const [customers, setCustomers] = useState<AdminUser[]>([]);
  const [trades, setTrades] = useState<AdminTrade[]>([]);
  const [loadingC, setLoadingC] = useState(true);
  const [loadingT, setLoadingT] = useState(true);
  const [search, setSearch] = useState("");
  const mountedRef = useRef(true);

  // 403 guard
  if (!user || user.role !== "SUB_AGENT") {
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
              Sub-Agent access required to view this dashboard.
            </p>
            <Button className="nx-brand-gradient text-white mt-6" onClick={() => navigate("home")}>
              Back to Home
            </Button>
            <div className="mt-6 nx-glass-soft rounded-lg p-3 text-[11px] text-muted-foreground text-left">
              <div>Demo Sub-Agent: <code className="text-cyan-300">subagent1@nextradepro.to</code> / <code className="text-cyan-300">SubAgent2025!</code></div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return <SubAgentDashboard
    user={user}
    customers={customers}
    setCustomers={setCustomers}
    trades={trades}
    setTrades={setTrades}
    loadingC={loadingC}
    setLoadingC={setLoadingC}
    loadingT={loadingT}
    setLoadingT={setLoadingT}
    search={search}
    setSearch={setSearch}
    mountedRef={mountedRef}
  />;
}

interface DashboardProps {
  user: ReturnType<typeof useAuth.getState>["user"];
  customers: AdminUser[];
  setCustomers: (v: AdminUser[] | ((p: AdminUser[]) => AdminUser[])) => void;
  trades: AdminTrade[];
  setTrades: (v: AdminTrade[] | ((p: AdminTrade[]) => AdminTrade[])) => void;
  loadingC: boolean;
  setLoadingC: (v: boolean) => void;
  loadingT: boolean;
  setLoadingT: (v: boolean) => void;
  search: string;
  setSearch: (v: string) => void;
  mountedRef: React.MutableRefObject<boolean>;
}

function SubAgentDashboard(props: DashboardProps) {
  const { user, customers, setCustomers, trades, setTrades, loadingC, setLoadingC, loadingT, setLoadingT, search, setSearch, mountedRef } = props;

  const userId = user?.id ?? "";

  useEffect(() => {
    mountedRef.current = true;
    (async () => {
      try {
        const res = await fetch("/api/subagent/customers", {
          headers: { "x-user-id": userId },
        });
        const data = await res.json();
        if (!mountedRef.current) return;
        if (res.ok && Array.isArray(data.customers)) {
          setCustomers(data.customers as AdminUser[]);
        }
      } catch {
        /* silent */
      } finally {
        if (mountedRef.current) setLoadingC(false);
      }
    })();
    (async () => {
      try {
        const res = await fetch("/api/subagent/trades", {
          headers: { "x-user-id": userId },
        });
        const data = await res.json();
        if (!mountedRef.current) return;
        if (res.ok && Array.isArray(data.trades)) {
          setTrades(data.trades as AdminTrade[]);
        }
      } catch {
        /* silent */
      } finally {
        if (mountedRef.current) setLoadingT(false);
      }
    })();
    return () => {
      mountedRef.current = false;
    };
  }, [userId, setCustomers, setTrades, setLoadingC, setLoadingT, mountedRef]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.uid.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const totalBalance = customers.reduce((a, b) => a + (b.balance ?? 0), 0);
  const activeCustomers = customers.filter((c) => !c.frozen).length;
  const customerTradeCount = trades.length;

  async function toggleFreeze(c: AdminUser) {
    const action = c.frozen ? "UNFREEZE" : "FREEZE";
    try {
      const res = await fetch("/api/subagent/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ userId: c.id, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || "Action failed");
        return;
      }
      toast.success(`${action === "FREEZE" ? "Froze" : "Unfroze"} ${c.name}`);
      setCustomers((prev) => prev.map((x) => x.id === c.id ? { ...x, frozen: action === "FREEZE" } : x));
    } catch {
      toast.error("Network error");
    }
  }

  function copyInvite() {
    if (user?.invitationCode) {
      navigator.clipboard?.writeText(user.invitationCode).catch(() => {});
      toast.success("Invitation code copied");
    }
  }

  return (
    <main className="flex-1 pt-20 pb-10 nx-fade-in">
      <Toaster richColors position="top-center" />
      <div className="mx-auto max-w-7xl px-4 space-y-5">
        {/* header */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Welcome, <span className="nx-text-gradient">{user?.name}</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Sub-Agent Dashboard · NEXTRADEPRO
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user?.invitationCode && (
              <Badge className="bg-violet-500/15 text-violet-300 border-violet-500/30 hover:bg-violet-500/15 px-3 py-1.5">
                Invitation Code: <span className="font-mono ml-1.5">{user.invitationCode}</span>
              </Badge>
            )}
          </div>
        </div>

        {/* stat cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={UsersIcon} label="My Customers" value={customers.length} tone="teal" />
          <StatCard icon={Activity} label="Active Customers" value={activeCustomers} tone="green" delta="Not frozen" />
          <StatCard icon={WalletIcon} label="Total Customer Balance" value={fmtMoney(totalBalance)} tone="blue" />
          <StatCard icon={Activity} label="Customer Trades" value={customerTradeCount} tone="violet" />
        </div>

        {/* invitation code share card */}
        <div className="nx-glass rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 size-40 rounded-full blur-3xl bg-gradient-to-br from-violet-500/30 to-blue-500/10" />
          <div className="relative flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Your Invitation Code</div>
              <div className="text-3xl font-bold font-mono text-white mt-1 tracking-wider">
                {user?.invitationCode || "—"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Share this code with new customers to link them to your account.</p>
            </div>
            <Button className="nx-brand-gradient text-white" onClick={copyInvite}>
              <Copy className="size-3.5 mr-1.5" /> Copy Code
            </Button>
          </div>
        </div>

        {/* customers table */}
        <div className="nx-glass rounded-2xl p-4">
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <div>
              <h3 className="text-sm font-bold text-white">My Customers</h3>
              <p className="text-xs text-muted-foreground">{filtered.length} shown · {customers.length} total</p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 w-56"
              />
            </div>
          </div>
          {loadingC ? (
            <RowSkeleton cols={5} />
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No customers yet. Share your invitation code to recruit customers.
            </div>
          ) : (
            <div className="max-h-[420px] overflow-y-auto nx-scroll rounded-lg border border-white/5">
              <Table>
                <TableHeader className="sticky top-0 bg-[#0a111f]/95 backdrop-blur z-10">
                  <TableRow className="border-white/5 hover:bg-transparent">
                    <TableHead className="text-xs">Customer</TableHead>
                    <TableHead className="text-xs">UID</TableHead>
                    <TableHead className="text-xs text-right">Balance</TableHead>
                    <TableHead className="text-xs text-right">Trades</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => (
                    <TableRow key={c.id} className="border-white/5">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-8">
                            <AvatarFallback className="nx-brand-gradient text-white text-xs font-bold">
                              {c.name.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{c.name}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{c.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">{c.uid}</TableCell>
                      <TableCell className="text-right text-xs font-semibold text-white tabular-nums">{fmtMoney(c.balance)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{c.tradesCount}</TableCell>
                      <TableCell>
                        {c.frozen ? (
                          <Badge className="bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/15">Frozen</Badge>
                        ) : (
                          <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7"
                          onClick={() => toggleFreeze(c)}
                        >
                          {c.frozen ? (
                            <>
                              <Unlock className="size-3 mr-1" /> Unfreeze
                            </>
                          ) : (
                            <>
                              <Snowflake className="size-3 mr-1" /> Freeze
                            </>
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* recent trades */}
        <div className="nx-glass rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-white">Recent Customer Trades</h3>
              <p className="text-xs text-muted-foreground">Last {Math.min(10, trades.length)} trades</p>
            </div>
            <Badge variant="outline" className="text-xs">{trades.length} total</Badge>
          </div>
          {loadingT ? (
            <RowSkeleton cols={5} />
          ) : trades.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">No customer trades yet.</div>
          ) : (
            <div className="space-y-1.5">
              {trades.slice(0, 10).map((t) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="nx-glass-soft rounded-lg p-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={cn(
                      "size-8 rounded-lg grid place-items-center text-xs font-bold",
                      t.direction === "UP" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
                    )}>
                      {t.direction === "UP" ? "▲" : "▼"}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {t.symbol} · {t.duration}s
                      </div>
                      <div className="text-[10px] text-muted-foreground truncate">
                        {t.user?.name || "—"} · {shortId(t.id)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <DirectionBadge direction={t.direction} />
                    <div className="text-right">
                      <div className="text-xs font-semibold text-white tabular-nums">{fmtMoney(t.amount)}</div>
                      <div className={cn(
                        "text-[10px] font-semibold tabular-nums",
                        (t.profit ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                      )}>
                        {(t.profit ?? 0) >= 0 ? "+" : ""}{fmtMoney(t.profit ?? 0)}
                      </div>
                    </div>
                    <ResultBadge result={t.result} />
                    <div className="text-[10px] text-muted-foreground hidden sm:block w-32 text-right">
                      {fmtDate(t.createdAt)}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 text-[10px] text-muted-foreground">
          <RefreshCw className="size-3" /> Refresh page to see latest data
        </div>
      </div>
    </main>
  );
}

export default SubAgentView;
