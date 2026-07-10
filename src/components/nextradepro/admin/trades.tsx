"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  MoreHorizontal,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  SectionShell,
  shortId,
  type AdminTrade,
} from "./shared";

type FilterKey = "all" | "active" | "settled" | "pending";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "settled", label: "Settled" },
  { key: "pending", label: "Pending" },
];

export function TradesSection({ syncTick }: { syncTick: number }) {
  const user = useAuth((s) => s.user);
  const userId = user?.id ?? "";
  const [trades, setTrades] = useState<AdminTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>("all");
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/trades", {
          headers: { "x-user-id": userId },
        });
        const data = await res.json();
        if (!mounted.current) return;
        if (res.ok && Array.isArray(data.trades)) {
          setTrades(data.trades as AdminTrade[]);
          setError(null);
        } else {
          setError(data?.error || "Failed to load trades");
        }
      } catch {
        if (mounted.current) setError("Network error");
      } finally {
        if (mounted.current) setLoading(false);
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [syncTick, userId]);

  const counts = React.useMemo(() => {
    return {
      all: trades.length,
      active: trades.filter((t) => t.status === "ACTIVE").length,
      settled: trades.filter((t) => t.status === "SETTLED").length,
      pending: trades.filter((t) => t.status === "ACTIVE" && t.result === "PENDING").length,
    };
  }, [trades]);

  const filtered = React.useMemo(() => {
    if (filter === "all") return trades;
    if (filter === "active") return trades.filter((t) => t.status === "ACTIVE");
    if (filter === "settled") return trades.filter((t) => t.status === "SETTLED");
    return trades.filter((t) => t.status === "ACTIVE" && t.result === "PENDING");
  }, [trades, filter]);

  return (
    <SectionShell>
      <div className="flex items-center gap-2 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-medium transition-all",
              filter === f.key
                ? "nx-brand-gradient text-white nx-glow"
                : "nx-glass text-muted-foreground hover:text-white"
            )}
          >
            {f.label} <span className="ml-1 opacity-60 tabular-nums">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      <div className="nx-glass rounded-2xl p-4">
        {error ? (
          <div className="py-8 text-center text-sm text-rose-300">{error}</div>
        ) : loading ? (
          <RowSkeleton cols={9} />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No trades match this filter.
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto nx-scroll rounded-lg border border-white/5">
            <Table>
              <TableHeader className="sticky top-0 bg-[#0a111f]/95 backdrop-blur z-10">
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="text-xs">ID</TableHead>
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs">Symbol</TableHead>
                  <TableHead className="text-xs">Dir</TableHead>
                  <TableHead className="text-xs">Dur</TableHead>
                  <TableHead className="text-xs text-right">Amount</TableHead>
                  <TableHead className="text-xs text-right">Entry</TableHead>
                  <TableHead className="text-xs text-right">Exit</TableHead>
                  <TableHead className="text-xs">Result</TableHead>
                  <TableHead className="text-xs text-right">Profit</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs">Time</TableHead>
                  <TableHead className="text-xs text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((t) => (
                  <TableRow key={t.id} className="border-white/5">
                    <TableCell className="text-[10px] font-mono text-muted-foreground">{shortId(t.id)}</TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-white">{t.user?.name || "—"}</div>
                      <div className="text-[10px] text-muted-foreground">{t.user?.email}</div>
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-white">{t.symbol}</TableCell>
                    <TableCell><DirectionBadge direction={t.direction} /></TableCell>
                    <TableCell className="text-xs tabular-nums">{t.duration}s</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{fmtMoney(t.amount)}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{t.entryPrice != null ? t.entryPrice.toFixed(2) : "—"}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{t.exitPrice != null ? t.exitPrice.toFixed(2) : "—"}</TableCell>
                    <TableCell><ResultBadge result={t.result} /></TableCell>
                    <TableCell className={cn("text-right text-xs font-semibold tabular-nums", (t.profit ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400")}>
                      {(t.profit ?? 0) >= 0 ? "+" : ""}{fmtMoney(t.profit ?? 0)}
                    </TableCell>
                    <TableCell>
                      {t.status === "ACTIVE" ? (
                        <Badge className="bg-cyan-500/15 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/15">
                          <Clock className="size-3 mr-1" /> Active
                        </Badge>
                      ) : t.status === "SETTLED" ? (
                        <Badge className="bg-slate-500/15 text-slate-300 border-slate-500/30 hover:bg-slate-500/15">Settled</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs">Cancelled</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-[10px] text-muted-foreground">{fmtDate(t.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => toast("Demo only — Force Win not implemented", { icon: <CheckCircle2 className="size-4 text-emerald-400" /> })}>
                            <TrendingUp className="size-3.5 mr-2 text-emerald-400" /> Force Win
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast("Demo only — Force Lose not implemented", { icon: <AlertTriangle className="size-4 text-amber-400" /> })}>
                            <TrendingDown className="size-3.5 mr-2 text-rose-400" /> Force Lose
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast("Demo only — Cancel Trade not implemented", { icon: <Ban className="size-4 text-rose-400" /> })}>
                            <Ban className="size-3.5 mr-2" /> Cancel Trade
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <div className="mt-2 flex items-center justify-end">
          <Button variant="ghost" size="sm" onClick={() => toast.info("Refreshed")}>
            <RefreshCw className="size-3.5 mr-1.5" /> Refresh
          </Button>
        </div>
      </div>
    </SectionShell>
  );
}
