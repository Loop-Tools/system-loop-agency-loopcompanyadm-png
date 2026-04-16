import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";

export async function GET(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const clientId = req.nextUrl.searchParams.get("clientId");
  if (!clientId) return NextResponse.json({ error: "clientId required" }, { status: 400 });

  const automations = await ctx.db.taskAutomation.findMany({
    where: { clientId },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(automations);
}

export async function POST(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const { clientId, name, triggerType, triggerValue, actionType, actionValue } = body;
  if (!clientId || !triggerType || !triggerValue || !actionType || !actionValue) {
    return NextResponse.json({ error: "Campos obrigatórios em falta" }, { status: 400 });
  }
  const automation = await ctx.db.taskAutomation.create({
    data: { clientId, name: name || "", triggerType, triggerValue, actionType, actionValue, organizationId: ctx.organizationId },
  });
  return NextResponse.json(automation, { status: 201 });
}
