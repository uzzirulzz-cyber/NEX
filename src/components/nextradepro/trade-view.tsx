"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Label,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
} from "recharts";
import { ArrowDown, ArrowUp, Lock } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-store";
import {
  COINS,
  QUICK_AMOUNTS,
  TRADE_OPTIONS,
  computePattern,
  formatPrice,
  getInitialCandles,
  nextCandle,
  tickCandle,
  type Candle,
  type Coin,
} from "@/lib/market-data";
import { cn } from "@/lib/utils";

const TRADE_COINS: Coin[] = COINS.filter((c) =>
  ["BTC", "ETH", "BNB", "SOL", "XRP", "ADA", "DOGE", "AVAX"].includes(c.symbol)
);

type Direction = "UP" | "DOWN";

interface TradeRecord {
  id: string;
  symbol: string;
  direction: Direction;
  duration: number;
  amount: number;
  result: "WIN" | "LOSE" | "PENDING";
  profit?: number;
  createdAt: string;
  settledAt?: string | null;
}

interface ActiveTrade {
  id: string;
  duration: number;
  remaining: number;
}

/* ---------------- helpers ---------------- */

function timeFmt(t: number): string {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 0) return "just now";
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

/* ---------------- chart sub-components ---------------- */

/** Custom Bar shape that renders a candlestick using the bar slot geometry. */
function CandlestickShape(props: any) {
  const { yMin, yMax, payload, background } = props;
  if (!background || !payload) return null;
  const { open, high, low, close } = payload as Candle;
  if (
    open == null ||
    high == null ||
    low == null ||
    close == null ||
    yMax === yMin
  ) {
    return null;
  }
  const yFor = (v: number) =>
    background.y + ((yMax - v) / (yMax - yMin)) * background.height;
  const isUp = close >= open;
  const color = isUp ? "#22c55e" : "#ef4444";
  const bodyTop = yFor(Math.max(open, close));
  const bodyBottom = yFor(Math.min(open, close));
  const bodyHeight = Math.max(bodyBottom - bodyTop, 1);
  const bodyWidth = Math.max(background.width * 0.6, 1);
  const bodyX = background.x + (background.width - bodyWidth) / 2;
  const wickX = background.x + background.width / 2;
  return (
    <g>
      <line
        x1={wickX}
        x2={wickX}
        y1={yFor(high)}
        y2={yFor(low)}
        stroke={color}
        strokeWidth={1}
      />
      <rect
        x={bodyX}
        y={bodyTop}
        width={bodyWidth}
        height={bodyHeight}
        fill={color}
        rx={0.5}
      />
    </g>
  );
}

function CandleTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0]?.payload as Candle;
  if (!d) return null;
  const isUp = d.close >= d.open;
  return (
    <div className="nx-glass rounded-lg p-2.5 text-xs space-y-1 min-w-[140px]">
      <div className="text-[10px] text-muted-foreground">
        {new Date(d.time).toLocaleString()}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono">
        <span className="text-muted-foreground">Open</span>
        <span className="text-white text-right">{formatPrice(d.open)}</span>
        <span className="text-muted-foreground">High</span>
        <span className="text-green-400 text-right">{formatPrice(d.high)}</span>
        <span className="text-muted-foreground">Low</span>
        <span className="text-red-400 text-right">{formatPrice(d.low)}</span>
        <span className="text-muted-foreground">Close</span>
        <span className={`text-right ${isUp ? "text-green-400" : "text-red-400"}`}>
          {formatPrice(d.close)}
        </span>
        <span className="text-muted-foreground">Vol</span>
        <span className="text-white text-right">{d.volume.toFixed(0)}</span>
      </div>
    </div>
  );
}

function PatternLockOverlay({ onLogin }: { onLogin: () => void }) {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center"
      style={{
        background:
          "linear-gradient(180deg, rgba(4,7,13,0.45) 0%, rgba(4,7,13,0.82) 100%)",
      }}
    >
      <div className="nx-glass rounded-2xl px-6 py-5 text-center max-w-[260px] mx-4">
        <div className="mx-auto mb-3 size-12 rounded-full nx-brand-gradient flex items-center justify-center nx-glow">
          <Lock className="size-5 text-white" />
        </div>
        <h3 className="text-base font-bold text-white mb-1.5">
          Trading Pattern Locked
        </h3>
        <p className="text-[11px] text-muted-foreground mb-4 leading-relaxed">
          Login to reveal Bollinger Bands, Moving Averages, and Support/Resistance
          levels.
        </p>
        <Button
          onClick={onLogin}
          className="w-full nx-brand-gradient text-white hover:opacity-90 font-semibold"
        >
          Login Now
        </Button>
      </div>
    </div>
  );
}

function TradeRow({ t }: { t: TradeRecord }) {
  const isUp = t.direction === "UP";
  const resultColor =
    t.result === "WIN"
      ? "text-green-400"
      : t.result === "LOSE"
        ? "text-red-400"
        : "text-amber-400";
  const resultBg =
    t.result === "WIN"
      ? "bg-green-500/15"
      : t.result === "LOSE"
        ? "bg-red-500/15"
        : "bg-amber-500/15";
  return (
    <div className="flex items-center gap-2 p-2 rounded-md bg-white/[0.03] hover:bg-white/[0.06] transition-colors">
      <div
        className={cn(
          "size-7 shrink-0 rounded-md flex items-center justify-center",
          isUp ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"
        )}
      >
        {isUp ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-semibold text-white">
          {t.symbol} · {t.duration}s
        </div>
        <div className="text-[10px] text-muted-foreground">
          {timeAgo(t.createdAt)}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="text-xs font-semibold text-white tabular-nums">
          {t.amount.toFixed(2)}
        </div>
        <div
          className={cn(
            "text-[10px] font-semibold inline-flex px-1.5 py-0.5 rounded mt-0.5",
            resultBg,
            resultColor
          )}
        >
          {t.result === "PENDING"
            ? "PENDING"
            : `${t.result === "WIN" ? "+" : ""}${(t.profit ?? 0).toFixed(2)}`}
        </div>
      </div>
    </div>
  );
}

/* ---------------- main view ---------------- */

export function TradeView() {
  const { user, setUser, navigate } = useAuth();
  const isGuest = !user;

  const [selectedCoinSymbol, setSelectedCoinSymbol] = useState<string>("BTC");
  const selectedCoin = useMemo<Coin>(
    () => COINS.find((c) => c.symbol === selectedCoinSymbol) ?? COINS[0],
    [selectedCoinSymbol]
  );

  const [candles, setCandles] = useState<Candle[]>(() =>
    getInitialCandles(selectedCoin, 60)
  );

  const [direction, setDirection] = useState<Direction | null>(null);
  const [duration, setDuration] = useState<number>(60);
  const [amount, setAmount] = useState<number>(50);
  const [placing, setPlacing] = useState(false);
  const [activeTrade, setActiveTrade] = useState<ActiveTrade | null>(null);
  const [history, setHistory] = useState<TradeRecord[]>([]);

  /* ---- live simulation ---- */
  useEffect(() => {
    const id = setInterval(() => {
      setCandles((prev) => tickCandle(prev, selectedCoin));
    }, 2000);
    return () => clearInterval(id);
  }, [selectedCoin]);

  useEffect(() => {
    const id = setInterval(() => {
      setCandles((prev) => nextCandle(prev, selectedCoin, 60));
    }, 60000);
    return () => clearInterval(id);
  }, [selectedCoin]);

  /* ---- pattern + chart data ---- */
  const pattern = useMemo(() => computePattern(candles), [candles]);

  const chartData = useMemo(
    () =>
      candles.map((c, i) => ({
        ...c,
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
        upper: pattern.upper[i],
        lower: pattern.lower[i],
        middle: pattern.middle[i],
        sma: pattern.sma[i],
        ema: pattern.ema[i],
      })),
    [candles, pattern]
  );

  const { yMin, yMax, support, resistance } = useMemo(() => {
    const lows = candles.map((c) => c.low);
    const highs = candles.map((c) => c.high);
    const minLow = Math.min(...lows, pattern.support);
    const maxHigh = Math.max(...highs, pattern.resistance);
    const pad = (maxHigh - minLow) * 0.02 || maxHigh * 0.02 || 1;
    return {
      yMin: minLow - pad,
      yMax: maxHigh + pad,
      support: pattern.support,
      resistance: pattern.resistance,
    };
  }, [candles, pattern]);

  /* ---- derived price stats ---- */
  const currentPrice = candles.length ? candles[candles.length - 1].close : selectedCoin.basePrice;
  const firstOpen = candles.length ? candles[0].open : selectedCoin.basePrice;
  const priceChangePct = firstOpen ? ((currentPrice - firstOpen) / firstOpen) * 100 : 0;
  const dayHigh = candles.length ? Math.max(...candles.map((c) => c.high)) : currentPrice;
  const dayLow = candles.length ? Math.min(...candles.map((c) => c.low)) : currentPrice;

  /* ---- payout preview ---- */
  const tradeOption = TRADE_OPTIONS.find((o) => o.duration === duration) ?? TRADE_OPTIONS[1];
  const potentialProfit = useMemo(
    () => (amount > 0 ? amount * tradeOption.payoutRate : 0),
    [amount, tradeOption]
  );

  /* ---- coin switch ---- */
  const switchCoin = useCallback((sym: string) => {
    const c = COINS.find((x) => x.symbol === sym);
    if (!c) return;
    setSelectedCoinSymbol(sym);
    setCandles(getInitialCandles(c, 60));
    setDirection(null);
  }, []);

  /* ---- history fetch ---- */
  const fetchHistory = useCallback(async () => {
    if (!user) {
      setHistory([]);
      return;
    }
    try {
      const res = await fetch("/api/trade/history", {
        headers: { "x-user-id": user.id },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.trades)) {
        setHistory(data.trades.slice(0, 10));
      }
    } catch {
      /* silent — backend may not be ready */
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchHistory();
  }, [user, fetchHistory]);

  /* ---- place trade ---- */
  const placeTrade = useCallback(async () => {
    if (!user) {
      navigate("login");
      return;
    }
    if (!direction) {
      toast.error("Select a direction (UP or DOWN).");
      return;
    }
    if (!duration) {
      toast.error("Select a trade duration.");
      return;
    }
    if (!amount || amount <= 0) {
      toast.error("Enter a valid trade amount.");
      return;
    }
    if (amount > user.balance) {
      toast.error("Insufficient balance.");
      return;
    }
    setPlacing(true);
    try {
      const res = await fetch("/api/trade/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": user.id },
        body: JSON.stringify({
          symbol: selectedCoin.symbol,
          direction,
          duration,
          amount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Trade failed");
      if (data?.user) setUser(data.user);
      toast.success(`Trade placed — settles in ${duration}s`);
      setActiveTrade({
        id: data?.trade?.id ?? "pending",
        duration,
        remaining: duration,
      });
    } catch (e: any) {
      toast.error(e?.message || "Failed to place trade");
    } finally {
      setPlacing(false);
    }
  }, [user, direction, duration, amount, selectedCoin, navigate, setUser]);

  /* ---- active trade countdown + settle ---- */
  const activeRef = useRef<ActiveTrade | null>(activeTrade);
  activeRef.current = activeTrade;

  useEffect(() => {
    if (!activeTrade) return;
    const tradeId = activeTrade.id;
    const tradeDuration = activeTrade.duration;

    const tickInt = setInterval(() => {
      setActiveTrade((prev) =>
        prev && prev.id === tradeId
          ? { ...prev, remaining: Math.max(0, prev.remaining - 1) }
          : prev
      );
    }, 1000);

    const settleTimeout = setTimeout(async () => {
      try {
        const cur = activeRef.current;
        if (!cur || !user) return;
        const res = await fetch("/api/trade/settle", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-user-id": user.id },
          body: JSON.stringify({ tradeId: cur.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Settle failed");
        if (data?.user) setUser(data.user);
        const result = data?.trade?.result;
        const profit = data?.trade?.profit ?? 0;
        if (result === "WIN") {
          toast.success(`WIN — +${profit.toFixed(2)} USDT`);
        } else if (result === "LOSE") {
          toast.error(`LOSE — ${profit.toFixed(2)} USDT`);
        } else {
          toast.message(`Trade settled: ${result ?? "done"}`);
        }
        fetchHistory();
      } catch (e: any) {
        toast.error(e?.message || "Failed to settle trade");
      } finally {
        setActiveTrade((prev) => (prev && prev.id === tradeId ? null : prev));
      }
    }, tradeDuration * 1000);

    return () => {
      clearInterval(tickInt);
      clearTimeout(settleTimeout);
    };
  }, [activeTrade?.id]);

  /* ---- render ---- */
  const chartMargin = { top: 8, right: 8, bottom: 0, left: 8 };
  const xInterval = Math.max(0, Math.floor(chartData.length / 6));

  return (
    <main className="flex-1 pt-20 pb-10 nx-fade-in">
      <div className="mx-auto max-w-7xl px-4 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        {/* ============= CHART CARD ============= */}
        <div className="nx-glass rounded-2xl p-4 flex flex-col">
          {/* header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div
                className="size-9 rounded-full flex items-center justify-center text-base font-bold"
                style={{
                  background: `${selectedCoin.color}22`,
                  color: selectedCoin.color,
                  border: `1px solid ${selectedCoin.color}55`,
                }}
              >
                {selectedCoin.glyph}
              </div>
              <div>
                <div className="text-base font-bold text-white leading-none">
                  {selectedCoin.symbol}/USDT
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {selectedCoin.name}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className="gap-1.5 bg-green-500/10 text-green-400 border-green-500/20"
              >
                <span className="nx-pulse-dot size-1.5 rounded-full bg-green-400 text-green-400" />
                LIVE
              </Badge>
            </div>
          </div>

          {/* chart container */}
          <div className="relative" style={{ height: 440 }}>
            {/* Layer 1 — candlestick base (always visible) */}
            <div className="absolute inset-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={chartMargin}>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tickFormatter={timeFmt}
                    interval={xInterval}
                    stroke="#8a98b3"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    orientation="right"
                    width={70}
                    tickFormatter={formatPrice}
                    domain={[yMin, yMax]}
                    stroke="#8a98b3"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    content={<CandleTooltip />}
                    cursor={{ stroke: "rgba(34,211,238,0.4)", strokeWidth: 1 }}
                  />
                  <Bar
                    dataKey="high"
                    shape={<CandlestickShape yMin={yMin} yMax={yMax} />}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Layer 2 — pattern overlay (blurred for guests) */}
            <div
              className={cn(
                "absolute inset-0 pointer-events-none",
                isGuest && "blur-[10px] opacity-40"
              )}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={chartMargin}>
                  <XAxis
                    dataKey="time"
                    interval={xInterval}
                    tick={false}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    orientation="right"
                    width={70}
                    domain={[yMin, yMax]}
                    tick={false}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Area
                    dataKey="lower"
                    fill="#06b6d4"
                    fillOpacity={0.06}
                    stroke="none"
                    isAnimationActive={false}
                    connectNulls
                  />
                  <Line
                    dataKey="upper"
                    stroke="#06b6d4"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    dot={false}
                    isAnimationActive={false}
                    connectNulls
                  />
                  <Line
                    dataKey="lower"
                    stroke="#06b6d4"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    dot={false}
                    isAnimationActive={false}
                    connectNulls
                  />
                  <Line
                    dataKey="ema"
                    stroke="#c084fc"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls
                  />
                  <Line
                    dataKey="sma"
                    stroke="#f59e0b"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls
                  />
                  <ReferenceLine
                    y={resistance}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                  >
                    <Label
                      position="insideTopRight"
                      value="Resistance"
                      fill="#ef4444"
                      fontSize={10}
                    />
                  </ReferenceLine>
                  <ReferenceLine
                    y={support}
                    stroke="#22c55e"
                    strokeDasharray="4 4"
                  >
                    <Label
                      position="insideBottomRight"
                      value="Support"
                      fill="#22c55e"
                      fontSize={10}
                    />
                  </ReferenceLine>
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Lock overlay for guests */}
            {isGuest && (
              <PatternLockOverlay onLogin={() => navigate("login")} />
            )}
          </div>

          {/* legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 h-0.5 bg-[#06b6d4]" />
              Bollinger
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 h-0.5 bg-[#c084fc]" />
              EMA 12
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 h-0.5 bg-[#f59e0b]" />
              SMA 10
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 h-0.5 bg-[#ef4444] border-t border-dashed" />
              Resistance
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-3 h-0.5 bg-[#22c55e] border-t border-dashed" />
              Support
            </span>
          </div>
        </div>

        {/* ============= TRADE PANEL + HISTORY ============= */}
        <div className="space-y-6">
          <div className="nx-glass rounded-2xl p-5 space-y-4">
            {/* active trade progress */}
            {activeTrade && (
              <div className="rounded-lg bg-white/5 border border-cyan-500/20 p-3 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-cyan-300 font-semibold">Trade in progress</span>
                  <span className="text-white font-mono tabular-nums">
                    Settles in {activeTrade.remaining}s
                  </span>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full nx-brand-gradient transition-all duration-1000 ease-linear"
                    style={{
                      width: `${(activeTrade.remaining / activeTrade.duration) * 100}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* coin selector */}
            <div>
              <div className="text-xs text-muted-foreground mb-2 font-medium">
                Select Market
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TRADE_COINS.map((c) => (
                  <button
                    key={c.symbol}
                    onClick={() => switchCoin(c.symbol)}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors",
                      selectedCoinSymbol === c.symbol
                        ? "nx-brand-gradient text-white"
                        : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {c.symbol}
                  </button>
                ))}
              </div>
            </div>

            {/* price */}
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-2xl font-bold text-white tabular-nums leading-none">
                  {formatPrice(currentPrice)}
                </div>
                <div
                  className={cn(
                    "text-xs font-semibold mt-1 tabular-nums",
                    priceChangePct >= 0 ? "text-green-400" : "text-red-400"
                  )}
                >
                  {priceChangePct >= 0 ? "▲ +" : "▼ "}
                  {priceChangePct.toFixed(2)}%
                </div>
              </div>
              <div className="text-right text-xs space-y-0.5">
                <div className="text-muted-foreground">
                  24h H: <span className="text-white font-mono">{formatPrice(dayHigh)}</span>
                </div>
                <div className="text-muted-foreground">
                  24h L: <span className="text-white font-mono">{formatPrice(dayLow)}</span>
                </div>
              </div>
            </div>

            {/* direction */}
            <div>
              <div className="text-xs text-muted-foreground mb-2 font-medium">Direction</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={isGuest || !!activeTrade}
                  onClick={() => setDirection("UP")}
                  className={cn(
                    "h-11 rounded-lg font-bold text-sm flex items-center justify-center gap-1.5 transition-all disabled:opacity-50",
                    direction === "UP"
                      ? "bg-gradient-to-br from-emerald-500 to-green-600 text-white ring-2 ring-emerald-400 shadow-[0_0_20px_rgba(34,197,94,0.35)]"
                      : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white"
                  )}
                >
                  <ArrowUp className="size-4" /> BUY UP
                </button>
                <button
                  disabled={isGuest || !!activeTrade}
                  onClick={() => setDirection("DOWN")}
                  className={cn(
                    "h-11 rounded-lg font-bold text-sm flex items-center justify-center gap-1.5 transition-all disabled:opacity-50",
                    direction === "DOWN"
                      ? "bg-gradient-to-br from-red-500 to-rose-600 text-white ring-2 ring-red-400 shadow-[0_0_20px_rgba(239,68,68,0.35)]"
                      : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white"
                  )}
                >
                  <ArrowDown className="size-4" /> BUY DOWN
                </button>
              </div>
            </div>

            {/* duration */}
            <div>
              <div className="text-xs text-muted-foreground mb-2 font-medium">Duration</div>
              <div className="grid grid-cols-3 gap-2">
                {TRADE_OPTIONS.map((opt) => (
                  <button
                    key={opt.duration}
                    disabled={isGuest || !!activeTrade}
                    onClick={() => setDuration(opt.duration)}
                    className={cn(
                      "h-12 rounded-lg text-xs font-semibold flex flex-col items-center justify-center gap-0.5 transition-all disabled:opacity-50",
                      duration === opt.duration
                        ? "nx-brand-gradient text-white"
                        : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <span className="text-sm">{opt.label}</span>
                    <span className="text-[10px] opacity-80">
                      {Math.round(opt.payoutRate * 100)}% payout
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* amount */}
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-muted-foreground font-medium">Amount (USDT)</span>
                <span className="text-muted-foreground">
                  Balance:{" "}
                  <span className="text-white font-mono">
                    {user ? user.balance.toFixed(2) : "0.00"}
                  </span>
                </span>
              </div>
              <Input
                type="number"
                min={0}
                value={amount === 0 ? "" : amount}
                disabled={isGuest || !!activeTrade}
                onChange={(e) => setAmount(Number(e.target.value))}
                placeholder="Enter amount"
                className="bg-white/5 border-white/10 font-mono tabular-nums"
              />
              <div className="grid grid-cols-3 gap-1.5 mt-2">
                {QUICK_AMOUNTS.map((a) => (
                  <button
                    key={a}
                    disabled={isGuest || !!activeTrade}
                    onClick={() => setAmount(a)}
                    className={cn(
                      "h-8 rounded-md text-xs font-semibold transition-colors disabled:opacity-50",
                      amount === a
                        ? "nx-brand-gradient text-white"
                        : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            {/* payout preview */}
            {amount > 0 && direction && duration > 0 && (
              <div className="rounded-lg bg-white/5 border border-cyan-500/15 p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Potential profit</span>
                  <span className="text-green-400 font-mono font-semibold">
                    +{potentialProfit.toFixed(2)} USDT
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Returns on win</span>
                  <span className="text-white font-mono font-semibold">
                    {(amount + potentialProfit).toFixed(2)} USDT
                  </span>
                </div>
              </div>
            )}

            {/* place trade */}
            <Button
              disabled={placing || !!activeTrade}
              onClick={placeTrade}
              className="w-full h-11 nx-brand-gradient text-white hover:opacity-90 font-semibold disabled:opacity-50"
            >
              {isGuest ? (
                <>
                  <Lock className="size-4" /> Login to trade
                </>
              ) : placing ? (
                "Placing..."
              ) : activeTrade ? (
                "Trade active"
              ) : (
                "Place Trade"
              )}
            </Button>
          </div>

          {/* recent trades */}
          <div className="nx-glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white">Recent Trades</h3>
              <Badge variant="secondary" className="text-[10px]">
                Last 10
              </Badge>
            </div>
            {!user ? (
              <div className="text-center py-8 text-xs text-muted-foreground space-y-2">
                <Lock className="size-5 mx-auto opacity-40" />
                <div>Login to view your trade history.</div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-1 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10"
                  onClick={() => navigate("login")}
                >
                  Login Now
                </Button>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                No trades yet
              </div>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto nx-scroll pr-1">
                {history.map((t) => (
                  <TradeRow key={t.id} t={t} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default TradeView;
