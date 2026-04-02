import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !["ADMIN","DIRECTOR"].includes(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const group = await ctx.db.taskGroup.update({
      where: { id: params.id },
      data: {
        name: body.name ?? undefined,
        color: body.color ?? undefined,
        sortOrder: body.sortOrder ?? undefined,
      },
    });
    return NextResponse.json(group);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !["ADMIN","DIRECTOR"].includes(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const taskCount = await ctx.db.task.count({ where: { groupId: params.id } });
    if (taskCount > 0) {
      return NextResponse.json({ error: "Não é possível apagar um grupo com tarefas" }, { status: 400 });
    }
    await ctx.db.taskGroup.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
