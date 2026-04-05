// One-time setup endpoint to mark a user as super admin
// Protected by CRON_SECRET to prevent unauthorized access
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { secret, email } = await req.json();

  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.user.updateMany({
    where: { email },
    data: { isSuperAdmin: true },
  });

  return NextResponse.json({ updated: updated.count });
}
