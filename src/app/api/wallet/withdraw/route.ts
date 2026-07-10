import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser, toSafeUser } from "@/lib/api-auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.frozen) {
      return NextResponse.json({ error: "Account is frozen" }, { status: 403 });
    }
    if (user.walletLocked) {
      return NextResponse.json({ error: "Wallet is locked" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { amount, method, address } = body as {
      amount?: number;
      method?: string;
      address?: string;
    };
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
    if (!method) {
      return NextResponse.json({ error: "method is required" }, { status: 400 });
    }

    const result = await db.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: { balance: { decrement: amt } },
      });

      const transaction = await tx.transaction.create({
        data: {
          userId: user.id,
          type: "WITHDRAWAL",
          amount: amt,
          status: "PENDING",
          method,
          reference: address ?? null,
          note: "Withdrawal request — pending admin approval",
        },
      });

      return { transaction, updatedUser };
    });

    return NextResponse.json({
      transaction: result.transaction,
      user: toSafeUser(result.updatedUser),
    });
  } catch (err: any) {
    console.error("wallet/withdraw error", err);
    return NextResponse.json(
      { error: "Failed to process withdrawal" },
      { status: 500 },
    );
  }
}
