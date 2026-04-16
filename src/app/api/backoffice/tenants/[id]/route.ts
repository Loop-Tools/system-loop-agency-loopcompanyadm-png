import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/superadmin";

// Get tenant details
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: params.id },
    include: {
      users: {
        select: { id: true, name: true, email: true, role: true, createdAt: true, emailVerified: true },
        orderBy: { createdAt: "asc" },
      },
      _count: { select: { contents: true, notifications: true } },
    },
  });

  if (!tenant) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(tenant);
}

// Update tenant (plan, limits, etc.)
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const allowedFields = ["plan", "planExpiresAt", "maxUsers", "maxContents", "maxStorageMb", "name"];
  const data: Record<string, any> = {};

  for (const key of allowedFields) {
    if (body[key] !== undefined) {
      if (key === "planExpiresAt" && body[key]) {
        data[key] = new Date(body[key]);
      } else {
        data[key] = body[key];
      }
    }
  }

  const updated = await prisma.tenant.update({
    where: { id: params.id },
    data,
  });

  return NextResponse.json(updated);
}

// Delete tenant
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Delete all related data first
  await prisma.$transaction([
    prisma.comment.deleteMany({ where: { content: { organizationId: params.id } } }),
    prisma.notification.deleteMany({ where: { organizationId: params.id } }),
    prisma.content.deleteMany({ where: { organizationId: params.id } }),
    prisma.task.deleteMany({ where: { organizationId: params.id } }),
    prisma.user.deleteMany({ where: { organizationId: params.id } }),
    prisma.tenant.delete({ where: { id: params.id } }),
  ]);

  return NextResponse.json({ deleted: true });
}
