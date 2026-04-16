import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { processMentions } from "@/lib/mentions";
import { emitSSE } from "@/lib/sse";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const comments = await ctx.db.comment.findMany({
    where: { contentId: params.id },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(comments);
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (!body.text?.trim() && !body.attachmentUrl) {
    return NextResponse.json({ error: "Comment text or attachment required" }, { status: 400 });
  }

  const comment = await ctx.db.comment.create({
    data: {
      text: body.text || "",
      contentId: params.id,
      userId: ctx.userId,
      attachmentUrl: body.attachmentUrl || null,
      attachmentType: body.attachmentType || null,
      organizationId: ctx.organizationId,
    },
    include: {
      user: { select: { id: true, name: true } },
    },
  });

  // Process @mentions (fire-and-forget)
  if (body.text?.trim()) {
    processMentions({
      text: body.text,
      mentionerId: ctx.userId,
      mentionerName: ctx.session.user.name || "Alguém",
      contentId: params.id,
      organizationId: ctx.organizationId,
    }).catch(() => {});
  }

  emitSSE(ctx.organizationId, "content-comment", { contentId: params.id });

  return NextResponse.json(comment, { status: 201 });
}
