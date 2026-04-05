import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !["ADMIN", "DIRECTOR"].includes(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { label, bg, text, value } = await req.json();

    const data: any = {};
    if (label !== undefined) data.label = label;
    if (bg !== undefined) data.bg = bg;
    if (text !== undefined) data.text = text;
    if (value !== undefined) data.value = value.toUpperCase().replace(/\s+/g, "_");

    const updated = await ctx.db.taskStatusConfig.update({
      where: { id },
      data,
    });
    return NextResponse.json(updated);
  } catch (e: any) {
    if (e?.code === "P2002") {
      return NextResponse.json({ error: "Já existe um status com esse valor" }, { status: 409 });
    }
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !["ADMIN", "DIRECTOR"].includes(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await ctx.db.taskStatusConfig.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
