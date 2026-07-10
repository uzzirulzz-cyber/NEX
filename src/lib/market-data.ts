export interface Coin {
  symbol: string;
  name: string;
  basePrice: number;
  color: string;
  glyph: string;
  category: "Featured" | "Popular" | "DeFi" | "Stablecoins" | "Layer 1";
}

export const COINS: Coin[] = [
  { symbol: "BTC", name: "Bitcoin",   basePrice: 67250.5, color: "#f7931a", glyph: "₿", category: "Featured" },
  { symbol: "ETH", name: "Ethereum",  basePrice:  3482.2, color: "#627eea", glyph: "Ξ", category: "Featured" },
  { symbol: "BNB", name: "BNB",       basePrice:   612.4, color: "#f3ba2f", glyph: "B", category: "Popular" },
  { symbol: "SOL", name: "Solana",    basePrice:   178.9, color: "#14f195", glyph: "◎", category: "Layer 1" },
  { symbol: "XRP", name: "Ripple",    basePrice:   0.623, color: "#23292f", glyph: "✕", category: "Popular" },
  { symbol: "ADA", name: "Cardano",   basePrice:   0.452, color: "#0033ad", glyph: "₳", category: "Layer 1" },
  { symbol: "DOGE", name: "Dogecoin", basePrice:   0.158, color: "#c2a633", glyph: "Ð", category: "Popular" },
  { symbol: "AVAX", name: "Avalanche",basePrice:    38.7, color: "#e84142", glyph: "A", category: "Layer 1" },
  { symbol: "DOT", name: "Polkadot",  basePrice:    7.42, color: "#e6007a", glyph: "●", category: "Layer 1" },
  { symbol: "MATIC", name: "Polygon", basePrice:    0.78, color: "#8247e5", glyph: "M", category: "Layer 1" },
  { symbol: "LINK", name: "Chainlink",basePrice:    15.3, color: "#2a5ada", glyph: "L", category: "DeFi" },
  { symbol: "USDT", name: "Tether",   basePrice:    1.00, color: "#26a17b", glyph: "₮", category: "Stablecoins" },
];

export const TRADE_OPTIONS = [
  { duration: 30,  payoutRate: 0.20, label: "30s" },
  { duration: 60,  payoutRate: 0.30, label: "60s" },
  { duration: 120, payoutRate: 0.50, label: "120s" },
];

export const QUICK_AMOUNTS = [10, 25, 50, 100, 250, 500];

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function getCoin(symbol: string): Coin {
  return COINS.find((c) => c.symbol === symbol) ?? COINS[0];
}

export function formatPrice(p: number): string {
  if (p >= 1000) return p.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(2);
  return p.toFixed(4);
}

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate `count` historical candles ending now for a coin. */
export function getInitialCandles(coin: Coin, count = 60): Candle[] {
  const now = Date.now();
  const stepMs = 60_000;
  const rng = mulberry32(Math.floor(coin.basePrice * 1000));
  const candles: Candle[] = [];
  let prev = coin.basePrice * (0.985 + rng() * 0.03);
  for (let i = count - 1; i >= 0; i--) {
    const open = prev;
    const drift = (rng() - 0.5) * coin.basePrice * 0.012;
    const close = Math.max(open + drift, coin.basePrice * 0.5);
    const high = Math.max(open, close) + rng() * coin.basePrice * 0.006;
    const low = Math.min(open, close) - rng() * coin.basePrice * 0.006;
    const volume = 100 + rng() * 900;
    candles.push({ time: now - i * stepMs, open, high, low, close, volume });
    prev = close;
  }
  return candles;
}

/** Mutate last candle slightly (tick). Returns new array. */
export function tickCandle(candles: Candle[], coin: Coin): Candle[] {
  if (candles.length === 0) return candles;
  const last = { ...candles[candles.length - 1] };
  const drift = (Math.random() - 0.5) * coin.basePrice * 0.004;
  last.close = Math.max(last.close + drift, coin.basePrice * 0.5);
  last.high = Math.max(last.high, last.close);
  last.low = Math.min(last.low, last.close);
  last.volume += Math.random() * 20;
  return [...candles.slice(0, -1), last];
}

/** Push a brand-new candle. Keeps last `max`. */
export function nextCandle(candles: Candle[], coin: Coin, max = 60): Candle[] {
  const last = candles[candles.length - 1];
  const open = last?.close ?? coin.basePrice;
  const drift = (Math.random() - 0.5) * coin.basePrice * 0.012;
  const close = Math.max(open + drift, coin.basePrice * 0.5);
  const high = Math.max(open, close) + Math.random() * coin.basePrice * 0.006;
  const low = Math.min(open, close) - Math.random() * coin.basePrice * 0.006;
  const candle: Candle = { time: Date.now(), open, high, low, close, volume: 100 + Math.random() * 900 };
  const out = [...candles, candle];
  return out.length > max ? out.slice(out.length - max) : out;
}

export interface Pattern {
  upper: (number | null)[];
  lower: (number | null)[];
  middle: (number | null)[];
  sma: (number | null)[];
  ema: (number | null)[];
  support: number;
  resistance: number;
}

/** Compute Bollinger Bands (20), SMA(10), EMA(12), support & resistance. */
export function computePattern(candles: Candle[]): Pattern {
  const n = candles.length;
  const period = 20;
  const nulls: (number | null)[] = new Array(n).fill(null);
  const upper = [...nulls];
  const lower = [...nulls];
  const middle = [...nulls];
  const sma = [...nulls];
  const ema = [...nulls];

  // Bollinger + SMA middle
  for (let i = period - 1; i < n; i++) {
    const slice = candles.slice(i - period + 1, i + 1).map((c) => c.close);
    const mean = slice.reduce((a, b) => a + b, 0) / period;
    const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period;
    const sd = Math.sqrt(variance);
    middle[i] = mean;
    upper[i] = mean + 2 * sd;
    lower[i] = mean - 2 * sd;
  }

  // SMA 10
  const smaP = 10;
  for (let i = smaP - 1; i < n; i++) {
    const slice = candles.slice(i - smaP + 1, i + 1).map((c) => c.close);
    sma[i] = slice.reduce((a, b) => a + b, 0) / smaP;
  }

  // EMA 12
  const emaP = 12;
  const k = 2 / (emaP + 1);
  let prevEma: number | null = null;
  for (let i = 0; i < n; i++) {
    const price = candles[i].close;
    if (i === emaP - 1) {
      const slice = candles.slice(0, emaP).map((c) => c.close);
      prevEma = slice.reduce((a, b) => a + b, 0) / emaP;
      ema[i] = prevEma;
    } else if (i >= emaP) {
      prevEma = (price - (prevEma as number)) * k + (prevEma as number);
      ema[i] = prevEma;
    }
  }

  // Support / Resistance from last 30 candles
  const window = candles.slice(Math.max(0, n - 30));
  const lows = window.map((c) => c.low);
  const highs = window.map((c) => c.high);
  const support = Math.min(...lows);
  const resistance = Math.max(...highs);

  return { upper, lower, middle, sma, ema, support, resistance };
}

export function genSparkline(points = 20, seed = 1): number[] {
  const rng = mulberry32(seed);
  let v = 50;
  const out: number[] = [];
  for (let i = 0; i < points; i++) {
    v += (rng() - 0.5) * 8;
    out.push(Math.max(10, v));
  }
  return out;
}

export const ALL_PAYMENT_METHODS = [
  { id: "usdt_trc20", label: "USDT (TRC20)", group: "Crypto", min: 10, fee: "0%" },
  { id: "usdt_erc20", label: "USDT (ERC20)", group: "Crypto", min: 20, fee: "0%" },
  { id: "btc",        label: "Bitcoin (BTC)", group: "Crypto", min: 50, fee: "0%" },
  { id: "eth",        label: "Ethereum (ETH)", group: "Crypto", min: 20, fee: "0%" },
  { id: "visa",       label: "Visa Card",     group: "Card",   min: 20, fee: "2.5%" },
  { id: "mastercard", label: "Mastercard",    group: "Card",   min: 20, fee: "2.5%" },
  { id: "bank_wire",  label: "Bank Wire",     group: "Bank",   min: 100, fee: "$15" },
  { id: "paypal",     label: "PayPal",        group: "Wallet", min: 20, fee: "3%" },
  { id: "skrill",     label: "Skrill",        group: "Wallet", min: 20, fee: "2%" },
  { id: "neteller",   label: "Neteller",      group: "Wallet", min: 20, fee: "2%" },
];
