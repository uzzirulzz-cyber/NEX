import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser, toSafeUser } from "@/lib/api-auth";
import { COINS, TRADE_OPTIONS } from "@/lib/market-data";
import type { TradeDirection, TradeDuration } from "@prisma/client";

function durationToEnum(d: number): TradeDuration | null {
  if (d === 30) return "D30";
  if (d === 60) return "D60";
  if (d === 120) return "D120";
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Only customers can trade" },
        { status: 403 },
      );
    }
    if (user.frozen) {
      return NextResponse.json({ error: "Account is frozen" }, { status: 403 });
    }
    if (user.walletLocked) {
      return NextResponse.json({ error: "Wallet is locked" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { symbol, direction, duration, amount } = body as {
      symbol?: string;
      direction?: string;
      duration?: number;
      amount?: number;
    };

    if (!symbol || !COINS.find((c) => c.symbol === symbol)) {
      return NextResponse.json({ error: "Invalid symbol" }, { status: 400 });
    }
    if (direction !== "UP" && direction !== "DOWN") {
      return NextResponse.json({ error: "Invalid direction" }, { status: 400 });
    }
    const durEnum = durationToEnum(Number(duration));
    if (!durEnum) {
      return NextResponse.json({ error: "Invalid duration" }, { status: 400 });
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return NextResponse.json({ error: "amount must be > 0" }, { status: 400 });
    }
    if (amt > user.balance) {
      return NextResponse.json(
        { error: "Insufficient balance" },
        { status: 400 },
      );
    }

    const coin = COINS.find((c) => c.symbol === symbol)!;
    const option = TRADE_OPTIONS.find((o) => o.duration === Number(duration))!;
    const payoutRate = option.payoutRate;

    const entryPrice = coin.basePrice * (1 + (Math.random() - 0.5) * 0.004);
    const expiresAt = new Date(Date.now() + Number(duration) * 1000);

    // Run in a transaction: deduct balance + create trade
    const result = await db.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: { balance: { decrement: amt } },
      });

      const trade = await tx.trade.create({
        data: {
          userId: user.id,
          symbol,
          direction: direction as TradeDirection,
          duration: durEnum,
          amount: amt,
          entryPrice,
          payoutRate,
          result: "PENDING",
          status: "ACTIVE",
          expiresAt,
        },
      });

      return { trade, updatedUser };
    });

    return NextResponse.json({
      trade: result.trade,
      user: toSafeUser(result.updatedUser),
    });
  } catch (err: any) {
    console.error("trade/execute error", err);
    return NextResponse.json(
      { error: "Failed to execute trade" },
      { status: 500 },
    );
  }
}
