import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  hashPassword,
  genUid,
  toSafeUser,
} from "@/lib/api-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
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

    if (!name || !email || !password || !invitationCode) {
      return NextResponse.json(
        { error: "name, email, password and invitationCode are required" },
        { status: 400 },
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 },
      );
    }

    // Validate the invitation code against an existing SUB_AGENT
    const subAgent = await db.user.findFirst({
      where: {
        role: "SUB_AGENT",
        invitationCode: invitationCode.trim(),
      },
    });
    if (!subAgent) {
      return NextResponse.json(
        { error: "Invalid or missing invitation code" },
        { status: 400 },
      );
    }

    // Check duplicate email
    const existing = await db.user.findUnique({ where: { email: email.trim() } });
    if (existing) {
      return NextResponse.json(
        { error: "Email already registered — please use a different email or login" },
        { status: 409 },
      );
    }

    // Phone: browser sends the combined string in `phone`; fall back to phoneCode+phone
    const fullPhone = phone
      ? phone
      : phoneCode
        ? `${phoneCode}`
        : null;

    // Generate a unique uid (retry on collision)
    let uid = genUid();
    for (let i = 0; i < 8; i++) {
      const clash = await db.user.findUnique({ where: { uid } });
      if (!clash) break;
      uid = genUid();
    }

    const passwordHash = await hashPassword(password);

    let user;
    try {
      user = await db.user.create({
        data: {
          uid,
          email: email.trim(),
          name: name.trim(),
          passwordHash,
          role: "CUSTOMER",
          phone: fullPhone,
          country: country ?? null,
          balance: 0,
          vipLevel: 1,
          mustChangePassword: false,
          invitationCode: null,
          linkedSubAgentId: subAgent.id,
          registeredWithCode: invitationCode.trim(),
          registeredAt: new Date(),
        },
      });
    } catch (createErr: any) {
      // Prisma P2002 = unique constraint violation
      if (createErr?.code === "P2002") {
        const target = createErr?.meta?.target as string[] | undefined;
        if (target?.includes("email")) {
          return NextResponse.json(
            { error: "Email already registered — please use a different email or login" },
            { status: 409 },
          );
        }
        if (target?.includes("uid")) {
          return NextResponse.json(
            { error: "Registration conflict — please try again" },
            { status: 409 },
          );
        }
        return NextResponse.json(
          { error: `Duplicate value for: ${target?.join(", ") || "unique field"}` },
          { status: 409 },
        );
      }
      // Unknown column / schema mismatch (e.g. registeredWithCode missing on prod DB)
      if (createErr?.message?.includes("registeredWithCode") || createErr?.message?.includes("no such column")) {
        return NextResponse.json(
          { error: "Database schema out of date — run `bun run db:push` to sync the schema" },
          { status: 500 },
        );
      }
      throw createErr; // re-throw to outer catch
    }

    return NextResponse.json({ user: toSafeUser(user) }, { status: 201 });
  } catch (err: any) {
    console.error("register error", err);
    // Surface the actual error in development so it's diagnosable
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
