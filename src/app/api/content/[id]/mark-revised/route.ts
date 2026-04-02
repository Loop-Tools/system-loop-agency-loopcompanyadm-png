import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { notifyRevised, notifyClientReview } from "@/lib/notify";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR" && ctx.role !== "COLLABORATOR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const content = await ctx.db.content.findUnique({
      where: { id: params.id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (!["REJECTED", "CLIENT_REJECTED", "ADMIN_REVIEW_REJECTED"].includes(content.status)) {
      return NextResponse.json({ error: "Content is not rejected" }, { status: 400 });
    }

    // CLIENT_REJECTED → go directly to CLIENT_REVIEW (skip admin)
    // Other rejections → go to PENDING (normal flow)
    const wasClientRejected = content.status === "CLIENT_REJECTED";
    const newStatus = wasClientRejected ? "CLIENT_REVIEW" : "PENDING";

    await ctx.db.content.update({
      where: { id: params.id },
      data: { status: newStatus },
    });

    if (wasClientRejected) {
      // Notify client directly — content goes back for their review
      await notifyClientReview({
        contentId: content.id,
        contentTitle: content.title,
        client: content.user,
        scheduledAt: content.scheduledAt,
        date: content.date,
        tenantId: ctx.tenantId,
      });
    } else {
      await notifyRevised({
        contentId: content.id,
        contentTitle: content.title,
        client: content.user,
        tenantId: ctx.tenantId,
      });
    }

    return NextResponse.json({ success: true, status: newStatus });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
