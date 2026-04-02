import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, color, clientIds } = await req.json();

  const folder = await ctx.db.clientFolder.update({
    where: { id: params.id },
    data: {
      ...(name && { name: name.trim() }),
      ...(color && { color }),
      ...(clientIds !== undefined && {
        clients: {
          set: clientIds.map((id: string) => ({ id })),
        },
      }),
    },
    include: { clients: { where: { role: "CLIENT" }, select: { id: true, name: true } } },
  });

  return NextResponse.json(folder);
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Remove folder from clients before deleting
  await ctx.db.user.updateMany({ where: { folderId: params.id }, data: { folderId: null } });
  await ctx.db.clientFolder.delete({ where: { id: params.id } });

  return NextResponse.json({ ok: true });
}
