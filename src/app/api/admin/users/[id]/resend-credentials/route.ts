import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isAdminOnly } from "@/lib/roles";
import { sendWelcomeEmail } from "@/lib/email";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminOnly(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { email, resetPassword } = body;

  const user = await ctx.db.user.findUnique({ where: { id: params.id } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // If email changed, validate uniqueness
  const newEmail = email && email !== user.email ? email : user.email;
  if (newEmail !== user.email) {
    const exists = await ctx.db.user.findFirst({ where: { email: newEmail } });
    if (exists) return NextResponse.json({ error: "Este email já está em uso" }, { status: 400 });
  }

  // Generate new password or keep existing
  const newPassword = resetPassword
    ? Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-4).toUpperCase()
    : null;

  // Update user in DB
  await ctx.db.user.update({
    where: { id: params.id },
    data: {
      email: newEmail,
      ...(newPassword && { password: await bcrypt.hash(newPassword, 10) }),
    },
  });

  // Send welcome email with credentials
  const role = user.role === "COLLABORATOR" ? "COLLABORATOR" : "CLIENT";
  await sendWelcomeEmail({
    name: user.name,
    email: newEmail,
    password: newPassword || "(sua senha atual)",
    role,
  });

  return NextResponse.json({
    success: true,
    email: newEmail,
    passwordReset: !!newPassword,
  });
}
