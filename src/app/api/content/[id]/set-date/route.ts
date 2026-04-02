import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { notifyClientReview } from "@/lib/notify";
import { validateOrigin } from "@/lib/csrf";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!validateOrigin(req)) {
      return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
    }
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { date, scheduledAt } = await req.json();
    if (!date) {
      return NextResponse.json({ error: "Data é obrigatória" }, { status: 400 });
    }

    const content = await ctx.db.content.findUnique({
      where: { id: params.id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (content.status !== "AWAITING_DATE") {
      return NextResponse.json({ error: "Conteúdo não está no status 'Definir data'" }, { status: 400 });
    }

    const updated = await ctx.db.content.update({
      where: { id: params.id },
      data: {
        date: new Date(date),
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        status: "CLIENT_REVIEW",
      },
    });

    try {
      await notifyClientReview({
        contentId: content.id,
        contentTitle: content.title,
        client: { id: content.user.id, name: content.user.name, email: content.user.email },
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        date: new Date(date),
        tenantId: ctx.tenantId,
      });
    } catch (e) { console.error("notify client review error:", e); }

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
