import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { hasCrmAccess } from "@/lib/roles";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || !hasCrmAccess(ctx.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contact = await ctx.db.crmContact.findUnique({ where: { id: params.id } });
    if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (contact.stage !== "FECHADO_GANHO") {
      return NextResponse.json({ error: "Só é possível converter contactos com negócio fechado" }, { status: 400 });
    }
    if (contact.convertedUserId) {
      return NextResponse.json({ error: "Este contacto já foi convertido em cliente" }, { status: 400 });
    }
    if (!contact.email) {
      return NextResponse.json({ error: "O contacto precisa de um email para ser convertido" }, { status: 400 });
    }

    const existing = await ctx.db.user.findFirst({ where: { email: contact.email } });
    if (existing) {
      return NextResponse.json({ error: "Já existe um utilizador com este email" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const password = body.password || Math.random().toString(36).slice(-8);
    const hashed = await bcrypt.hash(password, 10);

    const user = await ctx.db.user.create({
      data: {
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        password: hashed,
        role: "CLIENT",
        organizationId: ctx.organizationId,
      },
    });

    await ctx.db.crmContact.update({
      where: { id: params.id },
      data: { convertedUserId: user.id },
    });

    // Send welcome email
    sendWelcomeEmail({
      name: contact.name,
      email: contact.email,
      password,
      role: "CLIENT",
    }).catch(e => console.error("Welcome email error:", e));

    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email }, password });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
