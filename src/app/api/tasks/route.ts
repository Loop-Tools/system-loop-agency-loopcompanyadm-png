import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { taskInclude } from "@/lib/taskInclude";
import { isAdminLevel } from "@/lib/roles";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const role = (session.user as any).role as string;
    const userId = session.user.id!;
    const clientId = req.nextUrl.searchParams.get("clientId");
    const mine = req.nextUrl.searchParams.get("mine") === "true";

    let tasks;
    if (isAdminLevel(role) && !mine) {
      tasks = await prisma.task.findMany({
        where: clientId ? { clientId } : undefined,
        include: taskInclude,
        orderBy: [{ groupId: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      });
    } else if (role === "COLLABORATOR" || (isAdminLevel(role) && mine)) {
      tasks = await prisma.task.findMany({
        where: {
          OR: [
            { collaboratorId: userId },
            { assignees: { some: { userId } } },
          ],
          ...(clientId ? { clientId } : {}),
        },
        include: taskInclude,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      });
    } else {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(tasks);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || !isAdminLevel((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      clientId, collaboratorId, reviewerId, contentId, groupId,
      title, type, status, startDate, endDate, notes, address,
      videoCount, briefFile, contentFile, contentUrl, sortOrder,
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
        sortOrder: sortOrder ?? 0,
      },
      include: taskInclude,
    });

    return NextResponse.json(task, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
