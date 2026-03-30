import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ count: 0 });

    const [count, mentionCount] = await Promise.all([
      prisma.notification.count({
        where: { userId: session.user.id!, read: false },
      }),
      prisma.notification.count({
        where: { userId: session.user.id!, read: false, type: "MENTION" },
      }),
    ]);

    return NextResponse.json({ count, mentionCount });
  } catch {
    return NextResponse.json({ count: 0 });
  }
}
