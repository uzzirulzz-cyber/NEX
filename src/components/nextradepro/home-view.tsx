"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
} from "recharts";
import {
  BadgeCheck,
  CandlestickChart,
  Coins,
  Headset,
  Shield,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  COINS,
  TRADE_OPTIONS,
  formatPrice,
  genSparkline,
  type Coin,
} from "@/lib/market-data";
import { useAuth } from "@/lib/auth-store";

// ---------- helpers ----------
function useLivePrices(intervalMs = 2000): Record<string, { price: number; change: number }> {
  const seed = useMemo(() => {
    const s: Record<string, { price: number; change: number }> = {};
    COINS.forEach((c, i) => {
      s[c.symbol] = { price: c.basePrice, change: (Math.sin(i) * 1.6 + Math.random() * 1.4 - 0.4) };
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

// tiny animated candle preview (20 bars, 1.4s tick)
function useMiniCandles(coin: Coin, count = 20) {
  const [bars, setBars] = useState(() => {
    const out: { o: number; c: number; h: number; l: number; up: boolean }[] = [];
    let prev = coin.basePrice;
    for (let i = 0; i < count; i++) {
      const o = prev;
      const drift = (Math.random() - 0.5) * coin.basePrice * 0.006;
      const c = Math.max(o + drift, coin.basePrice * 0.5);
      out.push({
        o,
        c,
        h: Math.max(o, c) + Math.random() * coin.basePrice * 0.003,
        l: Math.min(o, c) - Math.random() * coin.basePrice * 0.003,
        up: c >= o,
      });
      prev = c;
    }
    return out;
  });

  useEffect(() => {
    const t = setInterval(() => {
      setBars((prev) => {
        const last = prev[prev.length - 1];
        const o = last.c;
        const drift = (Math.random() - 0.5) * coin.basePrice * 0.006;
        const c = Math.max(o + drift, coin.basePrice * 0.5);
        const bar = {
          o,
          c,
          h: Math.max(o, c) + Math.random() * coin.basePrice * 0.003,
          l: Math.min(o, c) - Math.random() * coin.basePrice * 0.003,
          up: c >= o,
        };
        return [...prev.slice(1), bar];
      });
    }, 1400);
    return () => clearInterval(t);
  }, [coin]);

  return bars;
}

const HERO_STATS = [
  { label: "Traders", value: "50K+" },
  { label: "Volume", value: "$2.4B+" },
  { label: "Coins", value: "12" },
  { label: "Uptime", value: "99.9%" },
];

const STRIP_STATS = [
  { label: "Active Traders", value: "50K+" },
  { label: "Trading Volume", value: "$2.4B+" },
  { label: "Cryptocurrencies", value: "12" },
  { label: "Uptime", value: "99.9%" },
];

const FEATURES = [
  { icon: Zap, title: "Lightning Fast", desc: "Sub-second order execution on a globally distributed matching engine." },
  { icon: Shield, title: "Bank-Grade Security", desc: "Cold storage, 2FA, and encrypted wallets keep your funds safe." },
  { icon: Wallet, title: "Instant Deposits", desc: "USDT, BTC, ETH and cards — funds land in seconds." },
  { icon: Headset, title: "24/7 Support", desc: "Real humans, around the clock, in your timezone." },
  { icon: Coins, title: "Multi-Coin", desc: "Trade 12 top cryptocurrencies with one balance." },
  { icon: CandlestickChart, title: "Pattern Analysis", desc: "Bollinger Bands & moving averages — pattern locked, login to reveal." },
  { icon: TrendingUp, title: "Up to 50% Returns", desc: "Binary options on 30s / 60s / 120s windows with up to 50% payouts." },
  { icon: BadgeCheck, title: "Verified Platform", desc: "KYC, audit logs, and a transparent order book." },
];

const FLOATING_COINS = [
  { glyph: "₿", x: "6%", y: "18%", size: 38, delay: 0, color: "#f7931a" },
  { glyph: "Ξ", x: "84%", y: "12%", size: 32, delay: 0.4, color: "#627eea" },
  { glyph: "◎", x: "14%", y: "72%", size: 30, delay: 0.8, color: "#14f195" },
  { glyph: "B", x: "78%", y: "68%", size: 28, delay: 1.2, color: "#f3ba2f" },
  { glyph: "Ð", x: "44%", y: "8%", size: 26, delay: 1.6, color: "#c2a633" },
  { glyph: "₳", x: "92%", y: "42%", size: 26, delay: 2.0, color: "#06b6d4" },
];

// ---------- sections ----------
function Hero() {
  const navigate = useAuth((s) => s.navigate);
  const btc = COINS[0];
  const bars = useMiniCandles(btc, 20);

  const min = Math.min(...bars.map((b) => b.l));
  const max = Math.max(...bars.map((b) => b.h));
  const range = Math.max(max - min, btc.basePrice * 0.001);

  return (
    <section className="relative overflow-hidden nx-grid-bg border-b border-white/5">
      {/* gradient wash */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_30rem_at_70%_-10%,rgba(59,130,246,0.18),transparent_60%),radial-gradient(40rem_30rem_at_-10%_30%,rgba(20,184,166,0.18),transparent_60%)]" />
      {/* floating coins */}
      {FLOATING_COINS.map((c, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 0.55, y: 0 }}
          transition={{ delay: c.delay, duration: 1 }}
          className="pointer-events-none absolute hidden md:block select-none"
          style={{ left: c.x, top: c.y, color: c.color, fontSize: c.size, fontWeight: 800 }}
        >
          <motion.span
            animate={{ y: [0, -14, 0], rotate: [0, 6, 0] }}
            transition={{ duration: 6 + i, repeat: Infinity, ease: "easeInOut" }}
            className="inline-block"
            style={{ filter: `drop-shadow(0 0 14px ${c.color}66)` }}
          >
            {c.glyph}
          </motion.span>
        </motion.span>
      ))}

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-20 md:pt-32 md:pb-28">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full nx-glass px-3.5 py-1.5 text-xs text-cyan-200"
            >
              <span className="nx-pulse-dot inline-block size-2 rounded-full bg-emerald-400 text-emerald-400" />
              Live Trading Platform
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05 }}
              className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.05]"
            >
              Trade Crypto Smarter with <span className="nx-text-gradient">NEXTRADEPRO</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              className="mt-5 max-w-xl text-base sm:text-lg text-muted-foreground"
            >
              Trade binary options on 12 top cryptocurrencies with up to 50% returns in as little
              as 30 seconds. Lightning-fast execution, bank-grade security, real-time analytics.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Button
                size="lg"
                onClick={() => navigate("trade")}
                className="nx-brand-gradient nx-glow text-white font-semibold h-11 px-6"
              >
                Start Trading
              </Button>
              <Button
                size="lg"
                variant="ghost"
                onClick={() => navigate("login")}
                className="h-11 px-6 text-cyan-100 hover:text-white"
              >
                Login
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24 }}
              className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3"
            >
              {HERO_STATS.map((s) => (
                <div key={s.label} className="nx-glass-soft rounded-xl px-4 py-3">
                  <div className="text-xl font-bold nx-text-gradient">{s.value}</div>
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* mini candlestick preview — hidden on mobile */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="hidden lg:block"
          >
            <div className="nx-glass rounded-2xl p-5 nx-glow-blue">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="size-7 rounded-full bg-[#f7931a]/15 text-[#f7931a] grid place-items-center font-bold text-sm">
                    ₿
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">BTC/USDT</div>
                    <div className="text-[10px] text-muted-foreground">Live BTC/USDT preview</div>
                  </div>
                </div>
                <span className="nx-pulse-dot inline-block size-2 rounded-full bg-emerald-400 text-emerald-400" />
              </div>
              <div className="flex items-end gap-1 h-44 px-1">
                {bars.map((b, i) => {
                  const up = b.up;
                  const bodyTop = ((max - Math.max(b.o, b.c)) / range) * 100;
                  const bodyH = Math.max(((Math.abs(b.c - b.o)) / range) * 100, 1.2);
                  const wickTop = ((max - b.h) / range) * 100;
                  const wickH = Math.max(((b.h - b.l) / range) * 100, 1.5);
                  const color = up ? "#10b981" : "#ef4444";
                  return (
                    <div key={i} className="relative flex-1 h-full">
                      <div
                        className="absolute left-1/2 -translate-x-1/2 w-px"
                        style={{ top: `${wickTop}%`, height: `${wickH}%`, background: color, opacity: 0.6 }}
                      />
                      <div
                        className="absolute left-1/2 -translate-x-1/2 rounded-[1px]"
                        style={{
                          top: `${bodyTop}%`,
                          height: `${bodyH}%`,
                          width: "70%",
                          background: color,
                          boxShadow: `0 0 6px ${color}55`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">1m • demo feed</span>
                <span className="font-mono text-emerald-400">
                  ${formatPrice(bars[bars.length - 1].c)}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function TickerTape() {
  const items = [...COINS, ...COINS];
  return (
    <section className="border-b border-white/5 bg-black/40 py-3 overflow-hidden">
      <div className="nx-ticker-track gap-8 whitespace-nowrap">
        {items.map((c, i) => {
          const change = ((Math.sin(i * 1.3) * 1.5) + (Math.cos(i) * 1.1)).toFixed(2);
          const up = parseFloat(change) >= 0;
          return (
            <div key={i} className="inline-flex items-center gap-2 px-4 text-sm">
              <span
                className="grid place-items-center size-5 rounded-full text-[10px] font-bold"
                style={{ background: `${c.color}22`, color: c.color }}
              >
                {c.glyph}
              </span>
              <span className="text-muted-foreground font-medium">{c.symbol}</span>
              <span className="font-mono text-white">${formatPrice(c.basePrice)}</span>
              <span className={up ? "text-emerald-400" : "text-red-400"}>
                {up ? "+" : ""}{change}%
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Features() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="text-center mb-12"
      >
        <h2 className="text-3xl sm:text-4xl font-bold text-white">
          Everything you need to <span className="nx-text-gradient">trade smarter</span>
        </h2>
        <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
          Built for serious traders — speed, security, and analytics in one platform.
        </p>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: (i % 4) * 0.06 }}
            className="nx-glass rounded-2xl p-5 hover:nx-glow-blue transition-shadow"
          >
            <div className="size-10 rounded-xl nx-brand-gradient grid place-items-center text-white shadow-md">
              <f.icon className="size-5" />
            </div>
            <h3 className="mt-4 font-semibold text-white">{f.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function LiveMarkets() {
  const navigate = useAuth((s) => s.navigate);
  const prices = useLivePrices(2000);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="flex flex-wrap items-end justify-between mb-10 gap-4"
      >
        <div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Live <span className="nx-text-gradient">Markets</span>
          </h2>
          <p className="mt-2 text-muted-foreground">Real-time prices across 12 cryptocurrencies.</p>
        </div>
        <Button variant="outline" onClick={() => navigate("markets")} className="text-cyan-200">
          View all markets
        </Button>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {COINS.map((c, i) => {
          const p = prices[c.symbol] ?? { price: c.basePrice, change: 0 };
          const up = p.change >= 0;
          const data = genSparkline(20, i + 1).map((v, idx) => ({ idx, v }));
          return (
            <motion.div
              key={c.symbol}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: (i % 4) * 0.05 }}
              className="nx-glass rounded-2xl p-4 hover:border-cyan-500/30 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="grid place-items-center size-9 rounded-full text-sm font-bold"
                    style={{ background: `${c.color}22`, color: c.color }}
                  >
                    {c.glyph}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">{c.symbol}/USDT</div>
                    <div className="text-[11px] text-muted-foreground">{c.name}</div>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${up ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                  {up ? "+" : ""}{p.change.toFixed(2)}%
                </span>
              </div>

              <div className="mt-3 text-xl font-mono font-semibold text-white">
                ${formatPrice(p.price)}
              </div>

              <div className="mt-2 h-12">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id={`spark-${c.symbol}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={up ? "#10b981" : "#ef4444"} stopOpacity={0.5} />
                        <stop offset="100%" stopColor={up ? "#10b981" : "#ef4444"} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={up ? "#10b981" : "#ef4444"}
                      strokeWidth={1.5}
                      fill={`url(#spark-${c.symbol})`}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <Button
                size="sm"
                onClick={() => navigate("trade")}
                className="mt-3 w-full nx-brand-gradient text-white font-medium"
              >
                Trade
              </Button>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

function ReturnsShowcase() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="text-center mb-12"
      >
        <h2 className="text-3xl sm:text-4xl font-bold text-white">
          Up to <span className="nx-text-gradient">50% returns</span> in seconds
        </h2>
        <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
          Predict the market direction in 30, 60 or 120 seconds and win up to 50% returns.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-5">
        {TRADE_OPTIONS.map((opt, i) => (
          <motion.div
            key={opt.label}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="relative rounded-2xl p-[1px] nx-brand-gradient nx-glow"
          >
            <div className="rounded-2xl bg-[#070b14] p-6 h-full flex flex-col">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{opt.duration}s window</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 font-mono">
                  {opt.label}
                </span>
              </div>
              <div className="mt-4 text-5xl font-extrabold nx-text-gradient">
                +{(opt.payoutRate * 100).toFixed(0)}%
              </div>
              <div className="mt-1 text-sm text-muted-foreground">payout on correct prediction</div>
              <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
                Pick a coin, choose {opt.label}, predict UP or DOWN. Win {opt.payoutRate * 100}% on
                top of your stake when the price moves your way.
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function CtaBanner() {
  const navigate = useAuth((s) => s.navigate);
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.55 }}
        className="relative overflow-hidden rounded-3xl nx-brand-gradient nx-glow-blue p-8 sm:p-12 text-center"
      >
        <div className="pointer-events-none absolute inset-0 nx-grid-bg opacity-30" />
        <div className="relative">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            Join NEXTRADEPRO today
          </h2>
          <p className="mt-3 text-white/80 max-w-xl mx-auto">
            Open your account in seconds — start trading 12 cryptocurrencies with up to 50% returns.
          </p>
          <Button
            size="lg"
            onClick={() => navigate("register")}
            className="mt-7 bg-white text-cyan-700 hover:bg-white/90 font-semibold h-12 px-8"
          >
            Register Now
          </Button>
        </div>
      </motion.div>
    </section>
  );
}

function StatsStrip() {
  return (
    <section className="border-t border-white/5 bg-black/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {STRIP_STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="text-center"
            >
              <div className="text-4xl sm:text-5xl font-extrabold nx-text-gradient">{s.value}</div>
              <div className="mt-2 text-sm text-muted-foreground uppercase tracking-wider">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeView() {
  return (
    <main className="flex-1">
      <Hero />
      <TickerTape />
      <Features />
      <LiveMarkets />
      <ReturnsShowcase />
      <CtaBanner />
      <StatsStrip />
    </main>
  );
}

export default HomeView;
