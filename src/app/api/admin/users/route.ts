import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, toSafeUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const admin = await requireRole(req, "SUPER_ADMIN");
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const users = await db.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { trades: true } },
        loginLogs: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true },
        },
      },
    });

    const result = users.map((u) => ({
      ...toSafeUser(u),
      createdAt: u.createdAt,
      tradesCount: u._count.trades,
      lastLoginAt: u.loginLogs[0]?.createdAt ?? null,
    }));

    return NextResponse.json({ users: result });
  } catch (err: any) {
    console.error("admin/users error", err);
    return NextResponse.json(
      { error: "Failed to load users" },
      { status: 500 },
    );
  }
}
