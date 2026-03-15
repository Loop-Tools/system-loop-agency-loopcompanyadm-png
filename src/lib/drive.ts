/**
 * Extracts the Google Drive file ID from any Drive share URL format.
 * Handles:
 *   https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 *   https://drive.google.com/file/d/FILE_ID/view
 *   https://drive.google.com/open?id=FILE_ID
 *   https://drive.google.com/uc?id=FILE_ID&export=view
 */
export function extractDriveFileId(url: string): string | null {
  if (!url) return null;

  // https://drive.google.com/file/d/FILE_ID/...
  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];

  // https://drive.google.com/open?id=FILE_ID or /uc?id=FILE_ID
  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];

  return null;
}

/**
 * Converts any Google Drive share URL to the /preview embed URL.
 * Returns the original URL unchanged if it's not a Drive link.
 */
export function toDriveEmbedUrl(url: string): string {
  const fileId = extractDriveFileId(url);
  if (!fileId) return url;
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function isDriveUrl(url: string): boolean {
  return url.includes("drive.google.com");
}
