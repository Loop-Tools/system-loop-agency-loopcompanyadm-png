// Get insights for a social post or account
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { getProvider, type Platform } from "@/lib/social";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const type = req.nextUrl.searchParams.get("type") || "post"; // "post" or "account"
  const days = parseInt(req.nextUrl.searchParams.get("days") || "30");

  if (type === "account") {
    // Get account insights
    const account = await ctx.db.socialAccount.findUnique({ where: { id: params.id } });
    if (!account) return NextResponse.json({ error: "Account not found" }, { status: 404 });

    const provider = getProvider(account.platform as Platform);

    // Refresh token if needed
    let accessToken = account.accessToken;
    if (account.tokenExpiresAt && account.tokenExpiresAt < new Date() && account.refreshToken) {
      try {
        const refreshed = await provider.refreshToken(account.refreshToken);
        accessToken = refreshed.accessToken;
        await ctx.db.socialAccount.update({
          where: { id: account.id },
          data: {
            accessToken: refreshed.accessToken,
            refreshToken: refreshed.refreshToken || account.refreshToken,
            tokenExpiresAt: refreshed.expiresAt || account.tokenExpiresAt,
          },
        });
      } catch (e: any) {
        return NextResponse.json({ error: `Token expired: ${e.message}` }, { status: 401 });
      }
    }

    try {
      const insights = await provider.getAccountInsights(accessToken, account.platformUserId, days);
      return NextResponse.json(insights);
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 500 });
    }
  }

  // Post insights
  const post = await ctx.db.socialPost.findUnique({
    where: { id: params.id },
    include: { socialAccount: true },
  });
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  if (!post.platformPostId) {
    return NextResponse.json({ error: "Post not yet published" }, { status: 400 });
  }

  const provider = getProvider(post.socialAccount.platform as Platform);
  let accessToken = post.socialAccount.accessToken;

  // Refresh token if needed
  if (post.socialAccount.tokenExpiresAt && post.socialAccount.tokenExpiresAt < new Date() && post.socialAccount.refreshToken) {
    try {
      const refreshed = await provider.refreshToken(post.socialAccount.refreshToken);
      accessToken = refreshed.accessToken;
      await ctx.db.socialAccount.update({
        where: { id: post.socialAccount.id },
        data: {
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken || post.socialAccount.refreshToken,
          tokenExpiresAt: refreshed.expiresAt || post.socialAccount.tokenExpiresAt,
        },
      });
    } catch {}
  }

  try {
    const insights = await provider.getPostInsights(accessToken, post.platformPostId);

    // Update cached insights
    await ctx.db.socialPost.update({
      where: { id: params.id },
      data: {
        impressions: insights.impressions,
        reach: insights.reach,
        likes: insights.likes,
        comments: insights.comments,
        shares: insights.shares,
        saves: insights.saves,
        views: insights.views,
        engagementRate: insights.engagementRate,
        insightsRaw: JSON.stringify(insights.raw),
        insightsUpdatedAt: new Date(),
      },
    });

    return NextResponse.json(insights);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
