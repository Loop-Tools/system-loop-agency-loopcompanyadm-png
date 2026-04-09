import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getTenantContext } from "@/lib/tenant";
import {
  exchangeCodeForTokens,
  getAccountEmail,
  getOAuth2Client,
  saveTenantDriveConnection,
} from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

function driveRedirect(path: string) {
  const base = process.env.NEXTAUTH_URL || "http://localhost:3000";
  return NextResponse.redirect(new URL(path, base));
}

/**
 * GET /api/auth/google/callback?code=...&state=...
 * Google redirects the user back here after consent.
 * We verify the state cookie, exchange the code for tokens, and save the
 * refresh token on the current tenant (encrypted).
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return driveRedirect("/login");
    if (ctx.role !== "ADMIN") {
      return driveRedirect("/dashboard/drive?error=forbidden");
    }

    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const errorParam = url.searchParams.get("error");

    if (errorParam) {
      return driveRedirect(`/dashboard/drive?error=${encodeURIComponent(errorParam)}`);
    }
    if (!code || !state) {
      return driveRedirect("/dashboard/drive?error=missing_code");
    }

    const expectedState = cookies().get("drive_oauth_state")?.value;
    cookies().delete("drive_oauth_state");
    if (!expectedState || expectedState !== state) {
      return driveRedirect("/dashboard/drive?error=bad_state");
    }

    const tokens = await exchangeCodeForTokens(code);
    if (!tokens.refresh_token) {
      // Google only returns refresh_token on first consent. We set prompt=consent
      // to force it every time — if we got none, something went wrong.
      return driveRedirect("/dashboard/drive?error=no_refresh_token");
    }

    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials(tokens);
    const email = await getAccountEmail(oauth2Client);

    await saveTenantDriveConnection(ctx.tenantId, ctx.userId, tokens.refresh_token, email);

    return driveRedirect("/dashboard/drive?connected=true");
  } catch (error) {
    console.error("Google Drive callback error:", error);
    const msg = error instanceof Error ? error.message : String(error);
    // TODO: remove this detailed error once the Drive integration is verified in prod.
    return driveRedirect(`/dashboard/drive?error=auth_failed&detail=${encodeURIComponent(msg.slice(0, 200))}`);
  }
}
