import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";

// GET: list all internal team members (COLLABORATOR, DIRECTOR, ADMIN)
export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const collaborators = await ctx.db.user.findMany({
    where: { role: { in: ["COLLABORATOR", "DIRECTOR", "COMERCIAL"] } },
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
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collaboratorId, clientId } = await req.json();

  const record = await ctx.db.clientCollaborator.upsert({
    where: { clientId_collaboratorId: { clientId, collaboratorId } },
    update: {},
    create: { clientId, collaboratorId, organizationId: ctx.organizationId },
  });

  return NextResponse.json(record, { status: 201 });
}

// DELETE: remove assignment from client
export async function DELETE(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { collaboratorId, clientId } = await req.json();

  await ctx.db.clientCollaborator.deleteMany({
    where: { clientId, collaboratorId },
  });

  return NextResponse.json({ success: true });
}
