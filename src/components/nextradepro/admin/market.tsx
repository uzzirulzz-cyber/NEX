"use client";

import * as React from "react";
import { useState } from "react";
import {
  AlertTriangle,
  Edit3,
  Pause,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { COINS, formatPrice } from "@/lib/market-data";
import { cn } from "@/lib/utils";
import { SectionShell } from "./shared";

interface ManagedCoin {
  symbol: string;
  name: string;
  basePrice: number;
  color: string;
  glyph: string;
  change24h: number;
  live: boolean;
}

const INITIAL: ManagedCoin[] = COINS.map((c, i) => ({
  symbol: c.symbol,
  name: c.name,
  basePrice: c.basePrice,
  color: c.color,
  glyph: c.glyph,
  change24h: [1.8, -0.7, 3.2, -2.1, 0.4, -1.3, 4.2, 2.1, -0.9, 1.2, 0.7, 0.0][i] ?? 0,
  live: true,
}));

export function MarketSection() {
  const [coins, setCoins] = useState<ManagedCoin[]>(INITIAL);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [livePrices, setLivePrices] = useState(true);
  const [editCoin, setEditCoin] = useState<ManagedCoin | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  function toggleCoin(sym: string) {
    setCoins((prev) => prev.map((c) => c.symbol === sym ? { ...c, live: !c.live } : c));
  }

  return (
    <SectionShell>
      {/* master switches */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="nx-glass rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-amber-500/15 text-amber-300 grid place-items-center">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Maintenance Mode</h3>
              <p className="text-xs text-muted-foreground">Disable trading platform-wide</p>
            </div>
          </div>
          <Switch checked={maintenanceMode} onCheckedChange={setMaintenanceMode} />
        </div>
        <div className="nx-glass rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-emerald-500/15 text-emerald-300 grid place-items-center">
              <Play className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Live Prices</h3>
              <p className="text-xs text-muted-foreground">Stream real-time market data</p>
            </div>
          </div>
          <Switch checked={livePrices} onCheckedChange={setLivePrices} />
        </div>
      </div>

      {maintenanceMode && (
        <div className="flex items-start gap-2 nx-glass-soft rounded-lg p-3 text-xs text-amber-300 border border-amber-500/30">
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <span>Maintenance mode is ON. All trading is suspended until this is turned off.</span>
        </div>
      )}

      {/* coin table */}
      <div className="nx-glass rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Coin Management</h3>
            <p className="text-xs text-muted-foreground">{coins.length} tradable assets</p>
          </div>
          <Button size="sm" className="nx-brand-gradient text-white" onClick={() => setAddOpen(true)}>
            <Plus className="size-3.5 mr-1.5" /> Add Coin
          </Button>
        </div>
        <div className="rounded-lg border border-white/5 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5">
                <TableHead className="text-xs">Coin</TableHead>
                <TableHead className="text-xs">Symbol</TableHead>
                <TableHead className="text-xs text-right">Base Price</TableHead>
                <TableHead className="text-xs text-right">24h %</TableHead>
                <TableHead className="text-xs">Trading Status</TableHead>
                <TableHead className="text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coins.map((c) => (
                <TableRow key={c.symbol} className="border-white/5">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span className="size-8 rounded-full grid place-items-center text-sm font-bold" style={{ background: `${c.color}22`, color: c.color }}>
                        {c.glyph}
                      </span>
                      <span className="text-xs font-medium text-white">{c.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-white">{c.symbol}</TableCell>
                  <TableCell className="text-right text-xs tabular-nums text-muted-foreground">${formatPrice(c.basePrice)}</TableCell>
                  <TableCell className={cn("text-right text-xs font-semibold tabular-nums", c.change24h >= 0 ? "text-emerald-400" : "text-rose-400")}>
                    {c.change24h >= 0 ? "+" : ""}{c.change24h.toFixed(2)}%
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch checked={c.live} onCheckedChange={() => toggleCoin(c.symbol)} />
                      <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full",
                        c.live ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
                      )}>
                        {c.live ? "Live" : "Maintenance"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setEditCoin(c)}>
                        <Edit3 className="size-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-rose-400 hover:text-rose-300"
                        onClick={() => {
                          setCoins((prev) => prev.filter((x) => x.symbol !== c.symbol));
                          toast.success(`${c.symbol} removed`);
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <EditCoinDialog coin={editCoin} onClose={() => setEditCoin(null)} onSave={(updated) => {
        setCoins((prev) => prev.map((c) => c.symbol === updated.symbol ? updated : c));
        toast.success(`${updated.symbol} updated`);
        setEditCoin(null);
      }} />
      <AddCoinDialog open={addOpen} onClose={() => setAddOpen(false)} onAdd={(c) => {
        setCoins((prev) => [...prev, c]);
        toast.success(`${c.symbol} added`);
        setAddOpen(false);
      }} />
    </SectionShell>
  );
}

function EditCoinDialog({ coin, onClose, onSave }: {
  coin: ManagedCoin | null;
  onClose: () => void;
  onSave: (c: ManagedCoin) => void;
}) {
  const [name, setName] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [prev, setPrev] = useState<ManagedCoin | null>(coin);
  if (coin !== prev) {
    setPrev(coin);
    setName(coin?.name || "");
    setBasePrice(coin ? String(coin.basePrice) : "");
  }

  return (
    <Dialog open={!!coin} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="nx-glass max-w-md">
        <DialogHeader>
          <DialogTitle>Edit {coin?.symbol}</DialogTitle>
          <DialogDescription>Update coin details</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Base Price (USD)</Label>
            <Input type="number" step="0.0001" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button className="nx-brand-gradient text-white" onClick={() => {
            if (!coin) return;
            onSave({ ...coin, name, basePrice: Number(basePrice) || coin.basePrice });
          }}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddCoinDialog({ open, onClose, onAdd }: {
  open: boolean;
  onClose: () => void;
  onAdd: (c: ManagedCoin) => void;
}) {
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [glyph, setGlyph] = useState("");
  const [color, setColor] = useState("#06b6d4");

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="nx-glass max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Coin</DialogTitle>
          <DialogDescription>Register a new tradable asset</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Symbol</Label>
              <Input value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} placeholder="BTC" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Glyph</Label>
              <Input value={glyph} onChange={(e) => setGlyph(e.target.value)} placeholder="₿" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Bitcoin" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Base Price</Label>
              <Input type="number" step="0.0001" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} placeholder="67000" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Color</Label>
              <Input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button className="nx-brand-gradient text-white" onClick={() => {
            if (!symbol || !name) {
              toast.error("Symbol and name are required");
              return;
            }
            onAdd({
              symbol, name,
              basePrice: Number(basePrice) || 1,
              color,
              glyph: glyph || symbol.slice(0, 1),
              change24h: 0,
              live: true,
            });
            setSymbol(""); setName(""); setBasePrice(""); setGlyph(""); setColor("#06b6d4");
          }}>
            <Plus className="size-3.5 mr-1.5" /> Add Coin
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
