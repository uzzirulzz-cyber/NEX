import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, genUid } from "@/lib/api-auth";

export async function POST() {
  try {
    let seeded = 0;

    // Super Admin
    const adminEmail = "admin@nextradepro.to";
    const existingAdmin = await db.user.findUnique({
      where: { email: adminEmail },
    });
    if (!existingAdmin) {
      let adminUid = genUid();
      for (let i = 0; i < 5; i++) {
        const clash = await db.user.findUnique({ where: { uid: adminUid } });
        if (!clash) break;
        adminUid = genUid();
      }
      await db.user.create({
        data: {
          uid: adminUid,
          email: adminEmail,
          name: "Super Admin",
          passwordHash: await hashPassword("NxAdmin2025!"),
          role: "SUPER_ADMIN",
          balance: 999999,
          vipLevel: 99,
          mustChangePassword: false,
        },
      });
      seeded++;
    }

    // 5 Sub-Agents
    for (let i = 1; i <= 5; i++) {
      const email = `subagent${i}@nextradepro.to`;
      const existing = await db.user.findUnique({ where: { email } });
      if (existing) continue;

      let uid = genUid();
      for (let j = 0; j < 5; j++) {
        const clash = await db.user.findUnique({ where: { uid } });
        if (!clash) break;
        uid = genUid();
      }
      const code = `NX-AG${String(i).padStart(3, "0")}`;
      await db.user.create({
        data: {
          uid,
          email,
          name: `Sub Agent ${i}`,
          passwordHash: await hashPassword("SubAgent2025!"),
          role: "SUB_AGENT",
          balance: 0,
          vipLevel: 5,
          mustChangePassword: true,
          invitationCode: code,
        },
      });
      seeded++;
    }

    return NextResponse.json({
      ok: true,
      message: `Seeded ${seeded} accounts`,
    });
  } catch (err: any) {
    console.error("seed error", err);
    return NextResponse.json(
      { error: "Failed to seed" },
      { status: 500 },
    );
  }
}
