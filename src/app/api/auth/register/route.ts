import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  hashPassword,
  genUid,
  toSafeUser,
} from "@/lib/api-auth";
import { signAuthToken } from "@/lib/jwt";

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  const { name, email, password, phoneCode, phone, country, invitationCode } =
    body as {
      name?: string;
      email?: string;
      password?: string;
      phoneCode?: string;
      phone?: string;
      country?: string;
      invitationCode?: string;
    };

  // --- validation ---
  if (!name || !email || !password || !invitationCode) {
    return NextResponse.json(
      { error: "Name, email, password and invitation code are all required" },
      { status: 400 },
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 },
    );
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address" },
      { status: 400 },
    );
  }

  try {
    // --- validate invitation code ---
    const subAgent = await db.user.findFirst({
      where: { role: "SUB_AGENT", invitationCode: invitationCode.trim() },
    });
    if (!subAgent) {
      return NextResponse.json(
        { error: "Invalid invitation code — please check with your agent" },
        { status: 400 },
      );
    }

    // --- duplicate email check ---
    const existing = await db.user.findUnique({ where: { email: email.trim() } });
    if (existing) {
      return NextResponse.json(
        { error: "Email already registered — please login instead" },
        { status: 409 },
      );
    }

    // --- unique uid ---
    let uid = genUid();
    for (let i = 0; i < 8; i++) {
      const clash = await db.user.findUnique({ where: { uid } });
      if (!clash) break;
      uid = genUid();
    }

    const passwordHash = await hashPassword(password);
    const fullPhone = phone ?? (phoneCode ? phoneCode : null);

    // --- create user (with graceful fallback for schema mismatches) ---
    const baseData = {
      uid,
      email: email.trim(),
      name: name.trim(),
      passwordHash,
      role: "CUSTOMER" as const,
      phone: fullPhone,
      country: country ?? null,
      balance: 0,
      vipLevel: 1,
      mustChangePassword: false,
      invitationCode: null,
      linkedSubAgentId: subAgent.id,
      registeredAt: new Date(),
    };

    let user;
    try {
      // First attempt: include registeredWithCode (new schema)
      user = await db.user.create({
        data: { ...baseData, registeredWithCode: invitationCode.trim() },
      });
    } catch (createErr: any) {
      // If the error is about registeredWithCode column missing (schema out of date),
      // retry WITHOUT that field so registration still succeeds.
      const msg = String(createErr?.message || "");
      if (msg.includes("registeredWithCode") || msg.includes("no such column") || msg.includes("Unknown column")) {
        console.warn("register: registeredWithCode column missing, retrying without it. Run `bun run db:push` to sync schema.");
        user = await db.user.create({ data: baseData });
      } else if (createErr?.code === "P2002") {
        // Unique constraint violation
        const target = createErr?.meta?.target as string[] | undefined;
        if (target?.includes("email")) {
          return NextResponse.json(
            { error: "Email already registered — please login instead" },
            { status: 409 },
          );
        }
        return NextResponse.json(
          { error: "Registration conflict — please try again" },
          { status: 409 },
        );
      } else {
        throw createErr;
      }
    }

    const safe = toSafeUser(user);
    const cookie = await signAuthToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      uid: user.uid,
    });
    const res = NextResponse.json({ user: safe }, { status: 201 });
    res.headers.set("set-cookie", cookie);
    return res;
  } catch (err: any) {
    console.error("register error", err);
    const isDev = process.env.NODE_ENV !== "production";
    return NextResponse.json(
      {
        error: "Failed to register user",
        detail: isDev ? (err?.message || String(err)) : undefined,
        code: isDev ? err?.code : undefined,
      },
      { status: 500 },
    );
  }
}
