import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

const subItemInclude = {
  assignee: { select: { id: true, name: true, avatar: true } },
  reviewer: { select: { id: true, name: true, avatar: true } },
};

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const role = (session.user as any).role;
    if (role !== "ADMIN" && role !== "DIRECTOR" && role !== "COLLABORATOR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const subItem = await prisma.subItem.findUnique({ where: { id: params.id } });
    if (!subItem) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const updated = await prisma.subItem.update({
      where: { id: params.id },
      data: {
        name: body.name ?? subItem.name,
        assigneeId: body.assigneeId !== undefined ? (body.assigneeId || null) : subItem.assigneeId,
        reviewerId: body.reviewerId !== undefined ? (body.reviewerId || null) : subItem.reviewerId,
        status: body.status ?? subItem.status,
        dueDate: body.dueDate !== undefined ? (body.dueDate ? new Date(body.dueDate) : null) : subItem.dueDate,
        sortOrder: body.sortOrder ?? subItem.sortOrder,
      },
      include: subItemInclude,
    });
    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const role = (session.user as any).role;
    if (role !== "ADMIN" && role !== "DIRECTOR" && role !== "COLLABORATOR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await prisma.subItem.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
