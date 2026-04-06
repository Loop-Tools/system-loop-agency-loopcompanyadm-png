// Instagram integration via Meta Graph API
// Docs: https://developers.facebook.com/docs/instagram-api
// Requires: META_APP_ID, META_APP_SECRET env vars

import type { SocialProvider, SocialAccountData, PublishParams, PublishResult, InsightsResult, AccountInsights, TokenRefreshResult } from "./types";

const GRAPH_URL = "https://graph.facebook.com/v21.0";

function env(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing env var: ${key}`);
  return val;
}

export const instagram: SocialProvider = {
  platform: "INSTAGRAM",

  getAuthUrl(redirectUri: string, state: string): string {
    const params = new URLSearchParams({
      client_id: env("META_APP_ID"),
      redirect_uri: redirectUri,
      state,
      scope: [
        "instagram_basic",
        "instagram_content_publish",
        "instagram_manage_insights",
        "pages_show_list",
        "pages_read_engagement",
      ].join(","),
      response_type: "code",
    });
    return `https://www.facebook.com/v21.0/dialog/oauth?${params}`;
  },

  async exchangeCode(code: string, redirectUri: string): Promise<SocialAccountData> {
    // 1. Exchange code for short-lived token
    const tokenRes = await fetch(`${GRAPH_URL}/oauth/access_token?${new URLSearchParams({
      client_id: env("META_APP_ID"),
      client_secret: env("META_APP_SECRET"),
      redirect_uri: redirectUri,
      code,
    })}`);
    if (!tokenRes.ok) throw new Error(`Meta token exchange failed: ${await tokenRes.text()}`);
    const tokenData = await tokenRes.json();

    // 2. Exchange for long-lived token (60 days)
    const longRes = await fetch(`${GRAPH_URL}/oauth/access_token?${new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: env("META_APP_ID"),
      client_secret: env("META_APP_SECRET"),
      fb_exchange_token: tokenData.access_token,
    })}`);
    if (!longRes.ok) throw new Error(`Meta long-lived token failed: ${await longRes.text()}`);
    const longData = await longRes.json();

    // 3. Get Facebook Pages the user manages
    const pagesRes = await fetch(`${GRAPH_URL}/me/accounts?access_token=${longData.access_token}`);
    if (!pagesRes.ok) throw new Error(`Failed to fetch pages: ${await pagesRes.text()}`);
    const pagesData = await pagesRes.json();

    if (!pagesData.data?.length) throw new Error("Nenhuma página do Facebook encontrada. O Instagram Business precisa estar conectado a uma página.");

    // 4. Get Instagram Business Account connected to the page
    const page = pagesData.data[0]; // Use first page
    const pageToken = page.access_token; // Page-specific long-lived token

    const igRes = await fetch(`${GRAPH_URL}/${page.id}?fields=instagram_business_account&access_token=${pageToken}`);
    if (!igRes.ok) throw new Error(`Failed to fetch IG account: ${await igRes.text()}`);
    const igData = await igRes.json();

    if (!igData.instagram_business_account?.id) {
      throw new Error("Nenhuma conta Instagram Business encontrada. Conecte o Instagram à página do Facebook primeiro.");
    }

    const igId = igData.instagram_business_account.id;

    // 5. Get Instagram account info
    const profileRes = await fetch(`${GRAPH_URL}/${igId}?fields=username,name,profile_picture_url,followers_count&access_token=${pageToken}`);
    const profile = await profileRes.json();

    return {
      platformUserId: igId,
      platformPageId: page.id,
      accountName: profile.username ? `@${profile.username}` : profile.name || page.name,
      accountAvatar: profile.profile_picture_url || undefined,
      accessToken: pageToken,
      refreshToken: longData.access_token, // Store the user token for refresh
      tokenExpiresAt: new Date(Date.now() + (longData.expires_in || 5184000) * 1000),
      scopes: ["instagram_basic", "instagram_content_publish", "instagram_manage_insights"],
      metadata: { pageId: page.id, pageName: page.name, igUsername: profile.username },
    };
  },

  async refreshToken(userToken: string): Promise<TokenRefreshResult> {
    // Refresh long-lived token (must be done before it expires)
    const res = await fetch(`${GRAPH_URL}/oauth/access_token?${new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: env("META_APP_ID"),
      client_secret: env("META_APP_SECRET"),
      fb_exchange_token: userToken,
    })}`);
    if (!res.ok) throw new Error(`Token refresh failed: ${await res.text()}`);
    const data = await res.json();

    return {
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 5184000) * 1000),
    };
  },

  async publish(params: PublishParams): Promise<PublishResult> {
    const { accessToken, platformPageId, caption, mediaUrls, mediaType, scheduledAt } = params;

    // Get IG business account ID from page
    const igRes = await fetch(`${GRAPH_URL}/${platformPageId}?fields=instagram_business_account&access_token=${accessToken}`);
    const igData = await igRes.json();
    const igId = igData.instagram_business_account?.id;
    if (!igId) throw new Error("Instagram Business Account não encontrado");

    if (mediaType === "CAROUSEL" && mediaUrls.length > 1) {
      return publishCarousel(accessToken, igId, caption, mediaUrls, scheduledAt);
    }

    if (mediaType === "REEL" || mediaType === "VIDEO") {
      return publishVideo(accessToken, igId, caption, mediaUrls[0], scheduledAt);
    }

    // Single image post
    return publishImage(accessToken, igId, caption, mediaUrls[0], scheduledAt);
  },

  async getPostInsights(accessToken: string, platformPostId: string): Promise<InsightsResult> {
    const metrics = "impressions,reach,likes,comments,shares,saved";
    const res = await fetch(`${GRAPH_URL}/${platformPostId}/insights?metric=${metrics}&access_token=${accessToken}`);
    if (!res.ok) {
      // Fallback to basic fields if insights not available
      const basicRes = await fetch(`${GRAPH_URL}/${platformPostId}?fields=like_count,comments_count&access_token=${accessToken}`);
      const basic = await basicRes.json();
      return {
        impressions: 0, reach: 0,
        likes: basic.like_count || 0,
        comments: basic.comments_count || 0,
        shares: 0, saves: 0, views: 0, engagementRate: 0,
        raw: basic,
      };
    }
    const data = await res.json();
    const m = parseInsightsData(data.data || []);
    return {
      impressions: m.impressions || 0,
      reach: m.reach || 0,
      likes: m.likes || 0,
      comments: m.comments || 0,
      shares: m.shares || 0,
      saves: m.saved || 0,
      views: 0,
      engagementRate: m.reach > 0 ? ((m.likes + m.comments + m.shares + m.saved) / m.reach) * 100 : 0,
      raw: data,
    };
  },

  async getAccountInsights(accessToken: string, platformUserId: string, days = 30): Promise<AccountInsights> {
    const since = Math.floor(Date.now() / 1000) - days * 86400;
    const until = Math.floor(Date.now() / 1000);

    // Account metrics
    const metricsRes = await fetch(
      `${GRAPH_URL}/${platformUserId}/insights?metric=impressions,reach,profile_views,follower_count&period=day&since=${since}&until=${until}&access_token=${accessToken}`
    );
    const metricsData = await metricsRes.json();

    // Follower count
    const profileRes = await fetch(`${GRAPH_URL}/${platformUserId}?fields=followers_count&access_token=${accessToken}`);
    const profile = await profileRes.json();

    const totals = sumInsightsPeriod(metricsData.data || []);

    return {
      followers: profile.followers_count || 0,
      followersGrowth: totals.follower_count || 0,
      impressions: totals.impressions || 0,
      reach: totals.reach || 0,
      profileViews: totals.profile_views || 0,
      raw: metricsData,
    };
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function publishImage(token: string, igId: string, caption: string, imageUrl: string, scheduledAt?: Date): Promise<PublishResult> {
  // Step 1: Create media container
  const createRes = await fetch(`${GRAPH_URL}/${igId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      image_url: imageUrl,
      caption,
      access_token: token,
    }),
  });
  if (!createRes.ok) throw new Error(`IG create media failed: ${await createRes.text()}`);
  const { id: containerId } = await createRes.json();

  // Step 2: Publish
  const pubRes = await fetch(`${GRAPH_URL}/${igId}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ creation_id: containerId, access_token: token }),
  });
  if (!pubRes.ok) throw new Error(`IG publish failed: ${await pubRes.text()}`);
  const pub = await pubRes.json();

  return { platformPostId: pub.id, publishedAt: new Date() };
}

async function publishVideo(token: string, igId: string, caption: string, videoUrl: string, scheduledAt?: Date): Promise<PublishResult> {
  // Step 1: Create video container (Reel)
  const createRes = await fetch(`${GRAPH_URL}/${igId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      video_url: videoUrl,
      caption,
      media_type: "REELS",
      access_token: token,
    }),
  });
  if (!createRes.ok) throw new Error(`IG create video failed: ${await createRes.text()}`);
  const { id: containerId } = await createRes.json();

  // Step 2: Wait for processing (poll status)
  await waitForMediaReady(token, containerId);

  // Step 3: Publish
  const pubRes = await fetch(`${GRAPH_URL}/${igId}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ creation_id: containerId, access_token: token }),
  });
  if (!pubRes.ok) throw new Error(`IG publish video failed: ${await pubRes.text()}`);
  const pub = await pubRes.json();

  return { platformPostId: pub.id, publishedAt: new Date() };
}

async function publishCarousel(token: string, igId: string, caption: string, mediaUrls: string[], scheduledAt?: Date): Promise<PublishResult> {
  // Step 1: Create container for each media item
  const childIds: string[] = [];
  for (const url of mediaUrls) {
    const isVideo = /\.(mp4|mov|avi|webm)$/i.test(url);
    const createRes = await fetch(`${GRAPH_URL}/${igId}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(isVideo ? { video_url: url, media_type: "VIDEO" } : { image_url: url }),
        is_carousel_item: true,
        access_token: token,
      }),
    });
    if (!createRes.ok) throw new Error(`IG carousel item failed: ${await createRes.text()}`);
    const { id } = await createRes.json();
    if (isVideo) await waitForMediaReady(token, id);
    childIds.push(id);
  }

  // Step 2: Create carousel container
  const carouselRes = await fetch(`${GRAPH_URL}/${igId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      media_type: "CAROUSEL",
      caption,
      children: childIds,
      access_token: token,
    }),
  });
  if (!carouselRes.ok) throw new Error(`IG carousel create failed: ${await carouselRes.text()}`);
  const { id: carouselId } = await carouselRes.json();

  // Step 3: Publish
  const pubRes = await fetch(`${GRAPH_URL}/${igId}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ creation_id: carouselId, access_token: token }),
  });
  if (!pubRes.ok) throw new Error(`IG carousel publish failed: ${await pubRes.text()}`);
  const pub = await pubRes.json();

  return { platformPostId: pub.id, publishedAt: new Date() };
}

async function waitForMediaReady(token: string, containerId: string, maxAttempts = 30): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    const res = await fetch(`${GRAPH_URL}/${containerId}?fields=status_code&access_token=${token}`);
    const data = await res.json();
    if (data.status_code === "FINISHED") return;
    if (data.status_code === "ERROR") throw new Error("Media processing failed on Instagram");
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("Media processing timeout on Instagram");
}

function parseInsightsData(data: any[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const item of data) {
    result[item.name] = item.values?.[0]?.value || 0;
  }
  return result;
}

function sumInsightsPeriod(data: any[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const metric of data) {
    let total = 0;
    for (const val of metric.values || []) {
      total += val.value || 0;
    }
    result[metric.name] = total;
  }
  return result;
}
