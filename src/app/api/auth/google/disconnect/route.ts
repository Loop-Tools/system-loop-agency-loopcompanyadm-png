import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { clearTenantDriveConnection } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/google/disconnect
 * Only ADMIN can disconnect the Drive from the tenant.
 */
export async function POST() {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (ctx.role !== "ADMIN") {
    return NextResponse.json({ error: "Apenas ADMIN pode desconectar o Drive" }, { status: 403 });
  }

  await clearTenantDriveConnection(ctx.organizationId);
  return NextResponse.json({ success: true });
}
