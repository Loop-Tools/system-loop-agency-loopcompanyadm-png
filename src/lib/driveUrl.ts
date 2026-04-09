/**
 * Google Drive URL detection and deep-linking.
 *
 * We want to rewrite links like:
 *   https://drive.google.com/drive/folders/ABC123        → /dashboard/drive?folderId=ABC123
 *   https://drive.google.com/file/d/XYZ789/view          → /dashboard/drive?fileId=XYZ789
 *   https://drive.google.com/open?id=XYZ789              → /dashboard/drive?fileId=XYZ789
 *   https://drive.google.com/drive/u/0/folders/ABC123    → /dashboard/drive?folderId=ABC123
 *
 * We intentionally DO NOT rewrite Google-native editor URLs
 * (docs.google.com/document|spreadsheets|presentation|forms):
 * those have no usable substitute inside our app — let them open in the
 * Google editor like normal.
 */

export type DriveLinkKind = "folder" | "file";

export interface ParsedDriveLink {
  kind: DriveLinkKind;
  id: string;
}

const FOLDER_RE =
  /^https?:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders|folders)\/([a-zA-Z0-9_-]+)/i;
const FILE_D_RE =
  /^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i;
const OPEN_RE = /^https?:\/\/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i;
const UC_RE = /^https?:\/\/drive\.google\.com\/uc\?id=([a-zA-Z0-9_-]+)/i;

/**
 * Returns parsed info if `url` is a rewritable Drive URL, otherwise `null`.
 * Google-native editor URLs (docs.google.com) return `null` on purpose.
 */
export function parseDriveUrl(url: string): ParsedDriveLink | null {
  if (!url) return null;
  const trimmed = url.trim();

  const folder = trimmed.match(FOLDER_RE);
  if (folder) return { kind: "folder", id: folder[1] };

  const fileD = trimmed.match(FILE_D_RE);
  if (fileD) return { kind: "file", id: fileD[1] };

  const openLink = trimmed.match(OPEN_RE);
  if (openLink) return { kind: "file", id: openLink[1] };

  const uc = trimmed.match(UC_RE);
  if (uc) return { kind: "file", id: uc[1] };

  return null;
}

/** Build the internal deep-link for a parsed Drive URL */
export function driveInternalHref(parsed: ParsedDriveLink): string {
  if (parsed.kind === "folder") return `/dashboard/drive?folderId=${parsed.id}`;
  return `/dashboard/drive?fileId=${parsed.id}`;
}

/**
 * Regex to find ALL Drive URLs in a block of free-form text.
 * Use `matchAll` to iterate. The first capture group is the full URL.
 */
export const DRIVE_URL_GLOBAL_RE =
  /https?:\/\/drive\.google\.com\/(?:file\/d\/[a-zA-Z0-9_-]+[^\s)]*|open\?id=[a-zA-Z0-9_-]+[^\s)]*|uc\?id=[a-zA-Z0-9_-]+[^\s)]*|drive\/(?:u\/\d+\/)?folders\/[a-zA-Z0-9_-]+[^\s)]*|folders\/[a-zA-Z0-9_-]+[^\s)]*)/gi;
