import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/api-auth";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole(req, "SUPER_ADMIN");
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { userId, title, body: text, type } = body as {
      userId?: string;
      title?: string;
      body?: string;
      type?: string;
    };

    if (!userId || !title || !text) {
      return NextResponse.json(
        { error: "userId, title and body are required" },
        { status: 400 },
      );
    }

    const notification = await db.notification.create({
      data: {
        userId,
        title,
        body: text,
        type: type ?? "info",
      },
    });

    return NextResponse.json({ notification }, { status: 201 });
  } catch (err: any) {
    console.error("admin/notifications POST error", err);
    return NextResponse.json(
      { error: "Failed to create notification" },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const admin = await requireRole(req, "SUPER_ADMIN");
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const notifications = await db.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ notifications });
  } catch (err: any) {
    console.error("admin/notifications GET error", err);
    return NextResponse.json(
      { error: "Failed to load notifications" },
      { status: 500 },
    );
  }
}
