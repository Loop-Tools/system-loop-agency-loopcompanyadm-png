import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const automation = await prisma.taskAutomation.update({
    where: { id: params.id },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.active !== undefined && { active: body.active }),
      ...(body.triggerType !== undefined && { triggerType: body.triggerType }),
      ...(body.triggerValue !== undefined && { triggerValue: body.triggerValue }),
      ...(body.actionType !== undefined && { actionType: body.actionType }),
      ...(body.actionValue !== undefined && { actionValue: body.actionValue }),
    },
  });
  return NextResponse.json(automation);
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await prisma.taskAutomation.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
