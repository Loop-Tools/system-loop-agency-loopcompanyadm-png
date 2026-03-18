import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const clientId = req.nextUrl.searchParams.get("clientId");
  if (!clientId) return NextResponse.json({ error: "clientId required" }, { status: 400 });

  const automations = await prisma.taskAutomation.findMany({
    where: { clientId },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(automations);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const { clientId, name, triggerType, triggerValue, actionType, actionValue } = body;
  if (!clientId || !triggerType || !triggerValue || !actionType || !actionValue) {
    return NextResponse.json({ error: "Campos obrigatórios em falta" }, { status: 400 });
  }
  const automation = await prisma.taskAutomation.create({
    data: { clientId, name: name || "", triggerType, triggerValue, actionType, actionValue },
  });
  return NextResponse.json(automation, { status: 201 });
}
