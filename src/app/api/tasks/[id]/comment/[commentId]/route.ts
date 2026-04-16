import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { emitSSE } from "@/lib/sse";

export async function DELETE(_req: NextRequest, { params }: { params: { id: string; commentId: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const comment = await ctx.db.taskComment.findUnique({
    where: { id: params.commentId },
    select: { id: true, userId: true, taskId: true },
  });
  if (!comment || comment.taskId !== params.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isOwner = comment.userId === ctx.userId;
  const isAdmin = ctx.role === "ADMIN" || ctx.role === "DIRECTOR";
  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await ctx.db.taskComment.delete({ where: { id: params.commentId } });

  emitSSE(ctx.organizationId, "task-comment", { taskId: params.id });

  return NextResponse.json({ success: true });
}
