import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { hasCrmAccess } from "@/lib/roles";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !hasCrmAccess(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const interaction = await ctx.db.crmInteraction.create({
      data: {
        contactId: params.id,
        userId: ctx.userId,
        type: body.type || "NOTE",
        summary: body.summary,
        details: body.details || null,
        organizationId: ctx.organizationId,
      },
      include: { user: { select: { id: true, name: true, avatar: true } } },
    });

    return NextResponse.json(interaction, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
