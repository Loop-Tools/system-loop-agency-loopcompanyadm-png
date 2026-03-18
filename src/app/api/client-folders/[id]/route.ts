import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, color, clientIds } = await req.json();

  const folder = await prisma.clientFolder.update({
    where: { id: params.id },
    data: {
      ...(name && { name: name.trim() }),
      ...(color && { color }),
      ...(clientIds !== undefined && {
        clients: {
          set: clientIds.map((id: string) => ({ id })),
        },
      }),
    },
    include: { clients: { where: { role: "CLIENT" }, select: { id: true, name: true } } },
  });

  return NextResponse.json(folder);
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Remove folder from clients before deleting
  await prisma.user.updateMany({ where: { folderId: params.id }, data: { folderId: null } });
  await prisma.clientFolder.delete({ where: { id: params.id } });

  return NextResponse.json({ ok: true });
}
