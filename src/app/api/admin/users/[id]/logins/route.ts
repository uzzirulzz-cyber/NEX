import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/api-auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireRole(req, "SUPER_ADMIN");
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const logs = await db.loginLog.findMany({
      where: { userId: id },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json({ logs });
  } catch (err: any) {
    console.error("admin/users/[id]/logins error", err);
    return NextResponse.json(
      { error: "Failed to load login logs" },
      { status: 500 },
    );
  }
}
