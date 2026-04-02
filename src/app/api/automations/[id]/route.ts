import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const automation = await ctx.db.taskAutomation.update({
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
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await ctx.db.taskAutomation.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
