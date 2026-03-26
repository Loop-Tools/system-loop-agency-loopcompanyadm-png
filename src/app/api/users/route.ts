import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail } from "@/lib/email";
import { isAdminLevel } from "@/lib/roles";
import { validateOrigin } from "@/lib/csrf";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || !isAdminLevel((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") || "CLIENT";

    const users = await prisma.user.findMany({
      where: { role },
      select: {
        id: true, name: true, email: true, role: true, createdAt: true,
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
    const session = await auth();
    if (!session?.user || !isAdminLevel((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) return NextResponse.json({ error: "Email já cadastrado" }, { status: 400 });

    const hashed = await bcrypt.hash(body.password, 10);
    const allowedRoles = ["COLLABORATOR", "DIRECTOR", "ADMIN", "CLIENT"];
    const role = allowedRoles.includes(body.role) ? body.role : "COLLABORATOR";

    const user = await prisma.user.create({
      data: { name: body.name, email: body.email, password: hashed, role, ...(body.whatsapp && { whatsapp: body.whatsapp }) },
      select: { id: true, name: true, email: true, role: true, whatsapp: true, createdAt: true },
    });

    // Send welcome email (fire-and-forget)
    const emailRole = (role === "ADMIN" || role === "DIRECTOR") ? "COLLABORATOR" : role;
    sendWelcomeEmail({ name: body.name, email: body.email, password: body.password, role: emailRole as "CLIENT" | "COLLABORATOR" }).catch((err) => {
      console.error("[sendWelcomeEmail] Erro ao enviar email:", err?.message || err);
    });

    // Auto-create chat channel for new clients
    if (role === "CLIENT") {
      try {
        const admins = await prisma.user.findMany({
          where: { role: { in: ["ADMIN", "DIRECTOR"] } },
          select: { id: true },
        });
        await prisma.channel.create({
          data: {
            name: body.name,
            type: "client",
            clientId: user.id,
            members: {
              create: [
                { userId: user.id },
                ...admins.map((a: { id: string }) => ({ userId: a.id })),
              ],
            },
          },
        });
      } catch (e) { console.error("Auto-create channel error:", e); }
    }

    return NextResponse.json(user, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
