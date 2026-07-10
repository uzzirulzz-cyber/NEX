import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser, getSubAgentCustomerIds } from "@/lib/api-auth";

async function canAccessConversation(
  user: any,
  conversationId: string,
): Promise<boolean> {
  const conversation = await db.conversation.findUnique({
    where: { id: conversationId },
    select: { customerId: true },
  });
  if (!conversation) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role === "CUSTOMER") return conversation.customerId === user.id;
  if (user.role === "SUB_AGENT") {
    const ids = await getSubAgentCustomerIds(user.id);
    return ids.includes(conversation.customerId);
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { conversationId, body: text } = body as {
      conversationId?: string;
      body?: string;
    };

    if (!conversationId || !text || !text.trim()) {
      return NextResponse.json(
        { error: "conversationId and body are required" },
        { status: 400 },
      );
    }

    const allowed = await canAccessConversation(user, conversationId);
    if (!allowed) {
      return NextResponse.json(
        { error: "Conversation not found or access denied" },
        { status: 403 },
      );
    }

    const message = await db.message.create({
      data: {
        conversationId,
        senderId: user.id,
        body: text.trim(),
      },
    });

    // Bump conversation updatedAt so it surfaces to the top of the list.
    await db.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (err: any) {
    console.error("messages/send error", err);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 },
    );
  }
}
