import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { emitSSE } from "@/lib/sse";

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only allow permanent delete for already soft-deleted tasks (safety)
    const task = await ctx.db.task.findFirst({
      where: { id: params.id, deletedAt: { not: null } },
      select: { id: true, clientId: true },
    });
    if (!task) {
      return NextResponse.json(
        { error: "Tarefa não está na lixeira. Apague pela lista normal primeiro." },
        { status: 400 },
      );
    }

    await ctx.db.task.delete({ where: { id: params.id } });
    emitSSE(ctx.organizationId, "task-deleted", { taskId: params.id, clientId: task.clientId });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
