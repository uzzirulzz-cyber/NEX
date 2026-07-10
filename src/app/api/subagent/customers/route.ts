import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, toSafeUser, logAction } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const subAgent = await requireRole(req, "SUB_AGENT");
    if (!subAgent) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const customers = await db.user.findMany({
      where: { linkedSubAgentId: subAgent.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { trades: true } } },
    });

    const result = customers.map((c) => ({
      ...toSafeUser(c),
      createdAt: c.createdAt,
      tradesCount: c._count.trades,
    }));

    return NextResponse.json({ customers: result });
  } catch (err: any) {
    console.error("subagent/customers GET error", err);
    return NextResponse.json(
      { error: "Failed to load customers" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const subAgent = await requireRole(req, "SUB_AGENT");
    if (!subAgent) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { userId, action } = body as { userId?: string; action?: string };

    if (!userId || !action) {
      return NextResponse.json(
        { error: "userId and action are required" },
        { status: 400 },
      );
    }
    if (action !== "FREEZE" && action !== "UNFREEZE") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const target = await db.user.findUnique({ where: { id: userId } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (target.linkedSubAgentId !== subAgent.id) {
      return NextResponse.json(
        { error: "Customer is not linked to this sub-agent" },
        { status: 403 },
      );
    }

    const updated = await db.user.update({
      where: { id: userId },
      data: { frozen: action === "FREEZE" },
    });

    await logAction(
      subAgent.id,
      `SUBAGENT_${action}_CUSTOMER`,
      `customer=${userId}`,
    );

    return NextResponse.json({ user: toSafeUser(updated) });
  } catch (err: any) {
    console.error("subagent/customers PATCH error", err);
    return NextResponse.json(
      { error: "Failed to update customer" },
      { status: 500 },
    );
  }
}
