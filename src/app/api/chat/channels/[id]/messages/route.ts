import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// GET — list messages for a channel (with pagination)
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  // Verify user is member of this channel
  const member = await prisma.channelMember.findUnique({
    where: { channelId_userId: { channelId: params.id, userId } },
  });
  if (!member) return NextResponse.json({ error: "Not a member" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor");
  const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
  const parentId = searchParams.get("parentId"); // for threads

  const messages = await prisma.message.findMany({
    where: {
      channelId: params.id,
      ...(parentId ? { parentId } : { parentId: null }),
    },
    include: {
      user: { select: { id: true, name: true, avatar: true, role: true } },
      _count: { select: { replies: true } },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  return NextResponse.json(messages);
}

// POST — send a message
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  // Verify user is member
  const member = await prisma.channelMember.findUnique({
    where: { channelId_userId: { channelId: params.id, userId } },
  });
  if (!member) return NextResponse.json({ error: "Not a member" }, { status: 403 });

  const { content, mentions, parentId } = await req.json();
  if (!content?.trim()) {
    return NextResponse.json({ error: "Mensagem vazia" }, { status: 400 });
  }

  const message = await prisma.message.create({
    data: {
      channelId: params.id,
      userId,
      content: content.trim(),
      mentions: mentions || [],
      parentId: parentId || null,
    },
    include: {
      user: { select: { id: true, name: true, avatar: true, role: true } },
      _count: { select: { replies: true } },
    },
  });

  // Update channel updatedAt
  await prisma.channel.update({ where: { id: params.id }, data: { updatedAt: new Date() } });

  // Update sender's lastReadAt
  await prisma.channelMember.update({
    where: { channelId_userId: { channelId: params.id, userId } },
    data: { lastReadAt: new Date() },
  });

  // Create notifications for mentioned users
  if (mentions && mentions.length > 0) {
    const mentionedMembers = await prisma.channelMember.findMany({
      where: { channelId: params.id, userId: { in: mentions }, muted: false },
      include: { user: { select: { notifyApp: true } } },
    });

    for (const m of mentionedMembers) {
      if (m.user.notifyApp) {
        await prisma.notification.create({
          data: {
            userId: m.userId,
            type: "CHAT_MENTION",
            title: `Menção no chat`,
            message: `${(session.user as any).name} mencionou você no canal`,
            link: `/dashboard/chat?channel=${params.id}`,
          },
        });
      }
    }
  }

  return NextResponse.json(message, { status: 201 });
}
