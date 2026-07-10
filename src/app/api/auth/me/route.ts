import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, toSafeUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const u = await getAuthUser(req);
    if (!u) return NextResponse.json({ user: null });
    return NextResponse.json({ user: toSafeUser(u) });
  } catch (err: any) {
    console.error("me error", err);
    return NextResponse.json({ user: null });
  }
}
