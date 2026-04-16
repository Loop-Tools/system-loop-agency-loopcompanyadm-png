import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { taskInclude, taskIncludeLight } from "@/lib/taskInclude";
import { isAdminLevel } from "@/lib/roles";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { role, userId, db } = ctx;
    const clientId = req.nextUrl.searchParams.get("clientId");
    const mine = req.nextUrl.searchParams.get("mine") === "true";

    let tasks;
    if (isAdminLevel(role) && !mine) {
      tasks = await db.task.findMany({
        where: clientId ? { clientId } : undefined,
        include: taskIncludeLight,
        orderBy: [{ groupId: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      });
    } else if (role === "COLLABORATOR" || (isAdminLevel(role) && mine)) {
      tasks = await db.task.findMany({
        where: {
          OR: [
            { collaboratorId: userId },
            { assignees: { some: { userId } } },
            { reviewers: { some: { userId } } },
          ],
          ...(clientId ? { clientId } : {}),
        },
        include: taskIncludeLight,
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
    const ctx = await getTenantContext();
    if (!ctx || !isAdminLevel(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      clientId, collaboratorId, reviewerId, reviewerIds, contentId, groupId,
      title, type, status, startDate, endDate, notes, address,
      videoCount, briefFile, contentFile, contentUrl, sortOrder,
    } = body;

    if (!clientId || !title) {
      return NextResponse.json({ error: "clientId e title obrigatórios" }, { status: 400 });
    }

    // Accept reviewerIds (array) or legacy reviewerId (single) for backwards compat
    const reviewerUserIds: string[] = Array.isArray(reviewerIds)
      ? Array.from(new Set(reviewerIds.filter(Boolean)))
      : reviewerId
        ? [reviewerId]
        : [];

    const task = await ctx.db.task.create({
      data: {
        clientId,
        collaboratorId: collaboratorId || null,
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
        organizationId: ctx.organizationId,
        reviewers: reviewerUserIds.length > 0
          ? { create: reviewerUserIds.map(userId => ({ userId, organizationId: ctx.organizationId })) }
          : undefined,
      },
      include: taskInclude,
    });

    return NextResponse.json(task, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
