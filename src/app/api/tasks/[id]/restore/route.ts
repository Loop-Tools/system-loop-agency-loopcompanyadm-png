import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { emitSSE } from "@/lib/sse";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find the soft-deleted task explicitly (auto-filter is skipped because deletedAt is in where)
    const task = await ctx.db.task.findFirst({
      where: { id: params.id, deletedAt: { not: null } },
      select: { id: true, clientId: true },
    });
    if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await ctx.db.task.update({
      where: { id: params.id },
      data: { deletedAt: null, deletedById: null },
    });

    emitSSE(ctx.organizationId, "task-updated", { taskId: params.id, clientId: task.clientId });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
