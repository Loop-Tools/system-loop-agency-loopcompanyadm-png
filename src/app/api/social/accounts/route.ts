// List social accounts (optionally filtered by clientId)
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clientId = req.nextUrl.searchParams.get("clientId");

  try {
    const accounts = await ctx.db.socialAccount.findMany({
      where: {
        ...(clientId && { clientId }),
        active: true,
      },
      select: {
        id: true,
        platform: true,
        accountName: true,
        accountAvatar: true,
        platformUserId: true,
        tokenExpiresAt: true,
        active: true,
        createdAt: true,
        client: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(accounts);
  } catch {
    // Table may not exist yet (pre-migration)
    return NextResponse.json([]);
  }
}
