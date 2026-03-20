// Collaborator submits content for admin review
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyAdminReview } from "@/lib/notify";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const role = (session.user as any).role;
    if (role !== "COLLABORATOR" && role !== "ADMIN" && role !== "DIRECTOR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const content = await prisma.content.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        tasks: {
          include: {
            reviewer: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Update content status to ADMIN_REVIEW
    const updated = await prisma.content.update({
      where: { id: params.id },
      data: { status: "ADMIN_REVIEW", adminFeedback: null },
    });

    // FIX 9: Update linked tasks to IN_APPROVAL and notify reviewers — awaited (not fire-and-forget)
    try {
      // Notify admins about content review
      const admins = await prisma.user.findMany({ where: { role: { in: ["ADMIN", "DIRECTOR"] } }, select: { id: true, email: true } });
      await notifyAdminReview({
        contentId: content.id,
        contentTitle: content.title,
        collaboratorName: (session.user as any).name || "Colaborador",
        admins,
      });

      // For each linked task: change status and notify reviewer
      for (const task of (content as any).tasks ?? []) {
        await prisma.task.update({
          where: { id: task.id },
          data: { status: "IN_APPROVAL" },
        });

        if (task.reviewerId) {
          await prisma.notification.create({
            data: {
              userId: task.reviewerId,
              type: "TASK_APPROVAL",
              title: "Tarefa enviada para aprovação",
              message: `A tarefa "${task.title}" foi enviada para a tua aprovação por ${(session.user as any).name || "um colaborador"}.`,
              taskId: task.id,
              contentId: content.id,
              link: `/dashboard/operational?clientId=${task.clientId}`,
            },
          });
        }
      }
    } catch (e) { console.error("submit-for-review side-effects error:", e); }

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
