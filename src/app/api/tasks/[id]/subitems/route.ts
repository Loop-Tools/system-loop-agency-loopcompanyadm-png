import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

const subItemInclude = {
  assignee: { select: { id: true, name: true, avatar: true } },
  reviewer: { select: { id: true, name: true, avatar: true } },
};

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const subItems = await ctx.db.subItem.findMany({
    where: { taskId: params.id },
    include: subItemInclude,
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json(subItems);
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR" && ctx.role !== "COLLABORATOR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const count = await ctx.db.subItem.count({ where: { taskId: params.id } });

  const subItem = await ctx.db.subItem.create({
    data: {
      taskId: params.id,
      name: body.name || "Novo subitem",
      assigneeId: body.assigneeId || null,
      reviewerId: body.reviewerId || null,
      status: body.status || "PENDING",
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      sortOrder: body.sortOrder ?? count,
      organizationId: ctx.organizationId,
    },
    include: subItemInclude,
  });
  return NextResponse.json(subItem, { status: 201 });
}
