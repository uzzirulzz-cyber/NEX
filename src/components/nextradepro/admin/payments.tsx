"use client";

import * as React from "react";
import { useState } from "react";
import {
  Banknote,
  Bitcoin,
  CheckCircle2,
  CreditCard as CardIcon,
  Copy,
  Landmark,
  Plus,
  Wallet as WalletIcon,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { fmtDate, fmtMoney, SectionShell } from "./shared";

const BANKS = [
  { id: "b1", name: "HSBC", holder: "NEXTRADEPRO LTD", iban: "GB29 NWBK 6016 1331 9268 19", swift: "HBUKGB4B", currency: "USD", status: "active" },
  { id: "b2", name: "DBS Singapore", holder: "NEXTRADEPRO PTE", iban: "SG-DBS-028-1234567", swift: "DBSSSGSG", currency: "SGD", status: "active" },
  { id: "b3", name: "Emirates NBD", holder: "NEXTRADEPRO DMCC", iban: "AE07 0331 2345 6789 1234 567", swift: "EBILAEAD", currency: "AED", status: "pending" },
];

const CRYPTO = [
  { symbol: "BTC", name: "Bitcoin", network: "Bitcoin Mainnet", address: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh" },
  { symbol: "ETH", name: "Ethereum", network: "ERC-20", address: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F" },
  { symbol: "USDT", name: "Tether", network: "TRC-20", address: "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE" },
  { symbol: "BNB", name: "BNB", network: "BEP-20", address: "bnb1grpf0955h0ykzq3ar5nmum7y6gdfl6lxfn46h2" },
];

const CARDS = [
  { id: "c1", brand: "Visa", last4: "4242", exp: "08/27", holder: "NEXTRADEPRO OPS", currency: "USD" },
  { id: "c2", brand: "Mastercard", last4: "5555", exp: "11/26", holder: "NEXTRADEPRO LTD", currency: "EUR" },
];

const GATEWAYS = [
  { id: "stripe", name: "Stripe", desc: "Card processing", enabled: true, key: "sk_live_••••••••••••4242" },
  { id: "paypal", name: "PayPal", desc: "Wallet payments", enabled: true, key: "AY••••••••••••HD" },
  { id: "coinbase", name: "Coinbase Commerce", desc: "Crypto payments", enabled: false, key: "" },
  { id: "manual", name: "Manual Processing", desc: "Admin-reviewed", enabled: true, key: "" },
];

const MANUAL_DEPOSITS = [
  { id: "md1", user: "Alice Tan", method: "Bank Wire", amount: 5000, status: "pending", createdAt: new Date(Date.now() - 3600_000).toISOString() },
  { id: "md2", user: "Bob Kim", method: "BTC", amount: 1200, status: "approved", createdAt: new Date(Date.now() - 7200_000).toISOString() },
];
const MANUAL_WITHDRAWALS = [
  { id: "mw1", user: "Dana Wu", method: "ETH", amount: 800, status: "pending", createdAt: new Date(Date.now() - 5400_000).toISOString() },
  { id: "mw2", user: "Eli Park", method: "Bank Wire", amount: 3200, status: "rejected", createdAt: new Date(Date.now() - 9000_000).toISOString() },
];

export function PaymentsSection() {
  const [gateways, setGateways] = useState(GATEWAYS);

  return (
    <SectionShell>
      <Tabs defaultValue="bank" className="space-y-4">
        <TabsList className="nx-glass p-1 h-auto flex-wrap">
          <TabsTrigger value="bank" className="text-xs">Bank Accounts</TabsTrigger>
          <TabsTrigger value="crypto" className="text-xs">Crypto Wallets</TabsTrigger>
          <TabsTrigger value="cards" className="text-xs">Cards</TabsTrigger>
          <TabsTrigger value="gateways" className="text-xs">Gateways</TabsTrigger>
          <TabsTrigger value="manual" className="text-xs">Manual</TabsTrigger>
        </TabsList>

        {/* bank accounts */}
        <TabsContent value="bank">
          <div className="nx-glass rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Landmark className="size-4 text-cyan-300" />
                <h3 className="text-sm font-bold text-white">Bank Accounts</h3>
              </div>
              <Button size="sm" variant="outline" onClick={() => toast.info("Add bank — demo only")}>
                <Plus className="size-3.5 mr-1" /> Add Bank
              </Button>
            </div>
            <div className="rounded-lg border border-white/5 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/5">
                    <TableHead className="text-xs">Bank</TableHead>
                    <TableHead className="text-xs">Account Holder</TableHead>
                    <TableHead className="text-xs">IBAN</TableHead>
                    <TableHead className="text-xs">SWIFT</TableHead>
                    <TableHead className="text-xs">Currency</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {BANKS.map((b) => (
                    <TableRow key={b.id} className="border-white/5">
                      <TableCell className="text-xs font-semibold text-white">{b.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{b.holder}</TableCell>
                      <TableCell className="text-[10px] font-mono text-muted-foreground">{b.iban}</TableCell>
                      <TableCell className="text-[10px] font-mono text-muted-foreground">{b.swift}</TableCell>
                      <TableCell className="text-xs text-white">{b.currency}</TableCell>
                      <TableCell>
                        <span className={cn(
                          "text-[10px] px-2 py-0.5 rounded-full font-semibold",
                          b.status === "active" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
                        )}>{b.status}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        {/* crypto */}
        <TabsContent value="crypto">
          <div className="nx-glass rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bitcoin className="size-4 text-amber-300" />
                <h3 className="text-sm font-bold text-white">Crypto Wallets</h3>
              </div>
              <Button size="sm" variant="outline" onClick={() => toast.info("Add wallet — demo only")}>
                <Plus className="size-3.5 mr-1" /> Add Wallet
              </Button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {CRYPTO.map((c) => (
                <div key={c.symbol} className="nx-glass-soft rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="text-sm font-bold text-white">{c.symbol}</div>
                      <div className="text-[10px] text-muted-foreground">{c.name} · {c.network}</div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2"
                      onClick={() => {
                        navigator.clipboard?.writeText(c.address).catch(() => {});
                        toast.success(`${c.symbol} address copied`);
                      }}
                    >
                      <Copy className="size-3" />
                    </Button>
                  </div>
                  <div className="text-[10px] font-mono text-cyan-300 break-all bg-black/30 rounded px-2 py-1.5">
                    {c.address}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* cards */}
        <TabsContent value="cards">
          <div className="nx-glass rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CardIcon className="size-4 text-violet-300" />
                <h3 className="text-sm font-bold text-white">Corporate Cards</h3>
              </div>
              <Button size="sm" variant="outline" onClick={() => toast.info("Add card — demo only")}>
                <Plus className="size-3.5 mr-1" /> Add Card
              </Button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CARDS.map((c) => (
                <div key={c.id} className="nx-brand-gradient rounded-2xl p-4 text-white shadow-lg">
                  <div className="flex items-center justify-between mb-6">
                    <CardIcon className="size-6 opacity-80" />
                    <span className="text-[10px] uppercase tracking-widest opacity-80">{c.brand}</span>
                  </div>
                  <div className="text-sm font-mono tracking-widest mb-3">•••• •••• •••• {c.last4}</div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="opacity-80">{c.holder}</span>
                    <span className="opacity-80">{c.exp} · {c.currency}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* gateways */}
        <TabsContent value="gateways">
          <div className="grid sm:grid-cols-2 gap-4">
            {gateways.map((g) => (
              <div key={g.id} className="nx-glass rounded-2xl p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-xl bg-cyan-500/15 text-cyan-300 grid place-items-center">
                      <WalletIcon className="size-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{g.name}</div>
                      <div className="text-[10px] text-muted-foreground">{g.desc}</div>
                    </div>
                  </div>
                  <Switch
                    checked={g.enabled}
                    onCheckedChange={(v) => {
                      setGateways((prev) => prev.map((x) => x.id === g.id ? { ...x, enabled: v } : x));
                      toast.success(`${g.name} ${v ? "enabled" : "disabled"}`);
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">API Key</Label>
                  <Input
                    type="password"
                    value={g.key}
                    placeholder="Enter API key"
                    onChange={(e) => setGateways((prev) => prev.map((x) => x.id === g.id ? { ...x, key: e.target.value } : x))}
                  />
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* manual */}
        <TabsContent value="manual">
          <div className="grid lg:grid-cols-2 gap-4">
            <ManualTable title="Manual Deposits" rows={MANUAL_DEPOSITS} icon={Banknote} tone="green" />
            <ManualTable title="Manual Withdrawals" rows={MANUAL_WITHDRAWALS} icon={Banknote} tone="red" />
          </div>
        </TabsContent>
      </Tabs>
    </SectionShell>
  );
}

function ManualTable({ title, rows, icon: Icon, tone }: {
  title: string;
  rows: { id: string; user: string; method: string; amount: number; status: string; createdAt: string }[];
  icon: typeof Banknote;
  tone: "green" | "red";
}) {
  return (
    <div className="nx-glass rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Icon className={cn("size-4", tone === "green" ? "text-emerald-300" : "text-rose-300")} />
        <h3 className="text-sm font-bold text-white">{title}</h3>
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.id} className="nx-glass-soft rounded-lg p-3 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="text-xs font-semibold text-white">{r.user}</div>
              <div className="text-[10px] text-muted-foreground">{r.method} · {fmtDate(r.createdAt)}</div>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-white tabular-nums">{fmtMoney(r.amount)}</div>
              <div className={cn(
                "text-[10px] font-semibold",
                r.status === "approved" && "text-emerald-400",
                r.status === "pending" && "text-amber-400",
                r.status === "rejected" && "text-rose-400",
              )}>{r.status}</div>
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
    </div>
  );
}
