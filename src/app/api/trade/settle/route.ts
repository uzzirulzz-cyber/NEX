import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser, toSafeUser } from "@/lib/api-auth";
import type { TradeResult } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { tradeId } = body as { tradeId?: string };
    if (!tradeId) {
      return NextResponse.json({ error: "tradeId is required" }, { status: 400 });
    }

    const trade = await db.trade.findUnique({
      where: { id: tradeId },
      include: { user: true },
    });

    if (!trade) {
      return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    }
    if (trade.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Trade is not active" },
        { status: 409 },
      );
    }

    // 60% win probability
    const win = Math.random() < 0.6;
    const exitPrice = win
      ? trade.entryPrice * (1 + Math.random() * 0.008)
      : trade.entryPrice * (1 - Math.random() * 0.008);

    const result: TradeResult = win ? "WIN" : "LOSE";
    const profit = win
      ? trade.amount * trade.payoutRate
      : -trade.amount;

    const updated = await db.$transaction(async (tx) => {
      let updatedUser = trade.user;

      if (win) {
        // Refund stake + profit
        updatedUser = await tx.user.update({
          where: { id: trade.userId },
          data: { balance: { increment: trade.amount + profit } },
        });
        await tx.transaction.create({
          data: {
            userId: trade.userId,
            type: "TRADE_PROFIT",
            amount: profit,
            status: "APPROVED",
            reference: `trade:${trade.id}`,
            note: `Win on ${trade.symbol} ${trade.direction} ${trade.duration}`,
          },
        });
      } else {
        // Stake already deducted at execute time. Record loss.
        await tx.transaction.create({
          data: {
            userId: trade.userId,
            type: "TRADE_LOSS",
            amount: -trade.amount,
            status: "APPROVED",
            reference: `trade:${trade.id}`,
            note: `Loss on ${trade.symbol} ${trade.direction} ${trade.duration}`,
          },
        });
      }

      const settled = await tx.trade.update({
        where: { id: trade.id },
        data: {
          status: "SETTLED",
          result,
          exitPrice,
          settledAt: new Date(),
          profit,
        },
      });

      return { settled, updatedUser };
    });

    return NextResponse.json({
      trade: updated.settled,
      user: toSafeUser(updated.updatedUser),
      result,
      profit,
    });
  } catch (err: any) {
    console.error("trade/settle error", err);
    return NextResponse.json(
      { error: "Failed to settle trade" },
      { status: 500 },
    );
  }
}
