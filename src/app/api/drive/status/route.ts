import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/**
 * GET /api/drive/status
 * Returns whether the tenant has a Drive connected and (for display) which
 * account it is and who connected it.
 */
export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: ctx.organizationId },
    select: {
      googleDriveRefreshToken: true,
      googleDriveAccountEmail: true,
      googleDriveConnectedAt: true,
      googleDriveConnectedBy: true,
      googleDriveRootFolderId: true,
    },
  });

  const connected = !!tenant?.googleDriveRefreshToken;
  let connectedByName: string | null = null;
  if (tenant?.googleDriveConnectedBy) {
    const user = await prisma.user.findUnique({
      where: { id: tenant.googleDriveConnectedBy },
      select: { name: true },
    });
    connectedByName = user?.name || null;
  }

  return NextResponse.json({
    connected,
    accountEmail: tenant?.googleDriveAccountEmail || null,
    connectedAt: tenant?.googleDriveConnectedAt || null,
    connectedByName,
    rootFolderId: tenant?.googleDriveRootFolderId || null,
    canManage: ctx.role === "ADMIN",
  });
}
