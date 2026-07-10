import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, logAction } from "@/lib/api-auth";

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireRole(req, "SUPER_ADMIN");
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { txnId, action } = body as { txnId?: string; action?: string };

    if (!txnId || !action) {
      return NextResponse.json(
        { error: "txnId and action are required" },
        { status: 400 },
      );
    }
    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const txn = await db.transaction.findUnique({ where: { id: txnId } });
    if (!txn) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }
    if (txn.type !== "DEPOSIT") {
      return NextResponse.json(
        { error: "Transaction is not a deposit" },
        { status: 400 },
      );
    }
    if (txn.status !== "PENDING") {
      return NextResponse.json(
        { error: "Transaction is not pending" },
        { status: 409 },
      );
    }

    if (action === "APPROVE") {
      const updated = await db.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: txn.userId },
          data: { balance: { increment: txn.amount } },
        });
        return tx.transaction.update({
          where: { id: txnId },
          data: { status: "APPROVED", note: "Admin approved deposit" },
        });
      });
      await logAction(admin.id, "ADMIN_APPROVE_DEPOSIT", `txn=${txnId} amount=${txn.amount}`);
      return NextResponse.json({ transaction: updated });
    } else {
      const updated = await db.transaction.update({
        where: { id: txnId },
        data: { status: "REJECTED", note: "Admin rejected deposit" },
      });
      await logAction(admin.id, "ADMIN_REJECT_DEPOSIT", `txn=${txnId} amount=${txn.amount}`);
      return NextResponse.json({ transaction: updated });
    }
  } catch (err: any) {
    console.error("admin/deposits error", err);
    return NextResponse.json(
      { error: "Failed to process deposit action" },
      { status: 500 },
    );
  }
}
