// TikTok integration via Content Posting API
// Docs: https://developers.tiktok.com/doc/content-posting-api-get-started
// Requires: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET env vars

import type { SocialProvider, SocialAccountData, PublishParams, PublishResult, InsightsResult, AccountInsights, TokenRefreshResult } from "./types";

const API_URL = "https://open.tiktokapis.com/v2";
const AUTH_URL = "https://www.tiktok.com/v2/auth/authorize";

function env(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing env var: ${key}`);
  return val;
}

export const tiktok: SocialProvider = {
  platform: "TIKTOK",

  getAuthUrl(redirectUri: string, state: string): string {
    const params = new URLSearchParams({
      client_key: env("TIKTOK_CLIENT_KEY"),
      response_type: "code",
      scope: "user.info.basic,user.info.stats,video.publish,video.list",
      redirect_uri: redirectUri,
      state,
    });
    return `${AUTH_URL}/?${params}`;
  },

  async exchangeCode(code: string, redirectUri: string): Promise<SocialAccountData> {
    const res = await fetch(`${API_URL}/oauth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_key: env("TIKTOK_CLIENT_KEY"),
        client_secret: env("TIKTOK_CLIENT_SECRET"),
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      }),
    });
    if (!res.ok) throw new Error(`TikTok token exchange failed: ${await res.text()}`);
    const data = await res.json();

    if (data.error) throw new Error(`TikTok error: ${data.error_description || data.error}`);

    const accessToken = data.access_token;
    const refreshToken = data.refresh_token;
    const openId = data.open_id;

    // Get user info
    const userRes = await fetch(`${API_URL}/user/info/?fields=open_id,union_id,avatar_url,display_name,username,follower_count`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const userData = await userRes.json();
    const user = userData.data?.user || {};

    return {
      platformUserId: openId,
      accountName: user.username ? `@${user.username}` : user.display_name || openId,
      accountAvatar: user.avatar_url || undefined,
      accessToken,
      refreshToken,
      tokenExpiresAt: new Date(Date.now() + (data.expires_in || 86400) * 1000),
      scopes: ["user.info.basic", "user.info.stats", "video.publish", "video.list"],
      metadata: { displayName: user.display_name, followerCount: user.follower_count },
    };
  },

  async refreshToken(token: string): Promise<TokenRefreshResult> {
    const res = await fetch(`${API_URL}/oauth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_key: env("TIKTOK_CLIENT_KEY"),
        client_secret: env("TIKTOK_CLIENT_SECRET"),
        grant_type: "refresh_token",
        refresh_token: token,
      }),
    });
    if (!res.ok) throw new Error(`TikTok refresh failed: ${await res.text()}`);
    const data = await res.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 86400) * 1000),
    };
  },

  async publish(params: PublishParams): Promise<PublishResult> {
    const { accessToken, caption, mediaUrls } = params;
    const videoUrl = mediaUrls[0];
    if (!videoUrl) throw new Error("TikTok requires a video URL");

    // Step 1: Init upload via pull (URL-based)
    const initRes = await fetch(`${API_URL}/post/publish/video/init/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        post_info: {
          title: caption.slice(0, 150),
          privacy_level: "SELF_ONLY", // Starts as private, user changes on TikTok
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
        },
        source_info: {
          source: "PULL_FROM_URL",
          video_url: videoUrl,
        },
      }),
    });
    if (!initRes.ok) throw new Error(`TikTok publish init failed: ${await initRes.text()}`);
    const initData = await initRes.json();

    if (initData.error?.code) {
      throw new Error(`TikTok error: ${initData.error.message || initData.error.code}`);
    }

    const publishId = initData.data?.publish_id;
    if (!publishId) throw new Error("TikTok did not return a publish_id");

    // Step 2: Poll for publish status
    const postId = await waitForTikTokPublish(accessToken, publishId);

    return { platformPostId: postId || publishId, publishedAt: new Date() };
  },

  async getPostInsights(accessToken: string, platformPostId: string): Promise<InsightsResult> {
    const res = await fetch(`${API_URL}/video/query/?fields=id,like_count,comment_count,share_count,view_count`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ filters: { video_ids: [platformPostId] } }),
    });

    const data = await res.json();
    const video = data.data?.videos?.[0] || {};

    const likes = video.like_count || 0;
    const comments = video.comment_count || 0;
    const shares = video.share_count || 0;
    const views = video.view_count || 0;

    return {
      impressions: views,
      reach: views,
      likes,
      comments,
      shares,
      saves: 0,
      views,
      engagementRate: views > 0 ? ((likes + comments + shares) / views) * 100 : 0,
      raw: data,
    };
  },

  async getAccountInsights(accessToken: string, _platformUserId: string, _days = 30): Promise<AccountInsights> {
    // TikTok user stats
    const res = await fetch(`${API_URL}/user/info/?fields=follower_count,likes_count,video_count`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json();
    const user = data.data?.user || {};

    // Get recent videos for aggregate metrics
    const videosRes = await fetch(`${API_URL}/video/list/?fields=id,like_count,comment_count,share_count,view_count`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ max_count: 20 }),
    });
    const videosData = await videosRes.json();
    const videos = videosData.data?.videos || [];

    let totalViews = 0;
    for (const v of videos) totalViews += v.view_count || 0;

    return {
      followers: user.follower_count || 0,
      followersGrowth: 0, // TikTok API doesn't provide growth directly
      impressions: totalViews,
      reach: totalViews,
      profileViews: 0,
      raw: { user: data, recentVideos: videosData },
    };
  },
};

async function waitForTikTokPublish(accessToken: string, publishId: string, maxAttempts = 15): Promise<string | null> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const res = await fetch(`${API_URL}/post/publish/status/fetch/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ publish_id: publishId }),
    });
    const data = await res.json();
    const status = data.data?.status;
    if (status === "PUBLISH_COMPLETE") return data.data?.publicaly_available_post_id?.[0] || null;
    if (status === "FAILED") throw new Error(`TikTok publish failed: ${data.data?.fail_reason || "unknown"}`);
  }
  return null; // Still processing — post ID will come later
}
