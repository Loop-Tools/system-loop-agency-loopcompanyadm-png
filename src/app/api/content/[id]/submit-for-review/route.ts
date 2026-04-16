// Collaborator submits content for admin review (or directly to client if re-submitting after client rejection)
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { notifyAdminReview } from "@/lib/notify";
import { emitSSE } from "@/lib/sse";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (ctx.role !== "COLLABORATOR" && ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const content = await ctx.db.content.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        tasks: {
          include: {
            reviewers: { include: { user: { select: { id: true, name: true } } } },
          },
        },
      },
    });
    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // If re-submitting after CLIENT_REJECTED → go directly to CLIENT_REVIEW (skip admin review)
    const wasClientRejected = content.status === "CLIENT_REJECTED";
    const newStatus = wasClientRejected ? "CLIENT_REVIEW" : "ADMIN_REVIEW";

    const updated = await ctx.db.content.update({
      where: { id: params.id },
      data: { status: newStatus, adminFeedback: null },
    });

    // Fire side-effects (emails, notifications, task updates) without blocking the response
    const collaboratorName = ctx.session.user.name || "Colaborador";
    const sideEffects = async () => {
      try {
        if (wasClientRejected) {
          // Client notification is now manual — admin sends via "Notificar cliente"
          await Promise.all(
            ((content as any).tasks ?? []).map((task: any) =>
              ctx.db.task.update({ where: { id: task.id }, data: { status: "IN_APPROVAL" } })
            ),
          );
        } else {
          const admins = await ctx.db.user.findMany({ where: { role: { in: ["ADMIN", "DIRECTOR"] } }, select: { id: true, email: true } });
          const tasks = (content as any).tasks ?? [];

          await Promise.all([
            notifyAdminReview({
              contentId: content.id,
              contentTitle: content.title,
              collaboratorName,
              admins,
              organizationId: ctx.organizationId,
            }),
            ...tasks.map((task: any) =>
              ctx.db.task.update({ where: { id: task.id }, data: { status: "IN_APPROVAL" } })
            ),
            ...tasks.flatMap((task: any) =>
              (task.reviewers ?? []).map((r: any) =>
                ctx.db.notification.create({
                  data: {
                    userId: r.userId ?? r.user?.id,
                    type: "TASK_APPROVAL",
                    title: "Tarefa enviada para aprovação",
                    message: `A tarefa "${task.title}" foi enviada para a tua aprovação por ${collaboratorName}.`,
                    taskId: task.id,
                    contentId: content.id,
                    link: `/dashboard/operational?clientId=${task.clientId}`,
                    organizationId: ctx.organizationId,
                  },
                })
              )
            ),
          ]);
        }
      } catch (e) { console.error("submit-for-review side-effects error:", e); }
    };

    // Don't await — let side-effects run in the background
    sideEffects();

    emitSSE(ctx.organizationId, "content-updated", { contentId: params.id, status: newStatus });
    emitSSE(ctx.organizationId, "task-updated", { contentId: params.id });

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
