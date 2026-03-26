import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id! },
    select: { id: true, name: true, email: true, role: true, avatar: true, createdAt: true, notifyEmail: true, notifyWhatsapp: true, notifyApp: true },
  });

  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(user);
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, email, avatar, currentPassword, newPassword, notifyEmail, notifyWhatsapp, notifyApp } = body;

  const user = await prisma.user.findUnique({ where: { id: session.user.id! } });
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
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return NextResponse.json({ error: "Este email já está em uso" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: session.user.id! },
    data: {
      ...(name && { name }),
      ...(email && { email }),
      ...(avatar !== undefined && { avatar }),
      ...(passwordHash && { password: passwordHash }),
      ...(notifyEmail !== undefined && { notifyEmail }),
      ...(notifyWhatsapp !== undefined && { notifyWhatsapp }),
      ...(notifyApp !== undefined && { notifyApp }),
    },
    select: { id: true, name: true, email: true, role: true, avatar: true, notifyEmail: true, notifyWhatsapp: true, notifyApp: true },
  });

  return NextResponse.json(updated);
}
