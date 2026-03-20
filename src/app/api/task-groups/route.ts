import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || !["ADMIN","DIRECTOR"].includes((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const clientId = req.nextUrl.searchParams.get("clientId");
    const groups = await prisma.taskGroup.findMany({
      where: clientId ? { clientId } : undefined,
      orderBy: [{ clientId: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json(groups);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || !["ADMIN","DIRECTOR"].includes((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { clientId, name, color } = await req.json();
    if (!clientId || !name) return NextResponse.json({ error: "clientId e name obrigatórios" }, { status: 400 });

    const existing = await prisma.taskGroup.count({ where: { clientId } });
    const group = await prisma.taskGroup.create({
      data: { clientId, name, color: color ?? "#9D99FF", sortOrder: existing },
    });
    return NextResponse.json(group, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
