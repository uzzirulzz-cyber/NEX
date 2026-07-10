import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser, getSubAgentCustomerIds } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let where: any;
    if (user.role === "CUSTOMER") {
      where = { customerId: user.id };
    } else if (user.role === "SUB_AGENT") {
      const customerIds = await getSubAgentCustomerIds(user.id);
      where = { customerId: { in: customerIds } };
    } else {
      // SUPER_ADMIN sees all
      where = undefined;
    }

    const conversations = await db.conversation.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            body: true,
            createdAt: true,
            senderId: true,
            read: true,
          },
        },
        _count: { select: { messages: true } },
      },
    });

    const result = conversations.map((c) => ({
      id: c.id,
      customerId: c.customerId,
      customer: c.customer,
      subject: c.subject,
      status: c.status,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      messageCount: c._count.messages,
      lastMessage: c.messages[0] ?? null,
    }));

    return NextResponse.json({ conversations: result });
  } catch (err: any) {
    console.error("messages/conversations GET error", err);
    return NextResponse.json(
      { error: "Failed to load conversations" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Only customers can open conversations" },
        { status: 403 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const { subject } = body as { subject?: string };

    const conversation = await db.conversation.create({
      data: {
        customerId: user.id,
        subject: subject?.trim() || null,
        status: "open",
      },
    });

    return NextResponse.json({ conversation }, { status: 201 });
  } catch (err: any) {
    console.error("messages/conversations POST error", err);
    return NextResponse.json(
      { error: "Failed to create conversation" },
      { status: 500 },
    );
  }
}
