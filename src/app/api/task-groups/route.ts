import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !["ADMIN","DIRECTOR"].includes(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const clientId = req.nextUrl.searchParams.get("clientId");
    const groups = await ctx.db.taskGroup.findMany({
      where: clientId ? { clientId } : undefined,
      orderBy: [{ clientId: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json(groups);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !["ADMIN","DIRECTOR"].includes(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { clientId, name, color } = await req.json();
    if (!clientId || !name) return NextResponse.json({ error: "clientId e name obrigatórios" }, { status: 400 });

    const existing = await ctx.db.taskGroup.count({ where: { clientId } });
    const group = await ctx.db.taskGroup.create({
      data: { clientId, name, color: color ?? "#9D99FF", sortOrder: existing, organizationId: ctx.organizationId },
    });
    return NextResponse.json(group, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
