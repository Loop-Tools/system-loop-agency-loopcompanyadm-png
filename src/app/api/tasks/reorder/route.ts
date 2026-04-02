import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isInternalRole } from "@/lib/roles";

export async function POST(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isInternalRole(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { items } = await req.json() as { items: { id: string; sortOrder: number; groupId?: string | null }[] };
  if (!Array.isArray(items)) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  await ctx.db.$transaction(
    items.map(({ id, sortOrder, groupId }) =>
      ctx.db.task.update({
        where: { id },
        data: {
          sortOrder,
          ...(groupId !== undefined ? { groupId: groupId || null } : {}),
        },
      })
    )
  );

  return NextResponse.json({ success: true });
}
