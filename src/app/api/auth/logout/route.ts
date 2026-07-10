import { NextResponse } from "next/server";
import { clearAuthTokenCookie } from "@/lib/jwt";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.headers.set("set-cookie", clearAuthTokenCookie());
  return res;
}
