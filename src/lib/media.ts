// ─── Google Drive ─────────────────────────────────────────────────────────────

export function extractDriveFileId(url: string): string | null {
  if (!url) return null;
  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];
  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];
  return null;
}

export function isDriveUrl(url: string) {
  return url.includes("drive.google.com");
}

export function toDriveEmbedUrl(url: string): string {
  const id = extractDriveFileId(url);
  return id ? `https://drive.google.com/file/d/${id}/preview` : url;
}

// ─── YouTube ──────────────────────────────────────────────────────────────────

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const m =
    url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/) ||
    url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function isYouTubeUrl(url: string) {
  return url.includes("youtube.com") || url.includes("youtu.be");
}

export function toYouTubeEmbedUrl(url: string): string {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}` : url;
}

// ─── Vimeo ────────────────────────────────────────────────────────────────────

export function extractVimeoId(url: string): string | null {
  if (!url) return null;
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : null;
}

export function isVimeoUrl(url: string) {
  return url.includes("vimeo.com");
}

export function toVimeoEmbedUrl(url: string): string {
  const id = extractVimeoId(url);
  return id ? `https://player.vimeo.com/video/${id}?autoplay=0` : url;
}

// ─── Generic helpers ──────────────────────────────────────────────────────────

export type MediaSource = "drive" | "youtube" | "vimeo" | "upload" | "unknown";

export function detectMediaSource(url: string): MediaSource {
  if (!url) return "unknown";
  if (isDriveUrl(url)) return "drive";
  if (isYouTubeUrl(url)) return "youtube";
  if (isVimeoUrl(url)) return "vimeo";
  if (url.startsWith("/uploads/") || url.startsWith("/api/upload")) return "upload";
  return "unknown";
}

export function toEmbedUrl(url: string): string {
  const source = detectMediaSource(url);
  if (source === "drive") return toDriveEmbedUrl(url);
  if (source === "youtube") return toYouTubeEmbedUrl(url);
  if (source === "vimeo") return toVimeoEmbedUrl(url);
  return url;
}

export function isEmbeddable(url: string): boolean {
  const s = detectMediaSource(url);
  return s === "drive" || s === "youtube" || s === "vimeo";
}

export function isImageUrl(url: string): boolean {
  return /\.(jpg|jpeg|png|gif|webp|svg)(\?|$)/i.test(url) || url.startsWith("/uploads/");
}
