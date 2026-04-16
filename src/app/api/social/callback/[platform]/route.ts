// OAuth callback — exchanges code for tokens and saves social account
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getProvider, getOAuthRedirectUri, type Platform } from "@/lib/social";

export async function GET(req: NextRequest, { params }: { params: { platform: string } }) {
  const code = req.nextUrl.searchParams.get("code");
  const stateParam = req.nextUrl.searchParams.get("state");
  const error = req.nextUrl.searchParams.get("error");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";

  if (error) {
    return NextResponse.redirect(`${appUrl}/dashboard/integrations?error=${encodeURIComponent(error)}`);
  }

  if (!code || !stateParam) {
    return NextResponse.redirect(`${appUrl}/dashboard/integrations?error=missing_params`);
  }

  let state: { organizationId: string; userId: string; clientId: string; platform: string };
  try {
    state = JSON.parse(Buffer.from(stateParam, "base64url").toString());
  } catch {
    return NextResponse.redirect(`${appUrl}/dashboard/integrations?error=invalid_state`);
  }

  const platform = params.platform.toUpperCase() as Platform;
  const provider = getProvider(platform);
  const redirectUri = getOAuthRedirectUri(platform);

  try {
    const accountData = await provider.exchangeCode(code, redirectUri);

    // Upsert social account
    await prisma.socialAccount.upsert({
      where: {
        organizationId_platform_platformUserId: {
          organizationId: state.organizationId,
          platform,
          platformUserId: accountData.platformUserId,
        },
      },
      update: {
        clientId: state.clientId,
        accountName: accountData.accountName,
        accountAvatar: accountData.accountAvatar || null,
        accessToken: accountData.accessToken,
        refreshToken: accountData.refreshToken || null,
        tokenExpiresAt: accountData.tokenExpiresAt || null,
        scopes: JSON.stringify(accountData.scopes),
        metadata: JSON.stringify(accountData.metadata || {}),
        active: true,
      },
      create: {
        organizationId: state.organizationId,
        clientId: state.clientId,
        platform,
        platformUserId: accountData.platformUserId,
        platformPageId: accountData.platformPageId || null,
        accountName: accountData.accountName,
        accountAvatar: accountData.accountAvatar || null,
        accessToken: accountData.accessToken,
        refreshToken: accountData.refreshToken || null,
        tokenExpiresAt: accountData.tokenExpiresAt || null,
        scopes: JSON.stringify(accountData.scopes),
        metadata: JSON.stringify(accountData.metadata || {}),
      },
    });

    return NextResponse.redirect(
      `${appUrl}/dashboard/integrations?success=${platform.toLowerCase()}&clientId=${state.clientId}`
    );
  } catch (e: any) {
    console.error(`Social OAuth callback error (${platform}):`, e);
    return NextResponse.redirect(
      `${appUrl}/dashboard/integrations?error=${encodeURIComponent(e.message || "Erro ao conectar")}`
    );
  }
}
