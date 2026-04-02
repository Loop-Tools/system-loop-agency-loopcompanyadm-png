import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const log = await ctx.db.taskActivityLog.findMany({
    where: { taskId: params.id },
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json(log);
}
