// Collaborator submits content for admin review
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyAdminReview } from "@/lib/notify";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role;
  if (role !== "COLLABORATOR" && role !== "ADMIN" && role !== "DIRECTOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const content = await prisma.content.findUnique({
    where: { id: params.id },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Only collaborator assigned to content or admin can submit
  if (role === "COLLABORATOR" && content.collaboratorId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.content.update({
    where: { id: params.id },
    data: { status: "ADMIN_REVIEW", adminFeedback: null },
  });

  // Notify admins
  (async () => {
    try {
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true, email: true } });
      await notifyAdminReview({
        contentId: content.id,
        contentTitle: content.title,
        collaboratorName: (session.user as any).name || "Colaborador",
        admins,
      });
    } catch (e) { console.error("notify admin review error:", e); }
  })();

  return NextResponse.json(updated);
}
