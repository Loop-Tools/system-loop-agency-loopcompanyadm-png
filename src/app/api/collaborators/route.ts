import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// GET: list all collaborators with their assigned clients
export async function GET() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const collaborators = await prisma.user.findMany({
    where: { role: "COLLABORATOR" },
    select: {
      id: true, name: true, email: true, createdAt: true,
      collaboratorOf: {
        include: { client: { select: { id: true, name: true } } },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(collaborators);
}

// POST: assign collaborator to client
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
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

// DELETE: remove collaborator from client
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collaboratorId, clientId } = await req.json();

  await prisma.clientCollaborator.deleteMany({
    where: { clientId, collaboratorId },
  });

  return NextResponse.json({ success: true });
}
