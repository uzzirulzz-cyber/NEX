import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser, getSubAgentCustomerIds } from "@/lib/api-auth";

async function canAccess(
  user: any,
  conversation: { customerId: string } | null,
): Promise<boolean> {
  if (!conversation) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role === "CUSTOMER") return conversation.customerId === user.id;
  if (user.role === "SUB_AGENT") {
    const ids = await getSubAgentCustomerIds(user.id);
    return ids.includes(conversation.customerId);
  }
  return false;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const conversation = await db.conversation.findUnique({
      where: { id },
      select: { customerId: true },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    if (!(await canAccess(user, conversation))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const messages = await db.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" },
      include: {
        sender: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    return NextResponse.json({ messages });
  } catch (err: any) {
    console.error("messages/conversations/[id] GET error", err);
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 },
    );
  }
}
