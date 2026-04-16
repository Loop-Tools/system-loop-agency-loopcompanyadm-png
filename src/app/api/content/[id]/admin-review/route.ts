// Admin approves content for client review, or rejects back to collaborator
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { notifyCollaboratorRejection } from "@/lib/notify";
import { validateOrigin } from "@/lib/csrf";
import { emitSSE } from "@/lib/sse";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!validateOrigin(req)) {
      return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
    }
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { action, feedback } = await req.json();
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

    if (action === "approve") {
      const hasDate = !!(content.date);
      const newStatus = hasDate ? "CLIENT_REVIEW" : "AWAITING_DATE";

      const updated = await ctx.db.content.update({
        where: { id: params.id },
        data: { status: newStatus, adminFeedback: null },
      });

      emitSSE(ctx.organizationId, "content-updated", { contentId: params.id, status: newStatus });

      return NextResponse.json(updated);
    }

    // reject → back to collaborator
    if (!feedback?.trim()) {
      return NextResponse.json({ error: "Feedback obrigatório ao reprovar" }, { status: 400 });
    }

    const updated = await ctx.db.content.update({
      where: { id: params.id },
      data: { status: "ADMIN_REVIEW_REJECTED", adminFeedback: feedback },
    });

    // Notify collaborator — awaited (not fire-and-forget).
    // If the content itself has no collaborator assigned, fall back to the
    // collaborator of the linked task. Same pattern as client-review.
    try {
      let collaborator: { id: string; email: string } | null = content.collaborator
        ? { id: content.collaborator.id, email: content.collaborator.email }
        : null;

      if (!collaborator) {
        const linkedTask = await ctx.db.task.findFirst({
          where: { contentId: content.id, collaboratorId: { not: null } },
          select: { collaborator: { select: { id: true, email: true } } },
        });
        if (linkedTask?.collaborator) {
          collaborator = {
            id: linkedTask.collaborator.id,
            email: linkedTask.collaborator.email,
          };
        }
      }

      if (collaborator) {
        await notifyCollaboratorRejection({
          contentId: content.id,
          contentTitle: content.title,
          feedback,
          collaborator,
          organizationId: ctx.organizationId,
        });
      } else {
        console.warn(
          `admin-review reject: no collaborator found for content ${content.id} ` +
          `(neither on content nor on linked task) — nobody notified`
        );
      }
    } catch (e) { console.error("notify collaborator rejection error:", e); }

    emitSSE(ctx.organizationId, "content-updated", { contentId: params.id, status: "ADMIN_REVIEW_REJECTED" });

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
