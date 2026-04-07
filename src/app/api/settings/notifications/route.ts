import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/db";

const DEFAULT_PREFS = {
  approval: true,
  rejection: true,
  mention: true,
  reminder: true,
  taskApproval: true,
  emailNotifs: true,
};

export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: ctx.userId },
    select: { notifPrefs: true },
  });

  if (!user) return NextResponse.json(DEFAULT_PREFS);

  try {
    const prefs = user.notifPrefs ? JSON.parse(user.notifPrefs) : DEFAULT_PREFS;
    return NextResponse.json({ ...DEFAULT_PREFS, ...prefs });
  } catch {
    return NextResponse.json(DEFAULT_PREFS);
  }
}

export async function PUT(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const prefs = {
    approval: body.approval ?? true,
    rejection: body.rejection ?? true,
    mention: body.mention ?? true,
    reminder: body.reminder ?? true,
    taskApproval: body.taskApproval ?? true,
    emailNotifs: body.emailNotifs ?? true,
  };

  await prisma.user.update({
    where: { id: ctx.userId },
    data: { notifPrefs: JSON.stringify(prefs) },
  });

  return NextResponse.json(prefs);
}
