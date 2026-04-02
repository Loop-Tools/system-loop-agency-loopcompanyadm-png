import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isInternalRole } from "@/lib/roles";

export async function POST(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isInternalRole(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { groups } = await req.json() as { groups: { id: string; sortOrder: number }[] };
  if (!Array.isArray(groups)) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  await ctx.db.$transaction(
    groups.map(({ id, sortOrder }) =>
      ctx.db.taskGroup.update({ where: { id }, data: { sortOrder } })
    )
  );

  return NextResponse.json({ success: true });
}
