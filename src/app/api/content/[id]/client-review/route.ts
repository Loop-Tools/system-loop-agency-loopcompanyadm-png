// Client approves or rejects content from CLIENT_REVIEW queue
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { notifyClientApproval, notifyClientRejectionUrgent } from "@/lib/notify";
import { validateOrigin } from "@/lib/csrf";
import { emitSSE } from "@/lib/sse";

function calcUrgency(scheduledAt: Date | null): "LOW" | "MEDIUM" | "HIGH" {
  if (!scheduledAt) return "LOW";
  const hoursLeft = (scheduledAt.getTime() - Date.now()) / (1000 * 60 * 60);
  if (hoursLeft <= 24) return "HIGH";
  if (hoursLeft <= 48) return "MEDIUM";
  return "LOW";
}

function calcDeadline(scheduledAt: Date | null): Date | null {
  if (!scheduledAt) return null;
  const d = new Date(scheduledAt);
  d.setDate(d.getDate() - 1);
  return d;
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!validateOrigin(req)) {
      return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
    }
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { action, reason } = await req.json();
    if (!action || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "action deve ser 'approve' ou 'reject'" }, { status: 400 });
    }

    const content = await ctx.db.content.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        collaborator: { select: { id: true, name: true, email: true } },
      },
    });
    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Only the content owner (client) can review
    if (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR" && content.userId !== ctx.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // FIX 7: Client can only approve/reject content in CLIENT_REVIEW status
    if (content.status !== "CLIENT_REVIEW") {
      return NextResponse.json({ error: "Conteúdo não está em revisão do cliente" }, { status: 400 });
    }

    if (action === "approve") {
      const updated = await ctx.db.content.update({
        where: { id: params.id },
        data: { status: "CLIENT_APPROVED" },
      });

      // FIX 9: Notify admin — awaited (not fire-and-forget)
      try {
        const admins = await ctx.db.user.findMany({ where: { role: "ADMIN" }, select: { id: true, email: true } });
        await notifyClientApproval({
          contentId: content.id,
          contentTitle: content.title,
          clientName: content.user.name,
          admins,
          organizationId: ctx.organizationId,
        });
      } catch (e) { console.error("notify client approval error:", e); }

      emitSSE(ctx.organizationId, "content-updated", { contentId: params.id, status: "CLIENT_APPROVED" });
      return NextResponse.json(updated);
    }

    // reject → status = CLIENT_REJECTED
    const urgency = calcUrgency(content.scheduledAt);
    const deadline = calcDeadline(content.scheduledAt);

    const updated = await ctx.db.content.update({
      where: { id: params.id },
      data: { status: "CLIENT_REJECTED", adminFeedback: reason || null },
    });

    // Update linked task status to IN_REVIEW
    try {
      await ctx.db.task.updateMany({
        where: { contentId: content.id },
        data: { status: "IN_REVIEW" },
      });
    } catch (e) { console.error("update task status error:", e); }

    // Notify admins (app notification)
    try {
      const admins = await ctx.db.user.findMany({ where: { role: "ADMIN" }, select: { id: true, email: true } });
      await notifyClientRejectionUrgent({
        contentId: content.id,
        contentTitle: content.title,
        clientName: content.user.name,
        reason: reason || "Motivo não informado",
        urgency,
        deadline,
        scheduledAt: content.scheduledAt,
        recipients: admins,
        organizationId: ctx.organizationId,
      });
    } catch (e) { console.error("notify admin rejection error:", e); }

    // Notify collaborator — find from content OR from linked task
    try {
      let collaborator = content.collaborator;

      // If content has no collaborator, check linked task
      if (!collaborator) {
        const linkedTask = await ctx.db.task.findFirst({
          where: { contentId: content.id, collaboratorId: { not: null } },
          select: { collaborator: { select: { id: true, name: true, email: true } } },
        });
        collaborator = linkedTask?.collaborator ?? null;
      }

      if (collaborator) {
        // App notification
        await ctx.db.notification.create({
          data: {
            userId: collaborator.id,
            type: "REJECTION",
            title: `Conteúdo reprovado pelo cliente`,
            message: `${content.user.name} reprovou "${content.title}". Motivo: ${reason || "Não informado"}`,
            contentId: content.id,
            organizationId: ctx.organizationId,
          },
        });
        emitSSE(ctx.organizationId, "notification", { userId: collaborator.id });

        // Email to collaborator (respect their notifEmail preference)
        const collabPrefs = await ctx.db.user.findUnique({
          where: { id: collaborator.id },
          select: { notifEmail: true },
        });
        if (collabPrefs?.notifEmail ?? true) {
          const { sendCollaboratorRejectionEmail } = await import("@/lib/email");
          await sendCollaboratorRejectionEmail({
            contentTitle: content.title,
            contentId: content.id,
            feedback: `Reprovado pelo cliente ${content.user.name}. Motivo: ${reason || "Não informado"}`,
            collaboratorEmail: collaborator.email,
          });
        }
      }
    } catch (e) { console.error("notify collaborator rejection error:", e); }

    emitSSE(ctx.organizationId, "content-updated", { contentId: params.id, status: "CLIENT_REJECTED" });
    emitSSE(ctx.organizationId, "task-updated", { contentId: params.id });

    return NextResponse.json({ ...updated, urgency, deadline });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
