import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// GET — total unread message count across all channels (for sidebar badge)
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ unread: 0 });
    const userId = (session.user as any).id;

    const memberships = await prisma.channelMember.findMany({
      where: { userId, muted: false },
      select: { channelId: true, lastReadAt: true },
    });

    let total = 0;
    for (const m of memberships) {
      const count = await prisma.message.count({
        where: { channelId: m.channelId, createdAt: { gt: m.lastReadAt } },
      });
      total += count;
    }

    return NextResponse.json({ unread: total });
  } catch (e) {
    // Gracefully handle if chat tables don't exist yet
    console.error("chat unread error:", e);
    return NextResponse.json({ unread: 0 });
  }
}
