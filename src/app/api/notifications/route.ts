import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

// GET — list notifications for current user
export async function GET(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const notifications = await ctx.db.notification.findMany({
      where: { userId: ctx.userId },
      include: {
        content: { select: { id: true, title: true, user: { select: { id: true, name: true } } } },
        task: { select: { id: true, title: true, clientId: true, client: { select: { id: true, name: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(notifications);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

// POST — create notification (ADMIN only)
export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const notification = await ctx.db.notification.create({
      data: {
        userId: body.userId,
        type: body.type,
        title: body.title,
        message: body.message,
        link: body.link || null,
        taskId: body.taskId || null,
        organizationId: ctx.organizationId,
      },
    });
    return NextResponse.json(notification, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

// PATCH — mark all as read
export async function PATCH() {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await ctx.db.notification.updateMany({
      where: { userId: ctx.userId, read: false },
      data: { read: true },
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
