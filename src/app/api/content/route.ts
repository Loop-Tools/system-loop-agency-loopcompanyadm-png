import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    let where: any = {};

    if (ctx.role === "ADMIN" || ctx.role === "DIRECTOR") {
      if (userId) where.userId = userId;
    } else {
      where.userId = ctx.userId;
    }

    const contents = await ctx.db.content.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        comments: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { date: "asc" },
    });

    return NextResponse.json(contents);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR" && ctx.role !== "COLLABORATOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const targetUser = await ctx.db.user.findUnique({ where: { id: body.userId }, select: { role: true, tenantId: true } });
    if (!targetUser || targetUser.role !== "CLIENT") {
      return NextResponse.json({ error: "userId deve ser um cliente" }, { status: 400 });
    }

    const content = await ctx.db.content.create({
      data: {
        lc: body.lc,
        date: body.date ? new Date(body.date) : null,
        title: body.title,
        pillar: body.pillar,
        type: body.type,
        networks: body.networks || "Instagram",
        brief: body.brief,
        notes: body.notes,
        mediaUrl: body.mediaUrl,
        mediaFiles: body.mediaFiles || "[]",
        caption: body.caption,
        scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
        userId: body.userId,
        collaboratorId: body.collaboratorId || null,
        tenantId: ctx.tenantId,
      },
    });

    return NextResponse.json(content, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
