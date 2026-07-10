import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, toSafeUser, logAction, hashPassword } from "@/lib/api-auth";

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireRole(req, "SUPER_ADMIN");
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { userId, action, amount, reason, newPassword, invitationCode } = body as {
      userId?: string;
      action?: string;
      amount?: number;
      reason?: string;
      newPassword?: string;
      invitationCode?: string;
    };

    if (!userId || !action) {
      return NextResponse.json(
        { error: "userId and action are required" },
        { status: 400 },
      );
    }

    const target = await db.user.findUnique({ where: { id: userId } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const amt = Number(amount ?? 0);
    let updatedUser = target;

    switch (action) {
      case "CREDIT": {
        if (!Number.isFinite(amt) || amt <= 0) {
          return NextResponse.json({ error: "amount required" }, { status: 400 });
        }
        updatedUser = await db.$transaction(async (tx) => {
          const u = await tx.user.update({
            where: { id: userId },
            data: { balance: { increment: amt } },
          });
          await tx.transaction.create({
            data: {
              userId,
              type: "CREDIT",
              amount: amt,
              status: "APPROVED",
              note: reason ?? "Admin credit",
            },
          });
          return u;
        });
        break;
      }
      case "DEBIT": {
        if (!Number.isFinite(amt) || amt <= 0) {
          return NextResponse.json({ error: "amount required" }, { status: 400 });
        }
        updatedUser = await db.$transaction(async (tx) => {
          const u = await tx.user.update({
            where: { id: userId },
            data: { balance: { decrement: amt } },
          });
          await tx.transaction.create({
            data: {
              userId,
              type: "DEBIT",
              amount: amt,
              status: "APPROVED",
              note: reason ?? "Admin debit",
            },
          });
          return u;
        });
        break;
      }
      case "FREEZE_FUNDS": {
        if (!Number.isFinite(amt) || amt <= 0) {
          return NextResponse.json({ error: "amount required" }, { status: 400 });
        }
        updatedUser = await db.$transaction(async (tx) => {
          const u = await tx.user.update({
            where: { id: userId },
            data: {
              balance: { decrement: amt },
              frozenFunds: { increment: amt },
            },
          });
          await tx.transaction.create({
            data: {
              userId,
              type: "FREEZE",
              amount: amt,
              status: "APPROVED",
              note: reason ?? "Admin freeze funds",
            },
          });
          return u;
        });
        break;
      }
      case "UNFREEZE_FUNDS": {
        if (!Number.isFinite(amt) || amt <= 0) {
          return NextResponse.json({ error: "amount required" }, { status: 400 });
        }
        updatedUser = await db.$transaction(async (tx) => {
          const u = await tx.user.update({
            where: { id: userId },
            data: {
              balance: { increment: amt },
              frozenFunds: { decrement: amt },
            },
          });
          await tx.transaction.create({
            data: {
              userId,
              type: "UNFREEZE",
              amount: amt,
              status: "APPROVED",
              note: reason ?? "Admin unfreeze funds",
            },
          });
          return u;
        });
        break;
      }
      case "LOCK_WALLET":
        updatedUser = await db.user.update({
          where: { id: userId },
          data: { walletLocked: true },
        });
        break;
      case "UNLOCK_WALLET":
        updatedUser = await db.user.update({
          where: { id: userId },
          data: { walletLocked: false },
        });
        break;
      case "FREEZE_ACCOUNT":
        updatedUser = await db.user.update({
          where: { id: userId },
          data: { frozen: true },
        });
        break;
      case "UNFREEZE_ACCOUNT":
        updatedUser = await db.user.update({
          where: { id: userId },
          data: { frozen: false },
        });
        break;
      case "RESET_PASSWORD": {
        // Super Admin resets a user's password; user is forced to change it on next login
        if (!newPassword || newPassword.length < 6) {
          return NextResponse.json(
            { error: "newPassword (min 6 chars) is required" },
            { status: 400 },
          );
        }
        const newHash = await hashPassword(newPassword);
        updatedUser = await db.user.update({
          where: { id: userId },
          data: { passwordHash: newHash, mustChangePassword: true },
        });
        break;
      }
      case "REASSIGN_SUBAGENT": {
        // Super Admin changes a customer's invitation code / linked sub-agent
        if (!invitationCode) {
          return NextResponse.json(
            { error: "invitationCode is required" },
            { status: 400 },
          );
        }
        const newSubAgent = await db.user.findFirst({
          where: { role: "SUB_AGENT", invitationCode: invitationCode.trim() },
        });
        if (!newSubAgent) {
          return NextResponse.json(
            { error: "Invalid invitation code — no sub-agent owns it" },
            { status: 400 },
          );
        }
        updatedUser = await db.user.update({
          where: { id: userId },
          data: {
            linkedSubAgentId: newSubAgent.id,
            registeredWithCode: invitationCode.trim(),
          },
        });
        break;
      }
      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    await logAction(admin.id, `ADMIN_WALLET_${action}`, `user=${userId} amount=${amt} reason=${reason ?? ""}`);

    return NextResponse.json({ user: toSafeUser(updatedUser) });
  } catch (err: any) {
    console.error("admin/wallet error", err);
    return NextResponse.json(
      { error: "Failed to update wallet" },
      { status: 500 },
    );
  }
}
