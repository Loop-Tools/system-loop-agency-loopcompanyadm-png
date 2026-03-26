// Set date on AWAITING_DATE content and advance to CLIENT_REVIEW
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyClientReview } from "@/lib/notify";
import { validateOrigin } from "@/lib/csrf";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!validateOrigin(req)) {
      return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
    }
    const session = await auth();
    const role = (session?.user as any)?.role;
    if (!session?.user || (role !== "ADMIN" && role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { date, scheduledAt } = await req.json();
    if (!date) {
      return NextResponse.json({ error: "Data é obrigatória" }, { status: 400 });
    }

    const content = await prisma.content.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (content.status !== "AWAITING_DATE") {
      return NextResponse.json({ error: "Conteúdo não está no status 'Definir data'" }, { status: 400 });
    }

    const updated = await prisma.content.update({
      where: { id: params.id },
      data: {
        date: new Date(date),
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        status: "CLIENT_REVIEW",
      },
    });

    // Notify client now that the content has a date and is ready for review
    try {
      await notifyClientReview({
        contentId: content.id,
        contentTitle: content.title,
        client: { id: content.user.id, name: content.user.name, email: content.user.email },
      });
    } catch (e) { console.error("notify client review error:", e); }

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
