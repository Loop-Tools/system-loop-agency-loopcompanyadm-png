import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { notifyReminder } from "@/lib/notify";
import { tenantDb } from "@/lib/prisma-tenant";

// Called by Vercel Cron (or any scheduler) — protected by a shared secret
export async function GET(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Query ALL active tenants
  const tenants = await prisma.tenant.findMany({
    where: { active: true },
    select: { id: true },
  });

  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const in47h = new Date(now.getTime() + 47 * 60 * 60 * 1000);

  let totalChecked = 0;
  let totalSent = 0;

  for (const tenant of tenants) {
    const db = tenantDb(tenant.id);

    // Find contents scheduled between 47h and 48h from now, still PENDING, reminder not yet sent
    const pending = await db.content.findMany({
      where: {
        status: "PENDING",
        reminderSent: false,
        scheduledAt: {
          gte: in47h,
          lte: in48h,
        },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    totalChecked += pending.length;

    for (const content of pending) {
      try {
        await notifyReminder({
          contentId: content.id,
          contentTitle: content.title,
          client: content.user,
          scheduledAt: content.scheduledAt!,
          tenantId: tenant.id,
        });
        await db.content.update({
          where: { id: content.id },
          data: { reminderSent: true },
        });
        totalSent++;
      } catch (err) {
        console.error(`Reminder notify failed for ${content.id}:`, err);
      }
    }
  }

  return NextResponse.json({ checked: totalChecked, sent: totalSent });
}
