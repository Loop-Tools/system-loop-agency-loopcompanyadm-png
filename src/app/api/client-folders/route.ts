import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";

export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const folders = await ctx.db.clientFolder.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      clients: {
        where: { role: "CLIENT" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      },
    },
  });

  return NextResponse.json(folders);
}

export async function POST(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, color } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Nome obrigatório" }, { status: 400 });

  const count = await ctx.db.clientFolder.count();
  const folder = await ctx.db.clientFolder.create({
    data: { name: name.trim(), color: color || "#579BFC", sortOrder: count, organizationId: ctx.organizationId },
    include: { clients: { where: { role: "CLIENT" }, select: { id: true, name: true } } },
  });

  return NextResponse.json(folder, { status: 201 });
}
