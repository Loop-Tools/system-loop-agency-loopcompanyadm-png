import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";

export async function GET() {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const folders = await prisma.clientFolder.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      clients: {
        where: { role: "CLIENT" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      },
    },
  });

  return NextResponse.json(folders);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, color } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Nome obrigatório" }, { status: 400 });

  const count = await prisma.clientFolder.count();
  const folder = await prisma.clientFolder.create({
    data: { name: name.trim(), color: color || "#579BFC", sortOrder: count },
    include: { clients: { where: { role: "CLIENT" }, select: { id: true, name: true } } },
  });

  return NextResponse.json(folder, { status: 201 });
}
