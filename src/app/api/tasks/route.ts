import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role as string;
  const userId = session.user.id!;

  let tasks;
  if (role === "ADMIN") {
    // Admin sees all tasks
    tasks = await prisma.task.findMany({
      include: {
        client: { select: { id: true, name: true, email: true } },
        collaborator: { select: { id: true, name: true } },
        content: { select: { id: true, title: true, status: true, scheduledAt: true } },
        taskComments: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } else if (role === "COLLABORATOR") {
    // Collaborator sees only their assigned tasks
    tasks = await prisma.task.findMany({
      where: { collaboratorId: userId },
      include: {
        client: { select: { id: true, name: true, email: true } },
        collaborator: { select: { id: true, name: true } },
        content: { select: { id: true, title: true, status: true, scheduledAt: true } },
        taskComments: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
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
  const { clientId, collaboratorId, contentId, title, type, startDate, endDate, notes, address, videoCount, briefFile } = body;

  if (!clientId || !title || !type) {
    return NextResponse.json({ error: "clientId, title e type são obrigatórios" }, { status: 400 });
  }

  const task = await prisma.task.create({
    data: {
      clientId,
      collaboratorId: collaboratorId || null,
      contentId: contentId || null,
      title,
      type,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      notes: notes || null,
      address: address || null,
      videoCount: videoCount ? parseInt(videoCount) : null,
      briefFile: briefFile || null,
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
      collaborator: { select: { id: true, name: true } },
      content: { select: { id: true, title: true, status: true, scheduledAt: true } },
      taskComments: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return NextResponse.json(task, { status: 201 });
}
