// Unified types for social media integration

export type Platform = "INSTAGRAM" | "TIKTOK" | "YOUTUBE" | "LINKEDIN";

export interface SocialAccountData {
  platformUserId: string;
  platformPageId?: string;
  accountName: string;
  accountAvatar?: string;
  accessToken: string;
  refreshToken?: string;
  tokenExpiresAt?: Date;
  scopes: string[];
  metadata?: Record<string, unknown>;
}

export interface PublishParams {
  accessToken: string;
  platformPageId?: string;
  caption: string;
  mediaUrls: string[];       // URLs of images/videos
  mediaType: "IMAGE" | "VIDEO" | "CAROUSEL" | "REEL" | "SHORT";
  scheduledAt?: Date;         // If set, schedule instead of publish now
}

export interface PublishResult {
  platformPostId: string;
  publishedAt?: Date;
  scheduledAt?: Date;
}

export interface InsightsResult {
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  views: number;
  engagementRate: number;
  raw: Record<string, unknown>;
}

export interface AccountInsights {
  followers: number;
  followersGrowth: number;   // Change in period
  impressions: number;
  reach: number;
  profileViews: number;
  raw: Record<string, unknown>;
}

export interface TokenRefreshResult {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface SocialProvider {
  platform: Platform;
  getAuthUrl(redirectUri: string, state: string): string;
  exchangeCode(code: string, redirectUri: string): Promise<SocialAccountData>;
  refreshToken(refreshToken: string): Promise<TokenRefreshResult>;
  publish(params: PublishParams): Promise<PublishResult>;
  getPostInsights(accessToken: string, platformPostId: string): Promise<InsightsResult>;
  getAccountInsights(accessToken: string, platformUserId: string, days?: number): Promise<AccountInsights>;
}
