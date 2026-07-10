import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, getSubAgentCustomerIds } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const subAgent = await requireRole(req, "SUB_AGENT");
    if (!subAgent) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const customerIds = await getSubAgentCustomerIds(subAgent.id);
    if (customerIds.length === 0) {
      return NextResponse.json({ trades: [] });
    }

    const trades = await db.trade.findMany({
      where: { userId: { in: customerIds } },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ trades });
  } catch (err: any) {
    console.error("subagent/trades error", err);
    return NextResponse.json(
      { error: "Failed to load trades" },
      { status: 500 },
    );
  }
}
