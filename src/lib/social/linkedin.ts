// LinkedIn integration via Marketing API
// Docs: https://learn.microsoft.com/en-us/linkedin/marketing/
// Requires: LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET env vars

import type { SocialProvider, SocialAccountData, PublishParams, PublishResult, InsightsResult, AccountInsights, TokenRefreshResult } from "./types";

const API_URL = "https://api.linkedin.com/v2";
const REST_API = "https://api.linkedin.com/rest";
const AUTH_URL = "https://www.linkedin.com/oauth/v2/authorization";
const TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken";

function env(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing env var: ${key}`);
  return val;
}

export const linkedin: SocialProvider = {
  platform: "LINKEDIN",

  getAuthUrl(redirectUri: string, state: string): string {
    const params = new URLSearchParams({
      response_type: "code",
      client_id: env("LINKEDIN_CLIENT_ID"),
      redirect_uri: redirectUri,
      state,
      scope: "openid profile w_member_social r_organization_social rw_organization_admin",
    });
    return `${AUTH_URL}?${params}`;
  },

  async exchangeCode(code: string, redirectUri: string): Promise<SocialAccountData> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: env("LINKEDIN_CLIENT_ID"),
        client_secret: env("LINKEDIN_CLIENT_SECRET"),
        redirect_uri: redirectUri,
      }),
    });
    if (!res.ok) throw new Error(`LinkedIn token exchange failed: ${await res.text()}`);
    const data = await res.json();

    // Get user profile
    const profileRes = await fetch(`${API_URL}/userinfo`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    if (!profileRes.ok) throw new Error(`LinkedIn profile fetch failed: ${await profileRes.text()}`);
    const profile = await profileRes.json();

    // Get person URN for posting
    const meRes = await fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    const meData = await meRes.json();
    const personUrn = `urn:li:person:${meData.id}`;

    return {
      platformUserId: meData.id,
      accountName: profile.name || `${profile.given_name} ${profile.family_name}`,
      accountAvatar: profile.picture || undefined,
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      tokenExpiresAt: new Date(Date.now() + (data.expires_in || 5184000) * 1000),
      scopes: ["w_member_social", "r_organization_social"],
      metadata: { personUrn, email: profile.email },
    };
  },

  async refreshToken(token: string): Promise<TokenRefreshResult> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: token,
        client_id: env("LINKEDIN_CLIENT_ID"),
        client_secret: env("LINKEDIN_CLIENT_SECRET"),
      }),
    });
    if (!res.ok) throw new Error(`LinkedIn refresh failed: ${await res.text()}`);
    const data = await res.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 5184000) * 1000),
    };
  },

  async publish(params: PublishParams): Promise<PublishResult> {
    const { accessToken, caption, mediaUrls, mediaType } = params;

    // Get person URN
    const meRes = await fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const me = await meRes.json();
    const authorUrn = `urn:li:person:${me.id}`;

    // If there's media, register and upload it first
    let mediaContent: any = undefined;
    if (mediaUrls.length > 0) {
      const isVideo = mediaType === "VIDEO" || mediaType === "REEL";
      const assetUrn = await uploadLinkedInMedia(accessToken, authorUrn, mediaUrls[0], isVideo);
      mediaContent = {
        content: {
          media: {
            title: caption.split("\n")[0]?.slice(0, 200) || "Post",
            id: assetUrn,
          },
        },
      };
    }

    // Create post using Posts API (v2)
    const postRes = await fetch(`${REST_API}/posts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "LinkedIn-Version": "202401",
        "X-Restli-Protocol-Version": "2.0.0",
      },
      body: JSON.stringify({
        author: authorUrn,
        commentary: caption,
        visibility: "PUBLIC",
        distribution: {
          feedDistribution: "MAIN_FEED",
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        lifecycleState: "PUBLISHED",
        ...mediaContent,
      }),
    });

    if (!postRes.ok) throw new Error(`LinkedIn post failed: ${await postRes.text()}`);

    // LinkedIn returns post URN in x-restli-id header
    const postId = postRes.headers.get("x-restli-id") || "";

    return { platformPostId: postId, publishedAt: new Date() };
  },

  async getPostInsights(accessToken: string, platformPostId: string): Promise<InsightsResult> {
    // LinkedIn Social Actions
    const res = await fetch(
      `${REST_API}/socialActions/${encodeURIComponent(platformPostId)}?fields=likesSummary,commentsSummary`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "LinkedIn-Version": "202401",
        },
      }
    );

    const data = await res.json();
    const likes = data.likesSummary?.totalLikes || 0;
    const comments = data.commentsSummary?.totalFirstLevelComments || 0;

    return {
      impressions: 0,
      reach: 0,
      likes,
      comments,
      shares: 0,
      saves: 0,
      views: 0,
      engagementRate: 0,
      raw: data,
    };
  },

  async getAccountInsights(accessToken: string, _platformUserId: string, _days = 30): Promise<AccountInsights> {
    // LinkedIn doesn't provide personal profile analytics via API
    // Only organization pages have analytics
    return {
      followers: 0,
      followersGrowth: 0,
      impressions: 0,
      reach: 0,
      profileViews: 0,
      raw: {},
    };
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function uploadLinkedInMedia(accessToken: string, ownerUrn: string, mediaUrl: string, isVideo: boolean): Promise<string> {
  // Step 1: Register upload
  const initRes = await fetch(`${REST_API}/images?action=initializeUpload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "LinkedIn-Version": "202401",
    },
    body: JSON.stringify({
      initializeUploadRequest: { owner: ownerUrn },
    }),
  });
  if (!initRes.ok) throw new Error(`LinkedIn upload init failed: ${await initRes.text()}`);
  const initData = await initRes.json();
  const uploadUrl = initData.value?.uploadUrl;
  const imageUrn = initData.value?.image;

  if (!uploadUrl || !imageUrn) throw new Error("LinkedIn did not return upload URL");

  // Step 2: Download media and upload to LinkedIn
  const mediaRes = await fetch(mediaUrl);
  if (!mediaRes.ok) throw new Error("Failed to download media for LinkedIn");
  const mediaBuffer = await mediaRes.arrayBuffer();

  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": isVideo ? "video/mp4" : "image/jpeg",
    },
    body: mediaBuffer,
  });
  if (!uploadRes.ok) throw new Error(`LinkedIn media upload failed: ${await uploadRes.text()}`);

  return imageUrn;
}
