// Admin approves content for client review, or rejects back to collaborator
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyClientReview, notifyCollaboratorRejection } from "@/lib/notify";
import { validateOrigin } from "@/lib/csrf";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!validateOrigin(req)) {
      return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
    }
    const session = await auth();
    const roleAR = (session?.user as any)?.role;
    if (!session?.user || (roleAR !== "ADMIN" && roleAR !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { action, feedback } = await req.json();
    if (!action || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "action deve ser 'approve' ou 'reject'" }, { status: 400 });
    }

    const content = await prisma.content.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        collaborator: { select: { id: true, name: true, email: true } },
      },
    });
    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (action === "approve") {
      const hasDate = !!(content.date && content.scheduledAt);
      const newStatus = hasDate ? "CLIENT_REVIEW" : "AWAITING_DATE";

      const updated = await prisma.content.update({
        where: { id: params.id },
        data: { status: newStatus, adminFeedback: null },
      });

      // Only notify client if content has a date defined (goes to CLIENT_REVIEW)
      if (hasDate) {
        try {
          await notifyClientReview({
            contentId: content.id,
            contentTitle: content.title,
            client: { id: content.user.id, name: content.user.name, email: content.user.email },
          });
        } catch (e) { console.error("notify client review error:", e); }
      }

      return NextResponse.json(updated);
    }

    // reject → back to collaborator
    if (!feedback?.trim()) {
      return NextResponse.json({ error: "Feedback obrigatório ao reprovar" }, { status: 400 });
    }

    const updated = await prisma.content.update({
      where: { id: params.id },
      data: { status: "ADMIN_REVIEW_REJECTED", adminFeedback: feedback },
    });

    // FIX 9: Notify collaborator — awaited (not fire-and-forget)
    try {
      if (content.collaborator) {
        await notifyCollaboratorRejection({
          contentId: content.id,
          contentTitle: content.title,
          feedback,
          collaborator: { id: content.collaborator.id, email: content.collaborator.email },
        });
      }
    } catch (e) { console.error("notify collaborator rejection error:", e); }

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
