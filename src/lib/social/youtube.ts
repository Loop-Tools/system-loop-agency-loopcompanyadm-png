// YouTube integration via Data API v3 + Analytics API
// Docs: https://developers.google.com/youtube/v3
// Requires: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET env vars

import type { SocialProvider, SocialAccountData, PublishParams, PublishResult, InsightsResult, AccountInsights, TokenRefreshResult } from "./types";

const API_URL = "https://www.googleapis.com/youtube/v3";
const OAUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

function env(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing env var: ${key}`);
  return val;
}

export const youtube: SocialProvider = {
  platform: "YOUTUBE",

  getAuthUrl(redirectUri: string, state: string): string {
    const params = new URLSearchParams({
      client_id: env("GOOGLE_CLIENT_ID"),
      redirect_uri: redirectUri,
      response_type: "code",
      scope: [
        "https://www.googleapis.com/auth/youtube.upload",
        "https://www.googleapis.com/auth/youtube.readonly",
        "https://www.googleapis.com/auth/yt-analytics.readonly",
      ].join(" "),
      access_type: "offline",
      prompt: "consent",
      state,
    });
    return `${OAUTH_URL}?${params}`;
  },

  async exchangeCode(code: string, redirectUri: string): Promise<SocialAccountData> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env("GOOGLE_CLIENT_ID"),
        client_secret: env("GOOGLE_CLIENT_SECRET"),
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      }),
    });
    if (!res.ok) throw new Error(`Google token exchange failed: ${await res.text()}`);
    const data = await res.json();

    // Get channel info
    const channelRes = await fetch(`${API_URL}/channels?part=snippet,statistics&mine=true`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    if (!channelRes.ok) throw new Error(`YouTube channel fetch failed: ${await channelRes.text()}`);
    const channelData = await channelRes.json();
    const channel = channelData.items?.[0];

    if (!channel) throw new Error("Nenhum canal do YouTube encontrado para esta conta");

    return {
      platformUserId: channel.id,
      accountName: channel.snippet.title,
      accountAvatar: channel.snippet.thumbnails?.default?.url || undefined,
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      tokenExpiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
      scopes: ["youtube.upload", "youtube.readonly", "yt-analytics.readonly"],
      metadata: {
        subscriberCount: channel.statistics.subscriberCount,
        videoCount: channel.statistics.videoCount,
        viewCount: channel.statistics.viewCount,
      },
    };
  },

  async refreshToken(token: string): Promise<TokenRefreshResult> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env("GOOGLE_CLIENT_ID"),
        client_secret: env("GOOGLE_CLIENT_SECRET"),
        grant_type: "refresh_token",
        refresh_token: token,
      }),
    });
    if (!res.ok) throw new Error(`Google refresh failed: ${await res.text()}`);
    const data = await res.json();

    return {
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
    };
  },

  async publish(params: PublishParams): Promise<PublishResult> {
    const { accessToken, caption, mediaUrls, scheduledAt } = params;
    const videoUrl = mediaUrls[0];
    if (!videoUrl) throw new Error("YouTube requires a video URL");

    // Download video to upload (YouTube requires direct upload, not URL)
    const videoRes = await fetch(videoUrl);
    if (!videoRes.ok) throw new Error("Failed to download video for YouTube upload");
    const videoBuffer = await videoRes.arrayBuffer();

    // Step 1: Start resumable upload
    const title = caption.split("\n")[0]?.slice(0, 100) || "Video";
    const description = caption;

    const metadata = {
      snippet: { title, description, categoryId: "22" }, // "People & Blogs"
      status: {
        privacyStatus: scheduledAt ? "private" : "public",
        ...(scheduledAt && { publishAt: scheduledAt.toISOString() }),
        selfDeclaredMadeForKids: false,
      },
    };

    const initRes = await fetch(
      `https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "X-Upload-Content-Type": "video/*",
          "X-Upload-Content-Length": String(videoBuffer.byteLength),
        },
        body: JSON.stringify(metadata),
      }
    );
    if (!initRes.ok) throw new Error(`YouTube upload init failed: ${await initRes.text()}`);

    const uploadUrl = initRes.headers.get("Location");
    if (!uploadUrl) throw new Error("YouTube did not return upload URL");

    // Step 2: Upload video
    const uploadRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": "video/*",
        "Content-Length": String(videoBuffer.byteLength),
      },
      body: videoBuffer,
    });
    if (!uploadRes.ok) throw new Error(`YouTube upload failed: ${await uploadRes.text()}`);
    const video = await uploadRes.json();

    return {
      platformPostId: video.id,
      publishedAt: scheduledAt ? undefined : new Date(),
      scheduledAt,
    };
  },

  async getPostInsights(accessToken: string, platformPostId: string): Promise<InsightsResult> {
    // Basic video stats
    const res = await fetch(
      `${API_URL}/videos?part=statistics&id=${platformPostId}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const data = await res.json();
    const stats = data.items?.[0]?.statistics || {};

    const views = parseInt(stats.viewCount || "0");
    const likes = parseInt(stats.likeCount || "0");
    const comments = parseInt(stats.commentCount || "0");

    return {
      impressions: views,
      reach: views,
      likes,
      comments,
      shares: 0,
      saves: parseInt(stats.favoriteCount || "0"),
      views,
      engagementRate: views > 0 ? ((likes + comments) / views) * 100 : 0,
      raw: data,
    };
  },

  async getAccountInsights(accessToken: string, platformUserId: string, days = 30): Promise<AccountInsights> {
    // Channel stats
    const channelRes = await fetch(
      `${API_URL}/channels?part=statistics&id=${platformUserId}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const channelData = await channelRes.json();
    const stats = channelData.items?.[0]?.statistics || {};

    // Analytics (last N days)
    const endDate = new Date().toISOString().split("T")[0];
    const startDate = new Date(Date.now() - days * 86400000).toISOString().split("T")[0];

    let analyticsData: any = {};
    try {
      const analyticsRes = await fetch(
        `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${startDate}&endDate=${endDate}&metrics=views,estimatedMinutesWatched,subscribersGained,subscribersLost&dimensions=day`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      analyticsData = await analyticsRes.json();
    } catch {}

    let totalViews = 0;
    let subsGained = 0;
    let subsLost = 0;
    for (const row of analyticsData.rows || []) {
      totalViews += row[1] || 0;
      subsGained += row[3] || 0;
      subsLost += row[4] || 0;
    }

    return {
      followers: parseInt(stats.subscriberCount || "0"),
      followersGrowth: subsGained - subsLost,
      impressions: totalViews,
      reach: totalViews,
      profileViews: 0,
      raw: { channel: channelData, analytics: analyticsData },
    };
  },
};
