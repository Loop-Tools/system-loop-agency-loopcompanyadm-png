import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function POST(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ctx.db.notification.updateMany({
    where: { userId: ctx.userId, read: false },
    data: { read: true },
  });
  return NextResponse.json({ success: true });
}
