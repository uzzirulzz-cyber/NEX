import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, genUid } from "@/lib/api-auth";

// Default accounts per spec — Super Admin + 5 Sub-Agents.
// Super Admin credentials come from env vars (SUPER_ADMIN_EMAIL, ADMIN_PASSWORD).
// Sub-Agents use the literal password "default" and are forced to change it
// on first login (mustChangePassword = true).
const SUPER_ADMIN = {
  name: "Super Admin",
  email: process.env.SUPER_ADMIN_EMAIL || "crdbixx@gmail.com",
  password: process.env.ADMIN_PASSWORD || "123playbeat",
  balance: 999999,
  vipLevel: 99,
};

const SUB_AGENTS = [
  { name: "SubAgent 1", email: "subagent1@trade.com",  code: "PB-AG001" },
  { name: "SubAgent 2", email: "subagent2@trade2.com", code: "PB-AG002" },
  { name: "SubAgent 3", email: "subagent3@trade3.com", code: "PB-AG003" },
  { name: "SubAgent 4", email: "subagent4@trade4.com", code: "PB-AG004" },
  { name: "SubAgent 5", email: "subagent5@trade5.com", code: "PB-AG005" },
];

const SUB_AGENT_DEFAULT_PASSWORD = "default";

async function uniqueUid(): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const uid = genUid();
    const clash = await db.user.findUnique({ where: { uid } });
    if (!clash) return uid;
  }
  return genUid();
}

export async function POST() {
  try {
    let seeded = 0;

    // --- Super Admin (unrestricted access) ---
    const existingAdmin = await db.user.findUnique({
      where: { email: SUPER_ADMIN.email },
    });
    if (!existingAdmin) {
      await db.user.create({
        data: {
          uid: await uniqueUid(),
          email: SUPER_ADMIN.email,
          name: SUPER_ADMIN.name,
          passwordHash: await hashPassword(SUPER_ADMIN.password),
          role: "SUPER_ADMIN",
          balance: SUPER_ADMIN.balance,
          vipLevel: SUPER_ADMIN.vipLevel,
          mustChangePassword: false,
        },
      });
      seeded++;
    }

    // --- 5 Sub-Agents (each owns one unique invitation code) ---
    for (const sa of SUB_AGENTS) {
      const existing = await db.user.findUnique({ where: { email: sa.email } });
      if (existing) continue;

      const codeOwner = await db.user.findFirst({
        where: { invitationCode: sa.code },
      });
      if (codeOwner && codeOwner.email !== sa.email) continue;

      await db.user.create({
        data: {
          uid: await uniqueUid(),
          email: sa.email,
          name: sa.name,
          passwordHash: await hashPassword(SUB_AGENT_DEFAULT_PASSWORD),
          role: "SUB_AGENT",
          balance: 0,
          vipLevel: 5,
          mustChangePassword: true,
          invitationCode: sa.code,
        },
      });
      seeded++;
    }

    return NextResponse.json({
      ok: true,
      message: `Seeded ${seeded} accounts`,
      superAdmin: SUPER_ADMIN.email,
    });
  } catch (err: any) {
    console.error("seed error", err);
    return NextResponse.json(
      { error: "Failed to seed: " + (err?.message || String(err)) },
      { status: 500 },
    );
  }
}
