import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail } from "@/lib/email";
import { isAdminLevel } from "@/lib/roles";
import { validateOrigin } from "@/lib/csrf";

export async function GET(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !isAdminLevel(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") || "CLIENT";

    const users = await ctx.db.user.findMany({
      where: { role },
      select: {
        id: true, name: true, email: true, phone: true, role: true, createdAt: true,
        clientOf: {
          include: { client: { select: { id: true, name: true } } },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(users);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!validateOrigin(req)) {
      return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
    }
    const ctx = await getTenantContext();
    if (!ctx || !isAdminLevel(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const existing = await ctx.db.user.findFirst({ where: { email: body.email } });
    if (existing) return NextResponse.json({ error: "Email já cadastrado" }, { status: 400 });

    const hashed = await bcrypt.hash(body.password, 10);
    const allowedRoles = ["COLLABORATOR", "DIRECTOR", "ADMIN", "CLIENT", "COMERCIAL"];
    const role = allowedRoles.includes(body.role) ? body.role : "COLLABORATOR";

    let user;
    try {
      user = await ctx.db.user.create({
        data: { name: body.name, email: body.email, password: hashed, role, phone: body.phone || null, organizationId: ctx.organizationId },
        select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
      });
    } catch (phoneErr: any) {
      // Fallback if phone column doesn't exist yet (pre-migration)
      if (phoneErr.message?.includes("phone")) {
        user = await ctx.db.user.create({
          data: { name: body.name, email: body.email, password: hashed, role, organizationId: ctx.organizationId },
          select: { id: true, name: true, email: true, role: true, createdAt: true },
        });
      } else throw phoneErr;
    }

    // Send welcome email (fire-and-forget)
    const emailRole = (role === "ADMIN" || role === "DIRECTOR") ? "COLLABORATOR" : role;
    sendWelcomeEmail({ name: body.name, email: body.email, password: body.password, role: emailRole as "CLIENT" | "COLLABORATOR" }).catch((err) => {
      console.error("[sendWelcomeEmail] Erro ao enviar email:", err?.message || err);
    });

    return NextResponse.json(user, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
