import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// POST — mark channel as read
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id;

  await prisma.channelMember.update({
    where: { channelId_userId: { channelId: params.id, userId } },
    data: { lastReadAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
