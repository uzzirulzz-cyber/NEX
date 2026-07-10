"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { COINS, formatPrice } from "@/lib/market-data";
import { cn } from "@/lib/utils";
import {
  Home, BarChart3, CandlestickChart, Wallet, User, MoreHorizontal,
  TrendingDown, TrendingUp,
} from "lucide-react";

// Coins shown in the bottom nav ticker (rotates through COINS)
const NAV_COINS = COINS.filter((c) => ["DOGE", "XRP", "ADA", "TRX", "BTC", "ETH"].includes(c.symbol));

interface LivePrice {
  symbol: string;
  price: number;
  change: number;
  color: string;
  glyph: string;
}

function useLivePrices() {
  const [prices, setPrices] = useState<LivePrice[]>(() =>
    NAV_COINS.map((c) => ({
      symbol: c.symbol,
      price: c.basePrice,
      change: (Math.random() - 0.5) * 3,
      color: c.color,
      glyph: c.glyph,
    }))
  );

  useEffect(() => {
    const id = setInterval(() => {
      setPrices((prev) =>
        prev.map((p) => {
          const coin = COINS.find((c) => c.symbol === p.symbol)!;
          const drift = (Math.random() - 0.5) * coin.basePrice * 0.004;
          const newPrice = Math.max(p.price + drift, coin.basePrice * 0.5);
          const change = ((newPrice - coin.basePrice) / coin.basePrice) * 100;
          return { ...p, price: newPrice, change };
        })
      );
    }, 2000);
    return () => clearInterval(id);
  }, []);

  return prices;
}

const NAV_ITEMS = [
  { view: "home" as const, label: "Home", icon: Home },
  { view: "markets" as const, label: "Markets", icon: BarChart3 },
  { view: "trade" as const, label: "Trade", icon: CandlestickChart },
  { view: "wallet" as const, label: "Wallet", icon: Wallet },
  { view: "profile" as const, label: "Profile", icon: User },
];

/**
 * Mobile bottom navigation bar — interleaves live coin prices with nav icons.
 * Visible only on mobile (lg:hidden). Sticky to bottom.
 */
export function MobileBottomNav() {
  const { user, view, navigate } = useAuth();
  const prices = useLivePrices();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-[#04070d]/95 backdrop-blur-xl">
      {/* Live coin ticker strip */}
      <div className="overflow-x-auto nx-scroll border-b border-white/5">
        <div className="flex items-center gap-0 whitespace-nowrap px-2 py-1.5">
          {prices.map((p) => {
            const up = p.change >= 0;
            return (
              <div
                key={p.symbol}
                className="flex items-center gap-1.5 px-2.5 py-0.5"
              >
                <span
                  className="text-[10px] font-bold"
                  style={{ color: p.color }}
                >
                  {p.glyph}
                </span>
                <span className="text-[10px] font-semibold text-white">
                  {p.symbol}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  ${formatPrice(p.price)}
                </span>
                <span
                  className={cn(
                    "flex items-center text-[9px] font-medium",
                    up ? "text-emerald-400" : "text-red-400"
                  )}
                >
                  {up ? (
                    <TrendingUp className="h-2.5 w-2.5 mr-0.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5 mr-0.5" />
                  )}
                  {Math.abs(p.change).toFixed(2)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Nav icons row */}
      <div className="flex items-center justify-around px-2 py-2">
        {NAV_ITEMS.map((item) => {
          const active = view === item.view;
          return (
            <button
              key={item.view}
              onClick={() => navigate(item.view)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 transition-colors min-w-[48px]",
                active
                  ? "text-cyan-400"
                  : "text-muted-foreground hover:text-white"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[9px] font-medium">{item.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => navigate("settings")}
          className={cn(
            "flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 transition-colors min-w-[48px]",
            view === "settings" ? "text-cyan-400" : "text-muted-foreground hover:text-white"
          )}
        >
          <MoreHorizontal className="h-5 w-5" />
          <span className="text-[9px] font-medium">More</span>
        </button>
      </div>
    </nav>
  );
}
