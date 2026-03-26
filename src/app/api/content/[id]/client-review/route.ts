// Client approves or rejects content from CLIENT_REVIEW queue
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyClientApproval, notifyClientRejectionUrgent } from "@/lib/notify";
import { validateOrigin } from "@/lib/csrf";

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
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { action, reason } = await req.json();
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

    // Only the content owner (client) can review
    const role = (session.user as any).role;
    if (role !== "ADMIN" && role !== "DIRECTOR" && content.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // FIX 7: Client can only approve/reject content in CLIENT_REVIEW status
    if (content.status !== "CLIENT_REVIEW") {
      return NextResponse.json({ error: "Conteúdo não está em revisão do cliente" }, { status: 400 });
    }

    if (action === "approve") {
      const updated = await prisma.content.update({
        where: { id: params.id },
        data: { status: "CLIENT_APPROVED" },
      });

      // FIX 9: Notify admin — awaited (not fire-and-forget)
      try {
        const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true, email: true } });
        await notifyClientApproval({
          contentId: content.id,
          contentTitle: content.title,
          clientName: content.user.name,
          admins,
        });
      } catch (e) { console.error("notify client approval error:", e); }

      return NextResponse.json(updated);
    }

    // reject → back to collaborator via admin (status = CLIENT_REJECTED)
    const urgency = calcUrgency(content.scheduledAt);
    const deadline = calcDeadline(content.scheduledAt);

    const updated = await prisma.content.update({
      where: { id: params.id },
      data: { status: "CLIENT_REJECTED", adminFeedback: reason || null },
    });

    // FIX 9: Notify admin + collaborator with urgency — awaited (not fire-and-forget)
    try {
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true, email: true } });
      const recipients = [...admins];
      if (content.collaborator) recipients.push(content.collaborator);

      await notifyClientRejectionUrgent({
        contentId: content.id,
        contentTitle: content.title,
        clientName: content.user.name,
        reason: reason || "Motivo não informado",
        urgency,
        deadline,
        scheduledAt: content.scheduledAt,
        recipients,
      });
    } catch (e) { console.error("notify client rejection error:", e); }

    return NextResponse.json({ ...updated, urgency, deadline });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
