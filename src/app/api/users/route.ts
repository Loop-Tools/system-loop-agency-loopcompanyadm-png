import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail } from "@/lib/email";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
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
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) return NextResponse.json({ error: "Email já cadastrado" }, { status: 400 });

  const hashed = await bcrypt.hash(body.password, 10);
  const role = body.role === "COLLABORATOR" ? "COLLABORATOR" : "CLIENT";

  const user = await prisma.user.create({
    data: { name: body.name, email: body.email, password: hashed, role },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });

  // Send welcome email with credentials (fire-and-forget)
  sendWelcomeEmail({ name: body.name, email: body.email, password: body.password, role }).catch(() => {});

  return NextResponse.json(user, { status: 201 });
}
