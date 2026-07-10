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
        { error: "Email already registered" },
        { status: 409 },
      );
    }

    const fullPhone = phone && phoneCode ? `${phoneCode}${phone}` : phone ?? null;

    // Generate a unique uid (retry on collision)
    let uid = genUid();
    for (let i = 0; i < 5; i++) {
      const clash = await db.user.findUnique({ where: { uid } });
      if (!clash) break;
      uid = genUid();
    }

    const passwordHash = await hashPassword(password);

    const user = await db.user.create({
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

    return NextResponse.json({ user: toSafeUser(user) }, { status: 201 });
  } catch (err: any) {
    console.error("register error", err);
    return NextResponse.json(
      { error: "Failed to register user" },
      { status: 500 },
    );
  }
}
