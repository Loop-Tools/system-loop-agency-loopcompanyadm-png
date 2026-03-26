import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// GET — list channels for the current user
export async function GET() {
  try {
  const session = await auth();
  if (!session?.user) return NextResponse.json([], { status: 200 });
  const userId = (session.user as any).id;

  const channels = await prisma.channel.findMany({
    where: { members: { some: { userId } } },
    include: {
      members: { include: { user: { select: { id: true, name: true, avatar: true, role: true } } } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { user: { select: { id: true, name: true } } },
      },
      _count: { select: { messages: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  // Calculate unread count per channel
  const result = await Promise.all(channels.map(async (ch) => {
    const membership = ch.members.find(m => m.userId === userId);
    const unreadCount = membership ? await prisma.message.count({
      where: { channelId: ch.id, createdAt: { gt: membership.lastReadAt } },
    }) : 0;
    return { ...ch, unreadCount };
  }));

  return NextResponse.json(result);
  } catch (e) {
    console.error("chat channels error:", e);
    return NextResponse.json([]);
  }
}

// POST — create a new channel
export async function POST(req: NextRequest) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session?.user || (role !== "ADMIN" && role !== "DIRECTOR")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, type, clientId, memberIds } = await req.json();
  if (!name || !type) {
    return NextResponse.json({ error: "Nome e tipo são obrigatórios" }, { status: 400 });
  }

  const userId = (session.user as any).id;
  const allMemberIds = new Set<string>([userId, ...(memberIds || [])]);

  const channel = await prisma.channel.create({
    data: {
      name,
      type,
      clientId: clientId || null,
      members: {
        create: Array.from(allMemberIds).map(id => ({ userId: id })),
      },
    },
    include: {
      members: { include: { user: { select: { id: true, name: true, avatar: true, role: true } } } },
    },
  });

  return NextResponse.json(channel, { status: 201 });
}
