import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import bcrypt from "bcryptjs";

export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await ctx.db.user.findUnique({
    where: { id: ctx.userId },
    select: { id: true, name: true, email: true, role: true, avatar: true, createdAt: true },
  });

  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(user);
}

export async function PUT(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, email, avatar, currentPassword, newPassword } = body;

  const user = await ctx.db.user.findUnique({ where: { id: ctx.userId } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Password change
  let passwordHash: string | undefined;
  if (newPassword) {
    if (!currentPassword) return NextResponse.json({ error: "Senha atual obrigatória" }, { status: 400 });
    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) return NextResponse.json({ error: "Senha atual incorreta" }, { status: 400 });
    passwordHash = await bcrypt.hash(newPassword, 10);
  }

  // Email uniqueness check
  if (email && email !== user.email) {
    const exists = await ctx.db.user.findFirst({ where: { email } });
    if (exists) return NextResponse.json({ error: "Este email já está em uso" }, { status: 400 });
  }

  const updated = await ctx.db.user.update({
    where: { id: ctx.userId },
    data: {
      ...(name && { name }),
      ...(email && { email }),
      ...(avatar !== undefined && { avatar }),
      ...(passwordHash && { password: passwordHash }),
    },
    select: { id: true, name: true, email: true, role: true, avatar: true },
  });

  return NextResponse.json(updated);
}
