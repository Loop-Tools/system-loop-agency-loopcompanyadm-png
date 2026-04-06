// Unified social media provider registry
import { instagram } from "./instagram";
import { tiktok } from "./tiktok";
import { youtube } from "./youtube";
import { linkedin } from "./linkedin";
import type { Platform, SocialProvider } from "./types";

export type { Platform, SocialProvider, SocialAccountData, PublishParams, PublishResult, InsightsResult, AccountInsights } from "./types";

const providers: Record<Platform, SocialProvider> = {
  INSTAGRAM: instagram,
  TIKTOK: tiktok,
  YOUTUBE: youtube,
  LINKEDIN: linkedin,
};

export function getProvider(platform: Platform): SocialProvider {
  const provider = providers[platform];
  if (!provider) throw new Error(`Unknown platform: ${platform}`);
  return provider;
}

export function getOAuthRedirectUri(platform: Platform): string {
  const base = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  return `${base}/api/social/callback/${platform.toLowerCase()}`;
}

export const PLATFORMS: { key: Platform; label: string; icon: string; color: string }[] = [
  { key: "INSTAGRAM", label: "Instagram", icon: "instagram", color: "#E4405F" },
  { key: "TIKTOK",    label: "TikTok",    icon: "tiktok",    color: "#000000" },
  { key: "YOUTUBE",   label: "YouTube",   icon: "youtube",   color: "#FF0000" },
  { key: "LINKEDIN",  label: "LinkedIn",  icon: "linkedin",  color: "#0A66C2" },
];
