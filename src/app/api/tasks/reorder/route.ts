import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isInternalRole } from "@/lib/roles";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !isInternalRole((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { items } = await req.json() as { items: { id: string; sortOrder: number; groupId?: string | null }[] };
  if (!Array.isArray(items)) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  await prisma.$transaction(
    items.map(({ id, sortOrder, groupId }) =>
      prisma.task.update({
        where: { id },
        data: {
          sortOrder,
          ...(groupId !== undefined ? { groupId: groupId || null } : {}),
        },
      })
    )
  );

  return NextResponse.json({ success: true });
}
