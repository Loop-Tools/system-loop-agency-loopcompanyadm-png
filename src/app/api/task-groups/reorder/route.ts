import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isInternalRole } from "@/lib/roles";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !isInternalRole((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { groups } = await req.json() as { groups: { id: string; sortOrder: number }[] };
  if (!Array.isArray(groups)) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  await prisma.$transaction(
    groups.map(({ id, sortOrder }) =>
      prisma.taskGroup.update({ where: { id }, data: { sortOrder } })
    )
  );

  return NextResponse.json({ success: true });
}
