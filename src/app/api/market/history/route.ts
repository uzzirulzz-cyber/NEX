import { NextRequest, NextResponse } from "next/server";
import { getInitialCandles, getCoin } from "@/lib/market-data";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const symbol = url.searchParams.get("symbol") || "BTC";
    const coin = getCoin(symbol);
    const candles = getInitialCandles(coin, 60);
    return NextResponse.json({ candles });
  } catch (err: any) {
    console.error("market/history error", err);
    return NextResponse.json(
      { error: "Failed to load market history" },
      { status: 500 },
    );
  }
}
