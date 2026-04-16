// Publish content to connected social accounts
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";
import { getProvider, type Platform } from "@/lib/social";
import { emitSSE } from "@/lib/sse";

export async function POST(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { contentId, socialAccountIds, scheduledAt } = await req.json();

  if (!contentId || !socialAccountIds?.length) {
    return NextResponse.json({ error: "contentId and socialAccountIds required" }, { status: 400 });
  }

  const content = await ctx.db.content.findUnique({ where: { id: contentId } });
  if (!content) return NextResponse.json({ error: "Content not found" }, { status: 404 });

  // Parse media files
  let mediaUrls: string[] = [];
  try {
    const files = JSON.parse(content.mediaFiles || "[]");
    mediaUrls = files.map((f: any) => f.url || f).filter(Boolean);
  } catch {}
  if (content.mediaUrl && mediaUrls.length === 0) mediaUrls = [content.mediaUrl];

  const caption = content.caption || content.title;
  const results: any[] = [];

  for (const accountId of socialAccountIds) {
    const account = await ctx.db.socialAccount.findUnique({ where: { id: accountId } });
    if (!account || !account.active) {
      results.push({ accountId, error: "Account not found or inactive" });
      continue;
    }

    const provider = getProvider(account.platform as Platform);

    // Check if token needs refresh
    let accessToken = account.accessToken;
    if (account.tokenExpiresAt && account.tokenExpiresAt < new Date() && account.refreshToken) {
      try {
        const refreshed = await provider.refreshToken(account.refreshToken);
        accessToken = refreshed.accessToken;
        await ctx.db.socialAccount.update({
          where: { id: accountId },
          data: {
            accessToken: refreshed.accessToken,
            refreshToken: refreshed.refreshToken || account.refreshToken,
            tokenExpiresAt: refreshed.expiresAt || account.tokenExpiresAt,
          },
        });
      } catch (e: any) {
        results.push({ accountId, platform: account.platform, error: `Token refresh failed: ${e.message}` });
        continue;
      }
    }

    // Determine media type
    const isVideo = mediaUrls.some(u => /\.(mp4|mov|avi|webm)$/i.test(u));
    const isCarousel = mediaUrls.length > 1 && !isVideo;
    const mediaType = isVideo
      ? (account.platform === "YOUTUBE" ? "SHORT" : "REEL")
      : (isCarousel ? "CAROUSEL" : "IMAGE");

    try {
      const result = await provider.publish({
        accessToken,
        platformPageId: account.platformPageId || undefined,
        caption,
        mediaUrls,
        mediaType,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      });

      // Save social post record
      await ctx.db.socialPost.create({
        data: {
          organizationId: ctx.organizationId,
          contentId,
          socialAccountId: accountId,
          platformPostId: result.platformPostId,
          status: result.scheduledAt ? "SCHEDULED" : "PUBLISHED",
          publishedAt: result.publishedAt || null,
          scheduledAt: result.scheduledAt || null,
        },
      });

      results.push({ accountId, platform: account.platform, success: true, postId: result.platformPostId });
    } catch (e: any) {
      // Save failed post
      await ctx.db.socialPost.create({
        data: {
          organizationId: ctx.organizationId,
          contentId,
          socialAccountId: accountId,
          status: "FAILED",
          errorMessage: e.message,
        },
      });
      results.push({ accountId, platform: account.platform, error: e.message });
    }
  }

  emitSSE(ctx.organizationId, "content-updated", { contentId });

  return NextResponse.json({ results });
}
