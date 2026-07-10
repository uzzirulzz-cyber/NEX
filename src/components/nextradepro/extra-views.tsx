"use client";

/**
 * NEXTRADEPRO — extra storefront views.
 *
 * Exports nine customer-facing views used by the parent page.tsx:
 *   MarketsView, WatchlistView, AssetsView, DepositView, WithdrawView,
 *   HistoryView, ProfileView, NotificationsView, SettingsView
 *
 * Each renders `<main className="flex-1 pt-20 pb-10 nx-fade-in">` with a
 * centered max-w-7xl inner container. API calls use relative paths with the
 * `x-user-id` header. Toasts (sonner) are mounted per view that uses them.
 */

import * as React from "react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { motion } from "framer-motion";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { Toaster, toast } from "sonner";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Bell,
  BellOff,
  Check,
  CheckCircle,
  Clock,
  Copy,
  Calendar,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Share2,
  Shield,
  Star,
  TrendingUp,
  User,
  UserPlus,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ALL_PAYMENT_METHODS,
  COINS,
  formatPrice,
  genSparkline,
  type Coin,
} from "@/lib/market-data";
import { useAuth } from "@/lib/auth-store";
import { cn } from "@/lib/utils";

/* ============================================================
 * constants
 * ============================================================ */

const COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Australia", "Germany",
  "France", "Singapore", "United Arab Emirates", "Japan", "South Korea",
  "India", "Pakistan", "Bangladesh", "Nigeria", "Brazil", "Mexico",
  "Spain", "Italy", "Netherlands", "South Africa", "Turkey", "Indonesia",
  "Malaysia", "Philippines", "Vietnam", "Thailand", "Egypt", "Saudi Arabia",
  "Argentina", "Colombia",
];

const WATCHLIST_KEY = "nextradepro-watchlist";

const CATEGORIES = ["All", "Featured", "Popular", "DeFi", "Stablecoins", "Layer 1"] as const;
type Category = (typeof CATEGORIES)[number];

const DEPOSIT_QUICK = [50, 100, 200, 500, 1000, 2000];

/* ============================================================
 * shared helpers
 * ============================================================ */

/** Random-walk live prices for all 12 coins, updated every `intervalMs`. */
function useLivePrices(intervalMs = 2000): Record<string, { price: number; change: number }> {
  const seed = useMemo(() => {
    const s: Record<string, { price: number; change: number }> = {};
    COINS.forEach((c, i) => {
      s[c.symbol] = {
        price: c.basePrice,
        change: Math.sin(i) * 1.6 + Math.random() * 1.4 - 0.4,
      };
    });
    return s;
  }, []);

  const [prices, setPrices] = useState(seed);

  useEffect(() => {
    const t = setInterval(() => {
      setPrices((prev) => {
        const next: Record<string, { price: number; change: number }> = {};
        for (const c of COINS) {
          const p = prev[c.symbol];
          const drift = (Math.random() - 0.5) * c.basePrice * 0.004;
          const price = Math.max(p.price + drift, c.basePrice * 0.5);
          const change = p.change + (drift / c.basePrice) * 100;
          next[c.symbol] = {
            price,
            change: Math.max(-6, Math.min(6, change * 0.7 + (Math.random() - 0.5) * 0.4)),
          };
        }
        return next;
      });
    }, intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);

  return prices;
}

/** Stable per-coin sparkline (seeded by sum of char codes for deterministic look). */
function useSparklines(symbols: string[]): Record<string, number[]> {
  return useMemo(() => {
    const m: Record<string, number[]> = {};
    for (const s of symbols) {
      const seed = s.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
      m[s] = genSparkline(20, seed);
    }
    return m;
  }, [symbols]);
}

function timeAgo(date: string | number | Date): string {
  const diff = Date.now() - new Date(date).getTime();
  if (diff < 0) return "just now";
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    toast.error("Copy failed");
  }
}

/* ---------- watchlist store (useSyncExternalStore — no setState-in-effect) ---------- */

let wlCache: string[] = [];
let wlRaw: string | null | undefined = undefined; // undefined = never read

function readWatchlist(): string[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(WATCHLIST_KEY);
    if (raw !== wlRaw) {
      wlRaw = raw;
      wlCache = raw ? (JSON.parse(raw) as string[]) : [];
    }
    return wlCache;
  } catch {
    return wlCache;
  }
}

function writeWatchlist(next: string[]) {
  try {
    window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
    wlRaw = JSON.stringify(next);
    wlCache = next;
    window.dispatchEvent(new Event("nextradepro-watchlist-change"));
  } catch {
    /* ignore */
  }
}

const EMPTY: string[] = [];

function subscribeWatchlist(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === WATCHLIST_KEY || e.key === null) cb();
  };
  const onCustom = () => cb();
  window.addEventListener("storage", onStorage);
  window.addEventListener("nextradepro-watchlist-change", onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("nextradepro-watchlist-change", onCustom);
  };
}

function useWatchlist() {
  const watchlist = useSyncExternalStore(
    subscribeWatchlist,
    readWatchlist,
    () => EMPTY,
  );
  const toggle = useCallback((symbol: string) => {
    const cur = readWatchlist();
    const next = cur.includes(symbol) ? cur.filter((s) => s !== symbol) : [...cur, symbol];
    writeWatchlist(next);
  }, []);
  return { watchlist, toggle };
}

/* ============================================================
 * small shared UI primitives
 * ============================================================ */

function SectionHeader({
  title,
  subtitle,
  icon: Icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="flex h-11 w-11 items-center justify-center rounded-xl nx-brand-gradient text-white shadow-lg shrink-0">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  icon?: React.ComponentType<{ className?: string }>;
  accent?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="nx-glass rounded-2xl p-5"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
        {Icon && <Icon className={cn("h-4 w-4", accent)} />}
      </div>
      <div className="mt-3 text-2xl font-bold text-white">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </motion.div>
  );
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const reactId = React.useId();
  const gradId = `spark-${reactId.replace(/:/g, "")}`;
  const chartData = useMemo(() => data.map((v, i) => ({ i, v })), [data]);
  return (
    <ResponsiveContainer width="100%" height={40}>
      <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.45} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="v"
          stroke={color}
          strokeWidth={1.6}
          fill={`url(#${gradId})`}
          isAnimationActive={false}
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function ChangePill({ change, className }: { change: number; className?: string }) {
  const isUp = change >= 0;
  return (
    <span className={cn("font-medium", isUp ? "text-emerald-400" : "text-red-400", className)}>
      {isUp ? "+" : ""}
      {change.toFixed(2)}%
    </span>
  );
}

/* ============================================================
 * 1. MarketsView
 * ============================================================ */

export function MarketsView() {
  const navigate = useAuth((s) => s.navigate);
  const prices = useLivePrices();
  const { watchlist, toggle } = useWatchlist();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category>("All");
  const [sort, setSort] = useState<"price" | "change" | "name">("price");

  const sparks = useSparklines(COINS.map((c) => c.symbol));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = COINS.filter((c) => {
      const matchSearch = !q || c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q);
      const matchCat = category === "All" || c.category === category;
      return matchSearch && matchCat;
    });
    list = [...list].sort((a, b) => {
      const pa = prices[a.symbol]?.price ?? a.basePrice;
      const pb = prices[b.symbol]?.price ?? b.basePrice;
      if (sort === "price") return pb - pa;
      if (sort === "change") return (prices[b.symbol]?.change ?? 0) - (prices[a.symbol]?.change ?? 0);
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [search, category, sort, prices]);

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Markets"
            subtitle="Live prices across 12 major cryptocurrencies"
            icon={TrendingUp}
          />

          {/* toolbar */}
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or symbol..."
                className="pl-9 nx-glass-soft"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-medium transition",
                    category === cat
                      ? "nx-brand-gradient text-white"
                      : "nx-glass-soft text-muted-foreground hover:text-white",
                  )}
                >
                  {cat}
                </button>
              ))}
              <div className="ml-1">
                <Select value={sort} onValueChange={(v) => setSort(v as "price" | "change" | "name")}>
                  <SelectTrigger className="h-8 w-[150px] nx-glass-soft text-xs">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="price">Sort: Price</SelectItem>
                    <SelectItem value="change">Sort: Change %</SelectItem>
                    <SelectItem value="name">Sort: Name</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* coin grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((coin, idx) => {
              const live = prices[coin.symbol];
              const price = live?.price ?? coin.basePrice;
              const change = live?.change ?? 0;
              const isUp = change >= 0;
              const inWatch = watchlist.includes(coin.symbol);
              return (
                <motion.div
                  key={coin.symbol}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(idx * 0.04, 0.4) }}
                  className="nx-glass rounded-2xl p-4 relative hover:nx-glow transition-all"
                >
                  <button
                    type="button"
                    onClick={() => toggle(coin.symbol)}
                    className="absolute right-3 top-3 text-muted-foreground hover:text-amber-400 transition"
                    aria-label={inWatch ? "Remove from watchlist" : "Add to watchlist"}
                  >
                    <Star className={cn("h-4 w-4", inWatch && "fill-amber-400 text-amber-400")} />
                  </button>

                  <div className="flex items-center gap-3 pr-6">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold"
                      style={{ background: `${coin.color}22`, color: coin.color }}
                    >
                      {coin.glyph}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-white">{coin.symbol}</div>
                      <div className="text-xs text-muted-foreground truncate">{coin.name}</div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-xl font-bold text-white">${formatPrice(price)}</span>
                    <ChangePill change={change} className="text-xs" />
                  </div>

                  <div className="mt-2 -mx-1">
                    <Sparkline data={sparks[coin.symbol] ?? []} color={isUp ? "#22c55e" : "#ef4444"} />
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                      onClick={() => navigate("trade")}
                    >
                      Buy
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 bg-red-500/15 text-red-400 hover:bg-red-500/25"
                      onClick={() => navigate("trade")}
                    >
                      Sell
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="mt-12 text-center text-muted-foreground">
              No coins match your filters.
            </div>
          )}
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * 2. WatchlistView
 * ============================================================ */

export function WatchlistView() {
  const navigate = useAuth((s) => s.navigate);
  const prices = useLivePrices();
  const { watchlist, toggle } = useWatchlist();

  const coins = useMemo(
    () => watchlist.map((s) => COINS.find((c) => c.symbol === s)).filter(Boolean) as Coin[],
    [watchlist],
  );
  const sparks = useSparklines(watchlist);

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Watchlist"
            subtitle="Your favorited coins — track prices at a glance"
            icon={Star}
          />

          {coins.length === 0 ? (
            <div className="nx-glass rounded-2xl p-12 text-center">
              <Star className="mx-auto h-10 w-10 text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-semibold text-white">Your watchlist is empty</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Star coins in Markets to add them here.
              </p>
              <Button className="mt-5 nx-brand-gradient" onClick={() => navigate("markets")}>
                Browse Markets
              </Button>
            </div>
          ) : (
            <div className="nx-glass overflow-hidden rounded-2xl">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/5 hover:bg-transparent">
                    <TableHead className="text-muted-foreground">Coin</TableHead>
                    <TableHead className="text-right text-muted-foreground">Price</TableHead>
                    <TableHead className="text-right text-muted-foreground">24h</TableHead>
                    <TableHead className="text-muted-foreground">Chart</TableHead>
                    <TableHead className="text-right text-muted-foreground">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {coins.map((coin) => {
                    const live = prices[coin.symbol];
                    const price = live?.price ?? coin.basePrice;
                    const change = live?.change ?? 0;
                    const isUp = change >= 0;
                    return (
                      <TableRow key={coin.symbol} className="border-white/5">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-9 w-9 items-center justify-center rounded-lg font-bold"
                              style={{ background: `${coin.color}22`, color: coin.color }}
                            >
                              {coin.glyph}
                            </div>
                            <div>
                              <div className="font-semibold text-white">{coin.symbol}</div>
                              <div className="text-xs text-muted-foreground">{coin.name}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-white">
                          ${formatPrice(price)}
                        </TableCell>
                        <TableCell className="text-right">
                          <ChangePill change={change} />
                        </TableCell>
                        <TableCell className="w-32">
                          <Sparkline data={sparks[coin.symbol] ?? []} color={isUp ? "#22c55e" : "#ef4444"} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="hover:text-amber-400"
                              onClick={() => toggle(coin.symbol)}
                              aria-label="Remove from watchlist"
                            >
                              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                            </Button>
                            <Button
                              size="sm"
                              className="nx-brand-gradient"
                              onClick={() => navigate("trade")}
                            >
                              Trade
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * 3. AssetsView
 * ============================================================ */

export function AssetsView() {
  const navigate = useAuth((s) => s.navigate);
  const user = useAuth((s) => s.user);
  const prices = useLivePrices();

  // Display-only holdings: USDT (the user's actual balance) plus a few demo
  // coin rows with small quantities.
  const holdings = useMemo(() => {
    const bal = user?.balance ?? 0;
    const frozen = user?.frozenFunds ?? 0;
    return [
      { symbol: "USDT", qty: bal, locked: frozen },
      { symbol: "BTC", qty: 0.0125, locked: 0 },
      { symbol: "ETH", qty: 0.245, locked: 0 },
      { symbol: "SOL", qty: 4.82, locked: 0 },
    ];
  }, [user?.balance, user?.frozenFunds]);

  const totalUsd = useMemo(
    () => holdings.reduce((sum, h) => {
      const p = prices[h.symbol]?.price ?? 1;
      return sum + h.qty * p;
    }, 0),
    [holdings, prices],
  );

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="My Assets"
            subtitle="Holdings breakdown across coins and USDT"
            icon={Wallet}
          />

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Total Assets"
              value={`$${formatPrice(totalUsd)}`}
              icon={TrendingUp}
              accent="text-emerald-400"
            />
            <StatCard
              label="Available Balance"
              value={`$${formatPrice(user?.balance ?? 0)}`}
              sub="USDT"
              icon={Wallet}
              accent="text-cyan-400"
            />
            <StatCard
              label="Frozen Funds"
              value={`$${formatPrice(user?.frozenFunds ?? 0)}`}
              sub="Held"
              icon={Lock}
              accent="text-amber-400"
            />
            <StatCard
              label="Coin Holdings"
              value={String(holdings.length)}
              sub="Assets"
              icon={BadgeCheck}
              accent="text-blue-400"
            />
          </div>

          <div className="mt-6 nx-glass overflow-hidden rounded-2xl">
            <div className="border-b border-white/5 p-4">
              <h3 className="font-semibold text-white">Holdings</h3>
              <p className="text-xs text-muted-foreground">
                Display-only — your USDT balance is your available funds. Coin rows are demo data.
              </p>
            </div>
            <Table>
              <TableHeader>
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="text-muted-foreground">Coin</TableHead>
                  <TableHead className="text-right text-muted-foreground">Qty</TableHead>
                  <TableHead className="text-right text-muted-foreground">Price</TableHead>
                  <TableHead className="text-right text-muted-foreground">Value</TableHead>
                  <TableHead className="text-right text-muted-foreground">24h</TableHead>
                  <TableHead className="text-right text-muted-foreground">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings.map((h) => {
                  const coin = COINS.find((c) => c.symbol === h.symbol);
                  const live = prices[h.symbol];
                  const price = live?.price ?? coin?.basePrice ?? 1;
                  const change = live?.change ?? 0;
                  const value = h.qty * price;
                  return (
                    <TableRow key={h.symbol} className="border-white/5">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 items-center justify-center rounded-lg font-bold"
                            style={{
                              background: `${coin?.color ?? "#26a17b"}22`,
                              color: coin?.color ?? "#26a17b",
                            }}
                          >
                            {coin?.glyph ?? h.symbol[0]}
                          </div>
                          <div>
                            <div className="font-semibold text-white">{h.symbol}</div>
                            <div className="text-xs text-muted-foreground">{coin?.name ?? h.symbol}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium text-white">
                        {h.qty < 1 ? h.qty.toFixed(6) : h.qty.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-white">${formatPrice(price)}</TableCell>
                      <TableCell className="text-right font-semibold text-white">
                        ${formatPrice(value)}
                      </TableCell>
                      <TableCell className="text-right">
                        <ChangePill change={change} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => navigate("trade")}>
                          Trade
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * 4. DepositView
 * ============================================================ */

export function DepositView() {
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const [method, setMethod] = useState<string>(ALL_PAYMENT_METHODS[0].id);
  const [amount, setAmount] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const selected = ALL_PAYMENT_METHODS.find((m) => m.id === method) ?? ALL_PAYMENT_METHODS[0];

  const submit = async () => {
    if (!user) {
      toast.error("Please log in to deposit");
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (amt < selected.min) {
      toast.error(`Minimum deposit for ${selected.label} is $${selected.min}`);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": user.id },
        body: JSON.stringify({ amount: amt, method }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Deposit failed");
        return;
      }
      if (data.user) setUser(data.user);
      toast.success("Deposit successful — balance updated");
      setAmount("");
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Deposit"
            subtitle="Top up your account with crypto, card, or bank transfer"
            icon={Plus}
          />

          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="nx-glass rounded-2xl p-6"
            >
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Payment method</Label>
                  <Select value={method} onValueChange={setMethod}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ALL_PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.label} · {m.group} · min ${m.min} · fee {m.fee}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Amount (USDT)</Label>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="nx-glass-soft"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {DEPOSIT_QUICK.map((a) => (
                    <Button
                      key={a}
                      size="sm"
                      variant="outline"
                      onClick={() => setAmount(String(a))}
                    >
                      ${a}
                    </Button>
                  ))}
                </div>

                {selected && (
                  <div className="nx-glass-soft rounded-xl p-4">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-muted-foreground">Min</div>
                        <div className="font-semibold text-white">${selected.min}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Fee</div>
                        <div className="font-semibold text-white">{selected.fee}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Group</div>
                        <div className="font-semibold text-white">{selected.group}</div>
                      </div>
                    </div>
                  </div>
                )}

                <Button
                  className="w-full nx-brand-gradient text-white nx-glow"
                  size="lg"
                  disabled={loading}
                  onClick={submit}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
                    </>
                  ) : (
                    "Deposit Now"
                  )}
                </Button>
              </div>
            </motion.div>

            <div className="space-y-4">
              <div className="nx-glass rounded-2xl p-5">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Available Balance
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  ${formatPrice(user?.balance ?? 0)}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">USDT</div>
              </div>
              <div className="nx-glass rounded-2xl p-5">
                <div className="flex items-start gap-2">
                  <Info className="mt-0.5 h-4 w-4 text-cyan-400 shrink-0" />
                  <p className="text-sm text-muted-foreground">
                    Deposits are credited instantly in demo mode. Production mode requires
                    confirmation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * 5. WithdrawView
 * ============================================================ */

export function WithdrawView() {
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const [method, setMethod] = useState<string>(ALL_PAYMENT_METHODS[0].id);
  const [address, setAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const selected = ALL_PAYMENT_METHODS.find((m) => m.id === method) ?? ALL_PAYMENT_METHODS[0];
  const isCrypto = selected.group === "Crypto";

  const submit = async () => {
    if (!user) {
      toast.error("Please log in to withdraw");
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (amt > (user.balance ?? 0)) {
      toast.error("Amount exceeds available balance");
      return;
    }
    if (amt < selected.min) {
      toast.error(`Minimum withdrawal for ${selected.label} is $${selected.min}`);
      return;
    }
    if (isCrypto && !address.trim()) {
      toast.error("Wallet address is required for crypto withdrawals");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": user.id },
        body: JSON.stringify({
          amount: amt,
          method,
          address: address.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Withdrawal failed");
        return;
      }
      if (data.user) setUser(data.user);
      toast.success("Withdrawal submitted — pending admin approval");
      setAmount("");
      setAddress("");
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Withdraw"
            subtitle="Cash out to crypto wallet, card, or bank account"
            icon={Wallet}
          />

          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="nx-glass rounded-2xl p-6"
            >
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Withdrawal method</Label>
                  <Select value={method} onValueChange={setMethod}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ALL_PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.label} · {m.group} · min ${m.min} · fee {m.fee}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {isCrypto && (
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">Wallet address</Label>
                    <Input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={`${selected.label} destination address`}
                      className="nx-glass-soft font-mono"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm text-muted-foreground">Amount (USDT)</Label>
                    <button
                      type="button"
                      onClick={() => setAmount(String(user?.balance ?? 0))}
                      className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
                    >
                      MAX
                    </button>
                  </div>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="nx-glass-soft"
                  />
                </div>

                {selected && (
                  <div className="nx-glass-soft rounded-xl p-4">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-muted-foreground">Min</div>
                        <div className="font-semibold text-white">${selected.min}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Fee</div>
                        <div className="font-semibold text-white">{selected.fee}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Network</div>
                        <div className="font-semibold text-white">{selected.group}</div>
                      </div>
                    </div>
                  </div>
                )}

                <Button
                  className="w-full nx-brand-gradient text-white nx-glow"
                  size="lg"
                  disabled={loading}
                  onClick={submit}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
                    </>
                  ) : (
                    "Submit Withdrawal"
                  )}
                </Button>
              </div>
            </motion.div>

            <div className="space-y-4">
              <div className="nx-glass rounded-2xl p-5">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Available Balance
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  ${formatPrice(user?.balance ?? 0)}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">USDT</div>
              </div>
              <div className="nx-glass rounded-2xl border border-amber-500/30 p-5">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-400 shrink-0" />
                  <p className="text-sm text-muted-foreground">
                    Withdrawals require admin approval. Funds are debited immediately and held
                    until approved.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * 6. HistoryView
 * ============================================================ */

interface TradeRow {
  id: string;
  symbol: string;
  direction: "UP" | "DOWN";
  duration: string;
  amount: number;
  profit?: number | null;
  result: "WIN" | "LOSE" | "PENDING";
  createdAt: string;
}

interface TxRow {
  id: string;
  type: string;
  amount: number;
  status: string;
  method?: string | null;
  reference?: string | null;
  createdAt: string;
}

export function HistoryView() {
  const user = useAuth((s) => s.user);
  const [tab, setTab] = useState<"trades" | "txs">("trades");

  const [trades, setTrades] = useState<TradeRow[]>([]);
  const [tradesLoading, setTradesLoading] = useState(true);
  const [txs, setTxs] = useState<TxRow[]>([]);
  const [txsLoading, setTxsLoading] = useState(true);

  const fetchTrades = useCallback(async () => {
    if (!user) {
      setTradesLoading(false);
      return;
    }
    setTradesLoading(true);
    try {
      const res = await fetch("/api/trade/history", {
        headers: { "x-user-id": user.id },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.trades)) setTrades(data.trades);
    } catch {
      /* silent */
    } finally {
      setTradesLoading(false);
    }
  }, [user]);

  const fetchTxs = useCallback(async () => {
    if (!user) {
      setTxsLoading(false);
      return;
    }
    setTxsLoading(true);
    try {
      const res = await fetch("/api/wallet/transactions", {
        headers: { "x-user-id": user.id },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.transactions)) setTxs(data.transactions);
    } catch {
      /* silent */
    } finally {
      setTxsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchTrades();
  }, [fetchTrades]);
  useEffect(() => {
    fetchTxs();
  }, [fetchTxs]);

  const durationLabel = (d: string) => String(d ?? "").replace(/^D/i, "") + "s";

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="History"
            subtitle="Review your trading and wallet transactions"
            icon={RefreshCw}
          />

          <Tabs value={tab} onValueChange={(v) => setTab(v as "trades" | "txs")} className="space-y-4">
            <TabsList className="nx-glass-soft">
              <TabsTrigger value="trades">Trading History</TabsTrigger>
              <TabsTrigger value="txs">Transactions</TabsTrigger>
            </TabsList>

            {/* trades tab */}
            <TabsContent value="trades">
              <div className="nx-glass overflow-hidden rounded-2xl">
                {tradesLoading ? (
                  <div className="space-y-2 p-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : trades.length === 0 ? (
                  <div className="p-12 text-center text-muted-foreground">
                    No trades yet. Place your first trade to see it here.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/5 hover:bg-transparent">
                        <TableHead className="text-muted-foreground">Symbol</TableHead>
                        <TableHead className="text-muted-foreground">Direction</TableHead>
                        <TableHead className="text-muted-foreground">Duration</TableHead>
                        <TableHead className="text-right text-muted-foreground">Amount</TableHead>
                        <TableHead className="text-right text-muted-foreground">Profit</TableHead>
                        <TableHead className="text-muted-foreground">Result</TableHead>
                        <TableHead className="text-muted-foreground">Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {trades.map((t) => {
                        const isUp = t.direction === "UP";
                        const profit = t.profit ?? 0;
                        return (
                          <TableRow key={t.id} className="border-white/5">
                            <TableCell className="font-semibold text-white">{t.symbol}</TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(
                                  isUp
                                    ? "border-emerald-500/40 text-emerald-400"
                                    : "border-red-500/40 text-red-400",
                                )}
                              >
                                {isUp ? (
                                  <>
                                    <ArrowUp className="mr-1 h-3 w-3" />UP
                                  </>
                                ) : (
                                  <>
                                    <ArrowDown className="mr-1 h-3 w-3" />DOWN
                                  </>
                                )}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-white">{durationLabel(t.duration)}</TableCell>
                            <TableCell className="text-right text-white">
                              ${formatPrice(t.amount)}
                            </TableCell>
                            <TableCell
                              className={cn(
                                "text-right font-semibold",
                                profit >= 0 ? "text-emerald-400" : "text-red-400",
                              )}
                            >
                              {t.profit != null
                                ? `${profit >= 0 ? "+" : ""}$${formatPrice(profit)}`
                                : "—"}
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={cn(
                                  t.result === "WIN" && "bg-emerald-500/15 text-emerald-400",
                                  t.result === "LOSE" && "bg-red-500/15 text-red-400",
                                  t.result === "PENDING" && "bg-amber-500/15 text-amber-400",
                                )}
                              >
                                {t.result}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {timeAgo(t.createdAt)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>

            {/* transactions tab */}
            <TabsContent value="txs">
              <div className="nx-glass overflow-hidden rounded-2xl">
                {txsLoading ? (
                  <div className="space-y-2 p-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : txs.length === 0 ? (
                  <div className="p-12 text-center text-muted-foreground">
                    No transactions yet. Deposits and withdrawals will appear here.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/5 hover:bg-transparent">
                        <TableHead className="text-muted-foreground">Type</TableHead>
                        <TableHead className="text-right text-muted-foreground">Amount</TableHead>
                        <TableHead className="text-muted-foreground">Method</TableHead>
                        <TableHead className="text-muted-foreground">Status</TableHead>
                        <TableHead className="text-muted-foreground">Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {txs.map((t) => {
                        const isCredit = /DEPOSIT|CREDIT|UNFREEZE|TRADE_PROFIT/.test(t.type);
                        const isDebit = /WITHDRAWAL|DEBIT|FREEZE|TRADE_LOSS/.test(t.type);
                        return (
                          <TableRow key={t.id} className="border-white/5">
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(
                                  isCredit && "border-emerald-500/40 text-emerald-400",
                                  isDebit && "border-red-500/40 text-red-400",
                                )}
                              >
                                {t.type.replace(/_/g, " ")}
                              </Badge>
                            </TableCell>
                            <TableCell
                              className={cn(
                                "text-right font-semibold",
                                t.amount >= 0 ? "text-emerald-400" : "text-red-400",
                              )}
                            >
                              {t.amount >= 0 ? "+" : "-"}${formatPrice(Math.abs(t.amount))}
                            </TableCell>
                            <TableCell className="text-white">{t.method ?? "—"}</TableCell>
                            <TableCell>
                              <Badge
                                className={cn(
                                  t.status === "APPROVED" && "bg-emerald-500/15 text-emerald-400",
                                  t.status === "PENDING" && "bg-amber-500/15 text-amber-400",
                                  t.status === "REJECTED" && "bg-red-500/15 text-red-400",
                                  t.status === "HOLD" && "bg-blue-500/15 text-blue-400",
                                )}
                              >
                                {t.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {timeAgo(t.createdAt)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * 7. ProfileView
 * ============================================================ */

function DetailRow({
  label,
  value,
  subValue,
  icon: Icon,
}: {
  label: string;
  value: string;
  subValue?: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="nx-glass-soft rounded-xl p-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-white break-all">{value}</div>
      {subValue && (
        <div className="text-[11px] text-muted-foreground mt-0.5">{subValue}</div>
      )}
    </div>
  );
}

export function ProfileView() {
  const user = useAuth((s) => s.user);
  const navigate = useAuth((s) => s.navigate);
  const logout = useAuth((s) => s.logout);
  const setUser = useAuth((s) => s.setUser);
  const [showUid, setShowUid] = useState(false);
  const [profile, setProfile] = useState<typeof user>(user);

  // Fetch fresh profile data (includes sub-agent email + last login resolved server-side)
  React.useEffect(() => {
    if (!user) return;
    let active = true;
    fetch("/api/auth/me", { headers: { "x-user-id": user.id } })
      .then((r) => r.json())
      .then((d) => {
        if (active && d.user) {
          setProfile(d.user);
          setUser(d.user); // keep store in sync
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  if (!user) {
    return (
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="nx-glass rounded-2xl p-12 text-center">
            <p className="text-muted-foreground">Please log in to view your profile.</p>
            <Button className="mt-4 nx-brand-gradient" onClick={() => navigate("login")}>
              Login
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const p = profile ?? user;
  const uidDisplay = showUid
    ? p.uid
    : `${p.uid.slice(0, 3)}•••••${p.uid.slice(-2)}`;
  const accountStatus = p.frozen ? "Frozen" : "Active";
  const kyc = (p.kycStatus ?? "UNVERIFIED").toString();
  const invitationCode = p.registeredWithCode ?? "—";
  const subAgentEmail = p.linkedSubAgentEmail ?? "—";
  const subAgentName = p.linkedSubAgentName ?? "";

  const memberSince = p.createdAt
    ? new Date(p.createdAt).toLocaleDateString("en-US", {
        year: "numeric", month: "short", day: "numeric",
      })
    : "—";
  const lastLogin = p.lastLoginAt
    ? timeAgo(new Date(p.lastLoginAt))
    : "Never";

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Profile"
            subtitle="Your account information at a glance"
            icon={User}
          />

          <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
            {/* profile card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="nx-glass rounded-2xl p-6 text-center"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full nx-brand-gradient text-3xl font-bold text-white">
                {p.name.charAt(0).toUpperCase()}
              </div>
              <h3 className="mt-4 text-xl font-bold text-white">{p.name}</h3>
              <p className="text-sm text-muted-foreground">{p.email}</p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <Badge variant="outline" className="border-cyan-500/40 text-cyan-400">
                  {p.role}
                </Badge>
                <Badge variant="outline" className="border-amber-500/40 text-amber-400">
                  VIP {p.vipLevel}
                </Badge>
              </div>
              <div className="mt-6 flex flex-col gap-2">
                <Button className="w-full nx-brand-gradient" onClick={() => navigate("settings")}>
                  <SettingsIcon className="mr-2 h-4 w-4" /> Edit Settings
                </Button>
                <Button variant="outline" className="w-full" onClick={logout}>
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </Button>
              </div>
            </motion.div>

            {/* details */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="space-y-4"
            >
              {/* UID card */}
              <div className="nx-glass rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">
                      User ID (UID)
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {uidDisplay}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setShowUid((s) => !s)}
                      aria-label={showUid ? "Hide UID" : "Show UID"}
                    >
                      {showUid ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => copy(p.uid)}
                      aria-label="Copy UID"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Invitation & Referral card — shows which agent code to sign up with */}
              <div className="nx-glass rounded-2xl p-5 nx-glow">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg nx-brand-gradient">
                    <Share2 className="h-4 w-4 text-white" />
                  </div>
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
                    Invitation &amp; Referral
                  </h4>
                </div>

                {/* The big invitation code share box */}
                <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 mb-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-cyan-300/80 flex items-center gap-1">
                        <UserPlus className="h-3 w-3" /> Your Invitation Code
                      </div>
                      <div className="mt-1 font-mono text-2xl font-extrabold nx-text-gradient break-all">
                        {invitationCode}
                      </div>
                      <div className="mt-1 text-[11px] text-muted-foreground">
                        Share this code — new traders use it to sign up under your agent.
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="nx-brand-gradient shrink-0"
                      onClick={() => {
                        copy(invitationCode);
                        toast.success("Invitation code copied — share it to invite traders!");
                      }}
                    >
                      <Copy className="h-3.5 w-3.5 mr-1" /> Copy
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailRow
                    label="Sub-Agent"
                    value={subAgentEmail}
                    subValue={subAgentName && subAgentName !== "—" ? subAgentName : undefined}
                    icon={Users}
                  />
                  <DetailRow
                    label="Member Since"
                    value={memberSince}
                    icon={Calendar}
                  />
                  <DetailRow
                    label="Last Login"
                    value={lastLogin}
                    icon={Clock}
                  />
                  <DetailRow
                    label="Account Type"
                    value={p.role === "CUSTOMER" ? "Customer" : p.role === "SUB_AGENT" ? "Sub-Agent" : "Super Admin"}
                    icon={Shield}
                  />
                </div>
              </div>

              {/* Account details card */}
              <div className="nx-glass rounded-2xl p-5">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Account Details
                </h4>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailRow label="Full Name" value={p.name} icon={User} />
                  <DetailRow label="Email" value={p.email} icon={Mail} />
                  <DetailRow label="Mobile" value={p.phone || "Not set"} icon={Phone} />
                  <DetailRow label="Country" value={p.country || "Not set"} icon={BadgeCheck} />
                  <DetailRow label="KYC Status" value={kyc} icon={Shield} />
                  <DetailRow
                    label="Account Status"
                    value={accountStatus}
                    icon={Shield}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * 8. NotificationsView
 * ============================================================ */

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  createdAt: string;
}

function NotifIcon({ type }: { type: string }) {
  switch (type) {
    case "success":
      return <CheckCircle className="h-5 w-5 text-emerald-400" />;
    case "warning":
      return <AlertTriangle className="h-5 w-5 text-amber-400" />;
    case "error":
      return <XCircle className="h-5 w-5 text-red-400" />;
    default:
      return <Info className="h-5 w-5 text-cyan-400" />;
  }
}

export function NotificationsView() {
  const user = useAuth((s) => s.user);
  const [list, setList] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchList = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/notifications", {
        headers: { "x-user-id": user.id },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.notifications)) setList(data.notifications);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const unread = list.filter((n) => !n.read).length;

  const markAllRead = async () => {
    if (!user) return;
    setList((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-user-id": user.id },
        body: JSON.stringify({}),
      });
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Failed to mark notifications as read");
    }
  };

  const markOne = async (id: string) => {
    if (!user) return;
    setList((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-user-id": user.id },
        body: JSON.stringify({ id }),
      });
    } catch {
      /* silent */
    }
  };

  const headerAction =
    unread > 0 ? (
      <Button variant="outline" size="sm" onClick={markAllRead} disabled={loading}>
        <Check className="mr-2 h-4 w-4" /> Mark all read
      </Button>
    ) : null;

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Notifications"
            subtitle={`${unread} unread of ${list.length}`}
            icon={Bell}
            action={headerAction}
          />

          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="nx-glass rounded-2xl p-12 text-center">
              <BellOff className="mx-auto h-10 w-10 text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-semibold text-white">No notifications</h3>
              <p className="mt-1 text-sm text-muted-foreground">You're all caught up.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {list.map((n) => (
                <motion.button
                  key={n.id}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  onClick={() => !n.read && markOne(n.id)}
                  className={cn(
                    "nx-glass w-full rounded-xl p-4 text-left flex items-start gap-3 hover:nx-glow transition-all",
                    !n.read && "border-l-2 border-l-cyan-400",
                  )}
                >
                  <div className="mt-0.5 shrink-0">
                    <NotifIcon type={n.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-white truncate">{n.title}</h4>
                      {!n.read && (
                        <span className="h-2 w-2 rounded-full bg-cyan-400 nx-pulse-dot text-cyan-400 shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                    <span className="mt-2 block text-xs text-muted-foreground/70">
                      {timeAgo(n.createdAt)}
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * 9. SettingsView
 * ============================================================ */

export function SettingsView() {
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const logout = useAuth((s) => s.logout);

  const [name, setName] = useState<string>(user?.name ?? "");
  const [phone, setPhone] = useState<string>(user?.phone ?? "");
  const [country, setCountry] = useState<string>(user?.country ?? COUNTRIES[0]);

  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Sync local form state with the auth store user when the user identity
  // changes (e.g., first hydration, post-login). setState-during-render with
  // a prev guard is React's recommended pattern to avoid
  // react-hooks/set-state-in-effect.
  const [prevUserId, setPrevUserId] = useState<string | undefined>(user?.id);
  if (user && user.id !== prevUserId) {
    setPrevUserId(user.id);
    setName(user.name);
    setPhone(user.phone ?? "");
    setCountry(user.country ?? COUNTRIES[0]);
  }

  if (!user) {
    return (
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="nx-glass rounded-2xl p-12 text-center">
            <p className="text-muted-foreground">Please log in to access settings.</p>
            <Button className="mt-4 nx-brand-gradient" onClick={() => {}}>
              Login
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      setUser({ ...user, name, phone, country });
      // future endpoint — ignored if not implemented
      await fetch("/api/auth/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": user.id },
        body: JSON.stringify({ name, phone, country }),
      }).catch(() => null);
      toast.success("Profile updated");
    } finally {
      setSavingProfile(false);
    }
  };

  const changePw = async () => {
    if (!curPw || !newPw) {
      toast.error("Please fill in all password fields");
      return;
    }
    if (newPw.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPw !== confirmPw) {
      toast.error("New passwords do not match");
      return;
    }
    setPwLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": user.id },
        body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to change password");
        return;
      }
      toast.success("Password updated");
      setCurPw("");
      setNewPw("");
      setConfirmPw("");
    } catch {
      toast.error("Network error — please try again");
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <>
      <Toaster richColors position="top-center" />
      <main className="flex-1 pt-20 pb-10 nx-fade-in">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Settings"
            subtitle="Manage your profile, password, and session"
            icon={SettingsIcon}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            {/* profile editor */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="nx-glass rounded-2xl p-6"
            >
              <h3 className="font-semibold text-white flex items-center gap-2">
                <User className="h-4 w-4 text-cyan-400" /> Profile
              </h3>
              <div className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Full Name</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="nx-glass-soft"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Email (locked)</Label>
                  <Input value={user.email} disabled className="nx-glass-soft opacity-60" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Phone</Label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555-0100"
                    className="nx-glass-soft"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Country</Label>
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  className="w-full nx-brand-gradient"
                  disabled={savingProfile}
                  onClick={saveProfile}
                >
                  {savingProfile ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save Profile"
                  )}
                </Button>
              </div>
            </motion.div>

            <div className="space-y-6">
              {/* security */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="nx-glass rounded-2xl p-6"
              >
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-400" /> Change Password
                </h3>
                <div className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">Current Password</Label>
                    <Input
                      type="password"
                      value={curPw}
                      onChange={(e) => setCurPw(e.target.value)}
                      placeholder="••••••••"
                      className="nx-glass-soft"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">New Password</Label>
                    <Input
                      type="password"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      placeholder="At least 6 characters"
                      className="nx-glass-soft"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">Confirm New Password</Label>
                    <Input
                      type="password"
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      placeholder="Repeat new password"
                      className="nx-glass-soft"
                    />
                  </div>
                  <Button
                    className="w-full nx-brand-gradient"
                    disabled={pwLoading}
                    onClick={changePw}
                  >
                    {pwLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating...
                      </>
                    ) : (
                      "Update Password"
                    )}
                  </Button>
                </div>
              </motion.div>

              {/* session */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="nx-glass rounded-2xl p-6"
              >
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Shield className="h-4 w-4 text-cyan-400" /> Session
                </h3>
                <div className="mt-4 space-y-3">
                  <div className="nx-glass-soft rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-muted-foreground">Your UID</div>
                      <div className="font-mono text-sm text-white">{user.uid}</div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => copy(user.uid)}
                      aria-label="Copy UID"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button variant="outline" className="w-full" onClick={logout}>
                    <LogOut className="mr-2 h-4 w-4" /> Logout
                  </Button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

/* ============================================================
 * end
 * ============================================================ */
