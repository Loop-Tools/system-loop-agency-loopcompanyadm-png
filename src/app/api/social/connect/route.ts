// Start OAuth flow — redirects user to platform authorization page
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";
import { getProvider, getOAuthRedirectUri, type Platform } from "@/lib/social";
import crypto from "crypto";

export async function GET(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const platform = req.nextUrl.searchParams.get("platform")?.toUpperCase() as Platform;
  const clientId = req.nextUrl.searchParams.get("clientId");

  if (!platform || !clientId) {
    return NextResponse.json({ error: "platform and clientId required" }, { status: 400 });
  }

  const provider = getProvider(platform);
  const redirectUri = getOAuthRedirectUri(platform);

  // State contains tenant info for the callback to restore context
  const state = Buffer.from(JSON.stringify({
    organizationId: ctx.organizationId,
    userId: ctx.userId,
    clientId,
    platform,
    nonce: crypto.randomBytes(16).toString("hex"),
  })).toString("base64url");

  const authUrl = provider.getAuthUrl(redirectUri, state);

  return NextResponse.redirect(authUrl);
}
