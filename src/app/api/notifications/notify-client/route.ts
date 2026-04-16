// Admin manually sends grouped notification to a client about contents ready for review
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { notifyClientBatch } from "@/lib/notify";
import { validateOrigin } from "@/lib/csrf";

export async function POST(req: NextRequest) {
  try {
    if (!validateOrigin(req)) {
      return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
    }
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { contentIds } = await req.json();
    if (!Array.isArray(contentIds) || contentIds.length === 0) {
      return NextResponse.json({ error: "contentIds é obrigatório" }, { status: 400 });
    }

    // Fetch all contents with their owner (client)
    const contents = await ctx.db.content.findMany({
      where: { id: { in: contentIds } },
      select: {
        id: true,
        title: true,
        date: true,
        scheduledAt: true,
        status: true,
        userId: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });

    if (contents.length === 0) {
      return NextResponse.json({ error: "Nenhum conteúdo encontrado" }, { status: 404 });
    }

    // Group contents by client
    const byClient = new Map<string, {
      client: { id: string; name: string; email: string };
      contents: typeof contents;
    }>();

    for (const c of contents) {
      const existing = byClient.get(c.userId);
      if (existing) {
        existing.contents.push(c);
      } else {
        byClient.set(c.userId, { client: c.user, contents: [c] });
      }
    }

    // Send one batch notification per client
    let totalNotified = 0;
    for (const { client, contents: clientContents } of Array.from(byClient.values())) {
      await notifyClientBatch({
        contents: clientContents.map(c => ({
          id: c.id,
          title: c.title,
          date: c.date,
          scheduledAt: c.scheduledAt,
        })),
        client,
        organizationId: ctx.organizationId,
      });
      totalNotified += clientContents.length;
    }

    return NextResponse.json({
      success: true,
      notified: totalNotified,
      clients: byClient.size,
    });
  } catch (e) {
    console.error("notify-client error:", e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
