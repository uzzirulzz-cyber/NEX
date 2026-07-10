import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, toSafeUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const admin = await requireRole(req, "SUPER_ADMIN");
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    if (!q) {
      return NextResponse.json({ users: [] });
    }

    // Prisma SQLite contains mode is case-insensitive by default for ASCII.
    // Use insensitive where available; falls back gracefully on SQLite.
    const users = await db.user.findMany({
      where: {
        OR: [
          { uid: { contains: q } },
          { email: { contains: q } },
          { name: { contains: q } },
        ],
      },
      take: 50,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { trades: true } } },
    });

    const result = users.map((u) => ({
      ...toSafeUser(u),
      createdAt: u.createdAt,
      tradesCount: u._count.trades,
    }));

    return NextResponse.json({ users: result });
  } catch (err: any) {
    console.error("admin/user-search error", err);
    return NextResponse.json(
      { error: "Failed to search users" },
      { status: 500 },
    );
  }
}
