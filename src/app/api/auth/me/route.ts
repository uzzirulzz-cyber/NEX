import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser, toSafeUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const u = await getAuthUser(req);
    if (!u) return NextResponse.json({ user: null });

    // Resolve extra profile fields: linked sub-agent email + last login
    const [subAgent, lastLogin] = await Promise.all([
      u.linkedSubAgentId
        ? db.user.findUnique({
            where: { id: u.linkedSubAgentId },
            select: { email: true, name: true, invitationCode: true },
          })
        : null,
      db.loginLog.findFirst({
        where: { userId: u.id, success: true },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
    ]);

    const safe = toSafeUser(u);
    return NextResponse.json({
      user: {
        ...safe,
        linkedSubAgentEmail: subAgent?.email ?? null,
        linkedSubAgentName: subAgent?.name ?? null,
        lastLoginAt: lastLogin?.createdAt ?? null,
      },
    });
  } catch (err: any) {
    console.error("me error", err);
    return NextResponse.json({ user: null });
  }
}
