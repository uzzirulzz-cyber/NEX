"use client";

import * as React from "react";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  DollarSign,
  Snowflake,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { fmtDate, fmtMoney, SectionShell, StatCard } from "./shared";

interface PendingRow {
  id: string;
  user: string;
  email: string;
  method: string;
  amount: number;
  createdAt: string;
}

const PENDING_DEPOSITS: PendingRow[] = [
  { id: "d1", user: "Alice Tan", email: "alice@example.com", method: "USDT TRC20", amount: 500, createdAt: new Date(Date.now() - 3600_000).toISOString() },
  { id: "d2", user: "Bob Kim", email: "bob@example.com", method: "BTC", amount: 1200, createdAt: new Date(Date.now() - 7200_000).toISOString() },
  { id: "d3", user: "Charlie Lee", email: "charlie@example.com", method: "Visa", amount: 250, createdAt: new Date(Date.now() - 1800_000).toISOString() },
];

const PENDING_WITHDRAWALS: PendingRow[] = [
  { id: "w1", user: "Dana Wu", email: "dana@example.com", method: "ETH", amount: 800, createdAt: new Date(Date.now() - 5400_000).toISOString() },
  { id: "w2", user: "Eli Park", email: "eli@example.com", method: "Bank Wire", amount: 3200, createdAt: new Date(Date.now() - 9000_000).toISOString() },
];

const LEDGER = [
  { id: "t1", user: "Alice Tan", type: "CREDIT", amount: 500, status: "APPROVED", note: "Admin credit", createdAt: new Date(Date.now() - 3600_000).toISOString() },
  { id: "t2", user: "Bob Kim", type: "DEBIT", amount: 100, status: "APPROVED", note: "Admin debit", createdAt: new Date(Date.now() - 7200_000).toISOString() },
  { id: "t3", user: "Charlie Lee", type: "FREEZE", amount: 50, status: "APPROVED", note: "Suspicious activity", createdAt: new Date(Date.now() - 10800_000).toISOString() },
  { id: "t4", user: "Dana Wu", type: "DEPOSIT", amount: 1200, status: "APPROVED", note: "BTC deposit", createdAt: new Date(Date.now() - 14400_000).toISOString() },
  { id: "t5", user: "Eli Park", type: "WITHDRAWAL", amount: 800, status: "PENDING", note: "ETH withdrawal", createdAt: new Date(Date.now() - 18000_000).toISOString() },
];

export function WalletSection() {
  const [freezeAll, setFreezeAll] = useState(false);
  const [adjustUser, setAdjustUser] = useState("alice");
  const [adjustAmt, setAdjustAmt] = useState("");
  const [adjustDir, setAdjustDir] = useState<"CREDIT" | "DEBIT">("CREDIT");
  const [adjustReason, setAdjustReason] = useState("");

  return (
    <SectionShell>
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard icon={DollarSign} label="Total Liquidity" value={fmtMoney(482_350)} delta="Across all wallets" tone="teal" />
        <StatCard icon={ArrowUpFromLine} label="Pending Deposits" value={PENDING_DEPOSITS.length} delta={fmtMoney(PENDING_DEPOSITS.reduce((a, b) => a + b.amount, 0))} tone="green" />
        <StatCard icon={ArrowDownToLine} label="Pending Withdrawals" value={PENDING_WITHDRAWALS.length} delta={fmtMoney(PENDING_WITHDRAWALS.reduce((a, b) => a + b.amount, 0))} tone="red" />
      </div>

      {/* master freeze switch */}
      <div className="nx-glass rounded-2xl p-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-xl bg-rose-500/15 text-rose-300 grid place-items-center">
              <Snowflake className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Freeze All Withdrawals</h3>
              <p className="text-xs text-muted-foreground">Emergency kill switch. Halts all pending and new withdrawal requests.</p>
            </div>
          </div>
          <Switch checked={freezeAll} onCheckedChange={setFreezeAll} />
        </div>
        {freezeAll && (
          <div className="mt-3 flex items-start gap-2 nx-glass-soft rounded-lg p-2.5 text-[11px] text-amber-300 border border-amber-500/30">
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <span>Withdrawals are FROZEN platform-wide. No user can submit or claim withdrawals until this switch is turned off.</span>
          </div>
        )}
      </div>

      {/* pending tables */}
      <div className="grid lg:grid-cols-2 gap-4">
        <PendingTable title="Pending Deposits" rows={PENDING_DEPOSITS} tone="green" />
        <PendingTable title="Pending Withdrawals" rows={PENDING_WITHDRAWALS} tone="red" />
      </div>

      {/* adjust balance form */}
      <div className="nx-glass rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-1">Adjust Balance</h3>
        <p className="text-xs text-muted-foreground mb-4">Manually credit or debit a user's wallet</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">User</Label>
            <Select value={adjustUser} onValueChange={setAdjustUser}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="alice">Alice Tan</SelectItem>
                <SelectItem value="bob">Bob Kim</SelectItem>
                <SelectItem value="charlie">Charlie Lee</SelectItem>
                <SelectItem value="dana">Dana Wu</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Amount (USDT)</Label>
            <Input type="number" min="0" step="0.01" value={adjustAmt} onChange={(e) => setAdjustAmt(e.target.value)} placeholder="100.00" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Direction</Label>
            <Select value={adjustDir} onValueChange={(v) => setAdjustDir(v as "CREDIT" | "DEBIT")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CREDIT">Credit (+)</SelectItem>
                <SelectItem value="DEBIT">Debit (−)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Reason</Label>
            <Input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="Audit note" />
          </div>
        </div>
        <div className="mt-4">
          <Button
            className="nx-brand-gradient text-white"
            onClick={() => {
              const amt = Number(adjustAmt);
              if (!Number.isFinite(amt) || amt <= 0) {
                toast.error("Enter a valid amount");
                return;
              }
              toast.success(`${adjustDir === "CREDIT" ? "Credited" : "Debited"} ${fmtMoney(amt)} to ${adjustUser}`);
              setAdjustAmt("");
              setAdjustReason("");
            }}
          >
            Apply Adjustment
          </Button>
        </div>
      </div>

      {/* ledger */}
      <div className="nx-glass rounded-2xl p-4">
        <h3 className="text-sm font-bold text-white mb-3">Transaction History</h3>
        <div className="rounded-lg border border-white/5 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5">
                <TableHead className="text-xs">ID</TableHead>
                <TableHead className="text-xs">User</TableHead>
                <TableHead className="text-xs">Type</TableHead>
                <TableHead className="text-xs text-right">Amount</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs">Note</TableHead>
                <TableHead className="text-xs">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {LEDGER.map((t) => (
                <TableRow key={t.id} className="border-white/5">
                  <TableCell className="text-[10px] font-mono text-muted-foreground">{t.id}</TableCell>
                  <TableCell className="text-xs text-white">{t.user}</TableCell>
                  <TableCell>
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-semibold",
                      t.type === "CREDIT" && "bg-emerald-500/15 text-emerald-300",
                      t.type === "DEBIT" && "bg-rose-500/15 text-rose-300",
                      t.type === "FREEZE" && "bg-amber-500/15 text-amber-300",
                      t.type === "DEPOSIT" && "bg-cyan-500/15 text-cyan-300",
                      t.type === "WITHDRAWAL" && "bg-violet-500/15 text-violet-300",
                    )}>{t.type}</span>
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums">{fmtMoney(t.amount)}</TableCell>
                  <TableCell>
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-semibold",
                      t.status === "APPROVED" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
                    )}>{t.status}</span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{t.note}</TableCell>
                  <TableCell className="text-[10px] text-muted-foreground">{fmtDate(t.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </SectionShell>
  );
}

function PendingTable({ title, rows, tone }: { title: string; rows: PendingRow[]; tone: "green" | "red" }) {
  return (
    <div className="nx-glass rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <span className={cn(
          "text-xs px-2 py-0.5 rounded-full font-semibold",
          tone === "green" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
        )}>{rows.length} pending</span>
      </div>
      {rows.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground">No pending requests.</div>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="nx-glass-soft rounded-lg p-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">{r.user}</div>
                <div className="text-[10px] text-muted-foreground">{r.email} · {r.method}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-white tabular-nums">{fmtMoney(r.amount)}</div>
                <div className="text-[10px] text-muted-foreground">{fmtDate(r.createdAt)}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="outline" className="h-7 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/10"
                  onClick={() => toast.success(`Approved ${r.id}`)}
                >
                  <CheckCircle2 className="size-3.5 mr-1" /> Approve
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-rose-300 border-rose-500/30 hover:bg-rose-500/10"
                  onClick={() => toast.error(`Rejected ${r.id}`)}
                >
                  <XCircle className="size-3.5 mr-1" /> Reject
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
