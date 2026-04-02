import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ctx.db.notification.update({
    where: { id: params.id, userId: ctx.userId },
    data: { read: true },
  });
  return NextResponse.json({ success: true });
}
