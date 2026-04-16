import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/db";

export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: ctx.organizationId },
    select: {
      id: true, name: true, slug: true, logoUrl: true,
      primaryColor: true, darkBg: true,
      plan: true, planExpiresAt: true,
      stripeSubscriptionId: true, stripeCustomerId: true,
      maxUsers: true, maxContents: true, maxStorageMb: true,
    },
  });

  if (!tenant) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [userCount, contentCount] = await Promise.all([
    prisma.user.count({ where: { organizationId: ctx.organizationId } }),
    prisma.content.count({ where: { organizationId: ctx.organizationId } }),
  ]);

  return NextResponse.json({ ...tenant, currentUsers: userCount, currentContents: contentCount });
}

export async function PUT(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR") {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }

  const body = await req.json();
  const { name, logoUrl, primaryColor, darkBg } = body;

  const updated = await prisma.tenant.update({
    where: { id: ctx.organizationId },
    data: {
      ...(name && { name }),
      ...(logoUrl !== undefined && { logoUrl }),
      ...(primaryColor && { primaryColor }),
      ...(darkBg && { darkBg }),
    },
    select: { id: true, name: true, logoUrl: true, primaryColor: true, darkBg: true },
  });

  return NextResponse.json(updated);
}
