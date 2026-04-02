import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import bcrypt from "bcryptjs";
import { isAdminLevel, isAdminOnly } from "@/lib/roles";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { name, email, phone, newPassword, role: newRole } = body;

  // DIRECTOR cannot change passwords or roles — internal settings are ADMIN-only
  if (newPassword && !isAdminOnly(ctx.role)) {
    return NextResponse.json({ error: "Apenas o Admin pode alterar passwords" }, { status: 403 });
  }

  if (newRole && !isAdminOnly(ctx.role)) {
    return NextResponse.json({ error: "Apenas o Admin pode alterar funções" }, { status: 403 });
  }

  const validRoles = ["ADMIN", "DIRECTOR", "COLLABORATOR", "CLIENT"];
  if (newRole && !validRoles.includes(newRole)) {
    return NextResponse.json({ error: "Função inválida" }, { status: 400 });
  }

  const user = await ctx.db.user.findUnique({ where: { id: params.id } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (email && email !== user.email) {
    const exists = await ctx.db.user.findFirst({ where: { email } });
    if (exists) return NextResponse.json({ error: "Este email já está em uso" }, { status: 400 });
  }

  try {
    const updated = await ctx.db.user.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(phone !== undefined && { phone: phone || null }),
        ...(newPassword && isAdminOnly(ctx.role) && { password: await bcrypt.hash(newPassword, 10) }),
        ...(newRole && isAdminOnly(ctx.role) && { role: newRole }),
      },
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true, _count: { select: { contents: true } } },
    });
    return NextResponse.json(updated);
  } catch (e: any) {
    // Fallback if phone column doesn't exist yet (pre-migration)
    if (e.message?.includes("phone")) {
      const updated = await ctx.db.user.update({
        where: { id: params.id },
        data: {
          ...(name && { name }),
          ...(email && { email }),
          ...(newPassword && isAdminOnly(ctx.role) && { password: await bcrypt.hash(newPassword, 10) }),
          ...(newRole && isAdminOnly(ctx.role) && { role: newRole }),
        },
        select: { id: true, name: true, email: true, role: true, createdAt: true, _count: { select: { contents: true } } },
      });
      return NextResponse.json(updated);
    }
    throw e;
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  // Only ADMIN can delete users
  if (!ctx || !isAdminOnly(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ctx.db.user.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
