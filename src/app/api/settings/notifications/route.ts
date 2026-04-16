import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/db";

export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: ctx.userId },
    select: {
      notifApproval: true,
      notifRejection: true,
      notifMention: true,
      notifReminder: true,
      notifTaskApproval: true,
      notifEmail: true,
    },
  });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    approval: user.notifApproval,
    rejection: user.notifRejection,
    mention: user.notifMention,
    reminder: user.notifReminder,
    taskApproval: user.notifTaskApproval,
    emailNotifs: user.notifEmail,
  });
}

export async function PUT(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  const updated = await prisma.user.update({
    where: { id: ctx.userId },
    data: {
      notifApproval: Boolean(body.approval ?? true),
      notifRejection: Boolean(body.rejection ?? true),
      notifMention: Boolean(body.mention ?? true),
      notifReminder: Boolean(body.reminder ?? true),
      notifTaskApproval: Boolean(body.taskApproval ?? true),
      notifEmail: Boolean(body.emailNotifs ?? true),
    },
    select: {
      notifApproval: true,
      notifRejection: true,
      notifMention: true,
      notifReminder: true,
      notifTaskApproval: true,
      notifEmail: true,
    },
  });

  return NextResponse.json({
    approval: updated.notifApproval,
    rejection: updated.notifRejection,
    mention: updated.notifMention,
    reminder: updated.notifReminder,
    taskApproval: updated.notifTaskApproval,
    emailNotifs: updated.notifEmail,
  });
}
