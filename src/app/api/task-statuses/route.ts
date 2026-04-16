import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

const DEFAULT_STATUSES = [
  { value: "PENDING",     label: "Pendente",     bg: "#C4C4C4", text: "#FFFFFF", sortOrder: 0 },
  { value: "IN_PROGRESS", label: "Em Progresso", bg: "#FDAB3D", text: "#FFFFFF", sortOrder: 1 },
  { value: "IN_REVIEW",   label: "Em Revisão",   bg: "#E2445C", text: "#FFFFFF", sortOrder: 2 },
  { value: "IN_APPROVAL", label: "Em Aprovação", bg: "#e67efa", text: "#1a0d2c", sortOrder: 3 },
  { value: "WAITING",     label: "A Aguardar",   bg: "#A25DDC", text: "#FFFFFF", sortOrder: 4 },
  { value: "DONE",        label: "Feito",        bg: "#00C875", text: "#FFFFFF", sortOrder: 5 },
  { value: "FINALIZADO",  label: "Finalizado",   bg: "#0086C0", text: "#FFFFFF", sortOrder: 6 },
  { value: "BLOCKED",     label: "Bloqueado",    bg: "#E2445C", text: "#FFFFFF", sortOrder: 7 },
];

export async function GET(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const clientId = req.nextUrl.searchParams.get("clientId");
    if (!clientId) return NextResponse.json({ error: "clientId obrigatório" }, { status: 400 });

    let statuses = await ctx.db.taskStatusConfig.findMany({
      where: { clientId },
      orderBy: { sortOrder: "asc" },
    });

    // Seed defaults if none exist for this client
    if (statuses.length === 0) {
      await ctx.db.taskStatusConfig.createMany({
        data: DEFAULT_STATUSES.map(s => ({ ...s, clientId, organizationId: ctx.organizationId })),
      });
      statuses = await ctx.db.taskStatusConfig.findMany({
        where: { clientId },
        orderBy: { sortOrder: "asc" },
      });
    }

    return NextResponse.json(statuses);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !["ADMIN", "DIRECTOR"].includes(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { clientId, value, label, bg, text } = await req.json();
    if (!clientId || !value || !label) {
      return NextResponse.json({ error: "clientId, value e label obrigatórios" }, { status: 400 });
    }

    const existing = await ctx.db.taskStatusConfig.count({ where: { clientId } });
    const status = await ctx.db.taskStatusConfig.create({
      data: {
        clientId,
        value: value.toUpperCase().replace(/\s+/g, "_"),
        label,
        bg: bg ?? "#C4C4C4",
        text: text ?? "#FFFFFF",
        sortOrder: existing,
        organizationId: ctx.organizationId,
      },
    });
    return NextResponse.json(status, { status: 201 });
  } catch (e: any) {
    if (e?.code === "P2002") {
      return NextResponse.json({ error: "Já existe um status com esse valor para este cliente" }, { status: 409 });
    }
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
