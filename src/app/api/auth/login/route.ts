import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  verifyPassword,
  toSafeUser,
  logLogin,
  logAction,
} from "@/lib/api-auth";
import { signAuthToken } from "@/lib/jwt";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { email, password } = body as { email?: string; password?: string };

    if (!email || !password) {
      return NextResponse.json(
        { error: "email and password are required" },
        { status: 400 },
      );
    }

    const user = await db.user.findUnique({ where: { email: email.trim() } });

    if (!user) {
      await logLogin(null, req, false, "USER_NOT_FOUND");
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 },
      );
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      await logLogin(user.id, req, false, "BAD_PASSWORD");
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 },
      );
    }

    if (user.frozen) {
      await logLogin(user.id, req, false, "ACCOUNT_FROZEN");
      return NextResponse.json(
        { error: "Account is frozen. Please contact support." },
        { status: 403 },
      );
    }

    await logLogin(user.id, req, true);
    await logAction(user.id, "LOGIN");

    const safe = toSafeUser(user);
    const cookie = await signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      uid: user.uid,
    });

    const res = NextResponse.json({ user: safe });
    res.headers.set("set-cookie", cookie);
    return res;
  } catch (err: any) {
    console.error("login error", err);
    return NextResponse.json(
      { error: "Failed to login" },
      { status: 500 },
    );
  }
}
