import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { processMentions } from "@/lib/mentions";
import { emitSSE } from "@/lib/sse";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const comments = await ctx.db.taskComment.findMany({
    where: { taskId: params.id },
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(comments);
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR" && ctx.role !== "COLLABORATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { text, attachmentUrl, attachmentType } = body;
  if (!text?.trim() && !attachmentUrl) return NextResponse.json({ error: "Texto ou anexo obrigatório" }, { status: 400 });

  const task = await ctx.db.task.findUnique({ where: { id: params.id } });
  if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (ctx.role === "COLLABORATOR" && task.collaboratorId !== ctx.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const comment = await ctx.db.taskComment.create({
    data: {
      taskId: params.id, userId: ctx.userId, text: text || "",
      attachmentUrl: attachmentUrl || null, attachmentType: attachmentType || null,
      organizationId: ctx.organizationId,
    },
    include: { user: { select: { id: true, name: true, avatar: true } } },
  });

  // FIX 8: Log comment activity
  await ctx.db.taskActivityLog.create({
    data: {
      taskId: task.id,
      userId: ctx.userId,
      action: "comment_added",
      details: `Comentário adicionado`,
      organizationId: ctx.organizationId,
    },
  });

  // Process @mentions (fire-and-forget)
  if (text?.trim()) {
    processMentions({
      text,
      mentionerId: ctx.userId,
      mentionerName: ctx.session.user.name || "Alguém",
      taskId: params.id,
      organizationId: ctx.organizationId,
    }).catch(() => {});
  }

  emitSSE(ctx.organizationId, "task-comment", { taskId: params.id });

  return NextResponse.json(comment, { status: 201 });
}
