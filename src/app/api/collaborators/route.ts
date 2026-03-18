import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";

// GET: list all internal team members (COLLABORATOR, DIRECTOR, ADMIN)
export async function GET() {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const collaborators = await prisma.user.findMany({
    where: { role: { in: ["COLLABORATOR", "DIRECTOR"] } },
    select: {
      id: true, name: true, email: true, role: true, createdAt: true,
      collaboratorOf: {
        include: { client: { select: { id: true, name: true } } },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(collaborators);
}

// POST: assign collaborator/director to client
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collaboratorId, clientId } = await req.json();

  const record = await prisma.clientCollaborator.upsert({
    where: { clientId_collaboratorId: { clientId, collaboratorId } },
    update: {},
    create: { clientId, collaboratorId },
  });

  return NextResponse.json(record, { status: 201 });
}

// DELETE: remove assignment from client
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collaboratorId, clientId } = await req.json();

  await prisma.clientCollaborator.deleteMany({
    where: { clientId, collaboratorId },
  });

  return NextResponse.json({ success: true });
}
