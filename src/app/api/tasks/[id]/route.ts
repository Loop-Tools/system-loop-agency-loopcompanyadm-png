import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

const include = {
  client: { select: { id: true, name: true, email: true } },
  collaborator: { select: { id: true, name: true } },
  content: { select: { id: true, title: true, status: true, scheduledAt: true } },
  taskComments: {
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" as const },
  },
};

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const task = await prisma.task.findUnique({ where: { id: params.id }, include });
  if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const role = (session.user as any).role;
  if (role !== "ADMIN" && task.collaboratorId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(task);
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role as string;
  const body = await req.json();

  const task = await prisma.task.findUnique({ where: { id: params.id } });
  if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Collaborators can only update status of their own tasks
  if (role === "COLLABORATOR") {
    if (task.collaboratorId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const updated = await prisma.task.update({
      where: { id: params.id },
      data: { status: body.status ?? task.status },
      include,
    });
    return NextResponse.json(updated);
  }

  // Admin can update everything
  if (role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const updated = await prisma.task.update({
    where: { id: params.id },
    data: {
      title: body.title ?? task.title,
      type: body.type ?? task.type,
      status: body.status ?? task.status,
      collaboratorId: body.collaboratorId !== undefined ? (body.collaboratorId || null) : task.collaboratorId,
      contentId: body.contentId !== undefined ? (body.contentId || null) : task.contentId,
      startDate: body.startDate !== undefined ? (body.startDate ? new Date(body.startDate) : null) : task.startDate,
      endDate: body.endDate !== undefined ? (body.endDate ? new Date(body.endDate) : null) : task.endDate,
      notes: body.notes !== undefined ? (body.notes || null) : task.notes,
      address: body.address !== undefined ? (body.address || null) : task.address,
      videoCount: body.videoCount !== undefined ? (body.videoCount ? parseInt(body.videoCount) : null) : task.videoCount,
      briefFile: body.briefFile !== undefined ? (body.briefFile || null) : task.briefFile,
    },
    include,
  });

  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await prisma.task.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
