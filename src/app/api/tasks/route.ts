import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

const taskInclude = {
  client: { select: { id: true, name: true, email: true, avatar: true } },
  collaborator: { select: { id: true, name: true, avatar: true } },
  reviewer: { select: { id: true, name: true, avatar: true } },
  content: { select: { id: true, title: true, status: true, scheduledAt: true } },
  group: { select: { id: true, name: true, color: true, sortOrder: true } },
  taskComments: {
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: "asc" as const },
  },
} as const;

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role as string;
  const userId = session.user.id!;

  let tasks;
  if (role === "ADMIN") {
    tasks = await prisma.task.findMany({ include: taskInclude, orderBy: { createdAt: "desc" } });
  } else if (role === "COLLABORATOR") {
    tasks = await prisma.task.findMany({
      where: { collaboratorId: userId },
      include: taskInclude,
      orderBy: { createdAt: "desc" },
    });
  } else {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const {
    clientId, collaboratorId, reviewerId, contentId, groupId,
    title, type, status, startDate, endDate, notes, address,
    videoCount, briefFile, contentFile, contentUrl,
  } = body;

  if (!clientId || !title) {
    return NextResponse.json({ error: "clientId e title obrigatórios" }, { status: 400 });
  }

  const task = await prisma.task.create({
    data: {
      clientId,
      collaboratorId: collaboratorId || null,
      reviewerId: reviewerId || null,
      contentId: contentId || null,
      groupId: groupId || null,
      title,
      type: type || "OUTRO",
      status: status || "PENDING",
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      notes: notes || null,
      address: address || null,
      videoCount: videoCount ? parseInt(videoCount) : null,
      briefFile: briefFile || null,
      contentFile: contentFile || null,
      contentUrl: contentUrl || null,
    },
    include: taskInclude,
  });

  return NextResponse.json(task, { status: 201 });
}
