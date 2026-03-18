import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

const subItemInclude = {
  assignee: { select: { id: true, name: true, avatar: true } },
  reviewer: { select: { id: true, name: true, avatar: true } },
};

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const subItems = await prisma.subItem.findMany({
    where: { taskId: params.id },
    include: subItemInclude,
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json(subItems);
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const role = (session.user as any).role;
  if (role !== "ADMIN" && role !== "DIRECTOR" && role !== "COLLABORATOR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const count = await prisma.subItem.count({ where: { taskId: params.id } });

  const subItem = await prisma.subItem.create({
    data: {
      taskId: params.id,
      name: body.name || "Novo subitem",
      assigneeId: body.assigneeId || null,
      reviewerId: body.reviewerId || null,
      status: body.status || "PENDING",
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      sortOrder: body.sortOrder ?? count,
    },
    include: subItemInclude,
  });
  return NextResponse.json(subItem, { status: 201 });
}
