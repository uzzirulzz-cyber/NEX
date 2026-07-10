import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const notifications = await db.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json({ notifications });
  } catch (err: any) {
    console.error("notifications GET error", err);
    return NextResponse.json(
      { error: "Failed to load notifications" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { id } = body as { id?: string };

    if (id) {
      // Mark single — verify ownership.
      const n = await db.notification.findUnique({ where: { id } });
      if (!n || n.userId !== user.id) {
        return NextResponse.json(
          { error: "Notification not found" },
          { status: 404 },
        );
      }
      await db.notification.update({
        where: { id },
        data: { read: true },
      });
    } else {
      // Mark all unread notifications for this user as read.
      await db.notification.updateMany({
        where: { userId: user.id, read: false },
        data: { read: true },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("notifications PATCH error", err);
    return NextResponse.json(
      { error: "Failed to update notifications" },
      { status: 500 },
    );
  }
}
