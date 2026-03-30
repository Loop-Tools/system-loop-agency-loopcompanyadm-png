import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { processMentions } from "@/lib/mentions";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const comments = await prisma.taskComment.findMany({
    where: { taskId: params.id },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(comments);
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role;
  if (role !== "ADMIN" && role !== "DIRECTOR" && role !== "COLLABORATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { text, attachmentUrl, attachmentType } = body;
  if (!text?.trim() && !attachmentUrl) return NextResponse.json({ error: "Texto ou anexo obrigatório" }, { status: 400 });

  const task = await prisma.task.findUnique({ where: { id: params.id } });
  if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (role === "COLLABORATOR" && task.collaboratorId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const comment = await prisma.taskComment.create({
    data: {
      taskId: params.id, userId: session.user.id!, text: text || "",
      attachmentUrl: attachmentUrl || null, attachmentType: attachmentType || null,
    },
    include: { user: { select: { id: true, name: true } } },
  });

  // FIX 8: Log comment activity
  await prisma.taskActivityLog.create({
    data: {
      taskId: task.id,
      userId: session.user.id!,
      action: "comment_added",
      details: `Comentário adicionado`,
    },
  });

  // Process @mentions (fire-and-forget)
  if (text?.trim()) {
    processMentions({
      text,
      mentionerId: session.user.id!,
      mentionerName: session.user.name || "Alguém",
      taskId: params.id,
    }).catch(() => {});
  }

  return NextResponse.json(comment, { status: 201 });
}
