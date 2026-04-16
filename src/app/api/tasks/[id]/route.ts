import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { taskInclude } from "@/lib/taskInclude";
import { emitSSE } from "@/lib/sse";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const task = await ctx.db.task.findUnique({ where: { id: params.id }, include: taskInclude });
    if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const isAdmin = ctx.role === "ADMIN" || ctx.role === "DIRECTOR";
    const isAssignee = task.assignees?.some((a: { userId?: string; user?: { id: string } }) => a.userId === ctx.userId || a.user?.id === ctx.userId);
    if (!isAdmin && task.collaboratorId !== ctx.userId && !isAssignee) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json(task);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { role, userId, db } = ctx;
    const body = await req.json();

    const task = await db.task.findUnique({ where: { id: params.id } });
    if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (role === "COLLABORATOR") {
      const isAssignee = await db.taskAssignee.findFirst({
        where: { taskId: params.id, userId },
      });
      if (task.collaboratorId !== userId && !isAssignee) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const oldStatus = task.status;
      const updated = await db.task.update({
        where: { id: params.id },
        data: {
          status: body.status ?? task.status,
          contentId: body.contentId !== undefined ? (body.contentId || null) : task.contentId,
          contentFile: body.contentFile !== undefined ? (body.contentFile || null) : task.contentFile,
          contentUrl: body.contentUrl !== undefined ? (body.contentUrl || null) : task.contentUrl,
        },
        include: taskInclude,
      });
      // Log status change
      if (body.status && body.status !== oldStatus) {
        await db.taskActivityLog.create({
          data: {
            taskId: params.id, userId,
            action: "status_changed",
            details: JSON.stringify({ from: oldStatus, to: body.status }),
            organizationId: ctx.organizationId,
          },
        });
      }
      emitSSE(ctx.organizationId, "task-updated", { taskId: params.id, status: updated.status, clientId: task.clientId });
      return NextResponse.json(updated);
    }

    if (role !== "ADMIN" && role !== "DIRECTOR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const oldStatus = task.status;
    const oldCollaboratorId = task.collaboratorId;

    // Handle multi-assignees
    let newCollaboratorId = body.collaboratorId !== undefined ? (body.collaboratorId || null) : task.collaboratorId;
    if (body.assigneeIds !== undefined) {
      const ids: string[] = Array.from(new Set(body.assigneeIds as string[])); // deduplicate
      await db.taskAssignee.deleteMany({ where: { taskId: params.id } });
      for (const uid of ids) {
        await db.taskAssignee.create({
          data: { taskId: params.id, userId: uid, organizationId: ctx.organizationId },
        });
      }
      newCollaboratorId = ids[0] ?? null;
    }

    // Handle multi-reviewers (accepts reviewerIds array or legacy reviewerId single for backwards compat)
    if (body.reviewerIds !== undefined || body.reviewerId !== undefined) {
      const rawIds: string[] = body.reviewerIds !== undefined
        ? (body.reviewerIds as string[])
        : (body.reviewerId ? [body.reviewerId as string] : []);
      const ids: string[] = Array.from(new Set(rawIds.filter(Boolean)));
      await db.taskReviewer.deleteMany({ where: { taskId: params.id } });
      for (const uid of ids) {
        await db.taskReviewer.create({
          data: { taskId: params.id, userId: uid, organizationId: ctx.organizationId },
        });
      }
    }

    const updated = await db.task.update({
      where: { id: params.id },
      data: {
        title: body.title ?? task.title,
        type: body.type ?? task.type,
        status: body.status ?? task.status,
        groupId: body.groupId !== undefined ? (body.groupId || null) : task.groupId,
        collaboratorId: newCollaboratorId,
        contentId: body.contentId !== undefined ? (body.contentId || null) : task.contentId,
        startDate: body.startDate !== undefined ? (body.startDate ? new Date(body.startDate) : null) : task.startDate,
        endDate: body.endDate !== undefined ? (body.endDate ? new Date(body.endDate) : null) : task.endDate,
        notes: body.notes !== undefined ? (body.notes || null) : task.notes,
        address: body.address !== undefined ? (body.address || null) : task.address,
        videoCount: body.videoCount !== undefined ? (body.videoCount != null ? parseInt(body.videoCount) : null) : task.videoCount,
        briefFile: body.briefFile !== undefined ? (body.briefFile || null) : task.briefFile,
        contentFile: body.contentFile !== undefined ? (body.contentFile || null) : task.contentFile,
        contentUrl: body.contentUrl !== undefined ? (body.contentUrl || null) : task.contentUrl,
        sortOrder: body.sortOrder !== undefined ? body.sortOrder : task.sortOrder,
      },
      include: taskInclude,
    });

    // Log activity
    const logs: any[] = [];
    if (body.status && body.status !== oldStatus) {
      logs.push({ taskId: params.id, userId, action: "status_changed", details: JSON.stringify({ from: oldStatus, to: body.status }), organizationId: ctx.organizationId });
    }
    if (body.collaboratorId !== undefined && body.collaboratorId !== oldCollaboratorId) {
      logs.push({ taskId: params.id, userId, action: "assigned", details: JSON.stringify({ collaboratorId: body.collaboratorId }), organizationId: ctx.organizationId });
    }
    if (logs.length > 0) {
      await db.taskActivityLog.createMany({ data: logs });
    }

    // Run automations (FIX 11: deduplication guard)
    const automations = await db.taskAutomation.findMany({
      where: { clientId: task.clientId, active: true },
    });

    const firedAutomations = new Set<string>();
    let automationFired = false;
    for (const auto of automations) {
      if (firedAutomations.has(auto.id)) continue;
      let triggered = false;
      if (auto.triggerType === "STATUS_CHANGED_TO") {
        triggered = body.status !== undefined && body.status !== oldStatus && body.status === auto.triggerValue;
      } else if (auto.triggerType === "ASSIGNED_TO") {
        triggered = body.collaboratorId !== undefined && body.collaboratorId !== oldCollaboratorId && body.collaboratorId === auto.triggerValue;
      } else if (auto.triggerType === "MOVED_TO_GROUP") {
        triggered = body.groupId !== undefined && body.groupId !== task.groupId && body.groupId === auto.triggerValue;
      }
      if (!triggered) continue;
      firedAutomations.add(auto.id);
      automationFired = true;
      if (auto.actionType === "MOVE_TO_GROUP") {
        await db.task.update({ where: { id: params.id }, data: { groupId: auto.actionValue } });
      } else if (auto.actionType === "CHANGE_STATUS") {
        await db.task.update({ where: { id: params.id }, data: { status: auto.actionValue } });
      } else if (auto.actionType === "ASSIGN_TO") {
        await db.task.update({ where: { id: params.id }, data: { collaboratorId: auto.actionValue } });
      }
    }

    emitSSE(ctx.organizationId, "task-updated", { taskId: params.id, status: updated.status, clientId: task.clientId });

    if (automationFired) {
      const final = await db.task.findUnique({ where: { id: params.id }, include: taskInclude });
      return NextResponse.json(final);
    }

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const task = await ctx.db.task.findUnique({ where: { id: params.id }, select: { clientId: true } });
    if (!task) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await ctx.db.task.update({
      where: { id: params.id },
      data: { deletedAt: new Date(), deletedById: ctx.userId },
    });
    emitSSE(ctx.organizationId, "task-deleted", { taskId: params.id, clientId: task.clientId });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
