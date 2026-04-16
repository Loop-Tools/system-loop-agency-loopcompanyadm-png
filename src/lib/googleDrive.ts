import { google, drive_v3 } from "googleapis";
import type { OAuth2Client } from "google-auth-library";
import { Readable } from "stream";
import { prisma } from "./db";
import { encrypt, decrypt } from "./crypto";

const SCOPES = ["https://www.googleapis.com/auth/drive"];

const REQUIRED_FILE_FIELDS =
  "id, name, mimeType, size, modifiedTime, createdTime, iconLink, thumbnailLink, webViewLink, parents, trashed";
const LIST_FIELDS = `nextPageToken, files(${REQUIRED_FILE_FIELDS})`;

export type DriveFile = drive_v3.Schema$File;

/** Whether a Drive file represents a folder */
export function isFolder(file: DriveFile): boolean {
  return file.mimeType === "application/vnd.google-apps.folder";
}

/** Instantiate a raw OAuth2 client (not tied to any user) */
export function getOAuth2Client(): OAuth2Client {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    "http://localhost:3000/api/auth/google/callback";
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET not configured");
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Build the Google consent URL to start the OAuth flow.
 * `state` is signed with the organizationId/userId so the callback can verify it.
 */
export function getAuthUrl(state: string): string {
  const oauth2Client = getOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // force refresh_token on every connect
    scope: SCOPES,
    state,
  });
}

/** Exchange auth code for tokens */
export async function exchangeCodeForTokens(code: string) {
  const oauth2Client = getOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

/** Get the connected Google account email for display */
export async function getAccountEmail(client: OAuth2Client): Promise<string | null> {
  try {
    const oauth2 = google.oauth2({ version: "v2", auth: client });
    const { data } = await oauth2.userinfo.get();
    return data.email ?? null;
  } catch {
    return null;
  }
}

/**
 * Load an authenticated Drive client for a given tenant.
 * Throws if the tenant has no Drive connected.
 */
export async function getDriveClientForTenant(organizationId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: organizationId },
    select: {
      googleDriveRefreshToken: true,
      googleDriveRootFolderId: true,
    },
  });

  if (!tenant?.googleDriveRefreshToken) {
    const err: Error & { code?: string } = new Error(
      "Google Drive não está conectado para este tenant"
    );
    err.code = "DRIVE_NOT_CONNECTED";
    throw err;
  }

  const refreshToken = decrypt(tenant.googleDriveRefreshToken);
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const drive = google.drive({ version: "v3", auth: oauth2Client });
  return {
    drive,
    oauth2Client,
    rootFolderId: tenant.googleDriveRootFolderId || "root",
  };
}

/**
 * List direct children of a folder. If `folderId` is omitted, uses the
 * tenant's configured root (or "root" = My Drive).
 */
export async function listFolder(
  organizationId: string,
  folderId?: string,
  pageToken?: string
): Promise<{ files: DriveFile[]; nextPageToken?: string; currentFolderId: string }> {
  const { drive, rootFolderId } = await getDriveClientForTenant(organizationId);
  const parentId = folderId || rootFolderId;

  const res = await drive.files.list({
    q: `'${parentId}' in parents and trashed = false`,
    fields: LIST_FIELDS,
    orderBy: "folder,name",
    pageSize: 100,
    pageToken,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });

  return {
    files: res.data.files || [],
    nextPageToken: res.data.nextPageToken || undefined,
    currentFolderId: parentId,
  };
}

/** Search files by name across the entire Drive */
export async function searchFiles(
  organizationId: string,
  query: string
): Promise<DriveFile[]> {
  const { drive } = await getDriveClientForTenant(organizationId);
  const escaped = query.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const res = await drive.files.list({
    q: `name contains '${escaped}' and trashed = false`,
    fields: LIST_FIELDS,
    orderBy: "modifiedTime desc",
    pageSize: 50,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  return res.data.files || [];
}

/** Fetch metadata for a single file/folder */
export async function getFileMetadata(
  organizationId: string,
  fileId: string
): Promise<DriveFile> {
  const { drive } = await getDriveClientForTenant(organizationId);
  const res = await drive.files.get({
    fileId,
    fields: REQUIRED_FILE_FIELDS,
    supportsAllDrives: true,
  });
  return res.data;
}

/** Build a path (breadcrumb) from root down to the given folder */
export async function getFolderPath(
  organizationId: string,
  folderId: string
): Promise<DriveFile[]> {
  const { drive, rootFolderId } = await getDriveClientForTenant(organizationId);
  const path: DriveFile[] = [];
  let currentId: string | null = folderId;
  // Safety cap to avoid infinite loops on weird data
  for (let i = 0; i < 30 && currentId && currentId !== rootFolderId; i++) {
    const res: { data: DriveFile } = await drive.files.get({
      fileId: currentId,
      fields: "id, name, parents, mimeType",
      supportsAllDrives: true,
    });
    path.unshift(res.data);
    currentId = res.data.parents?.[0] || null;
    if (!currentId) break;
  }
  return path;
}

/** Create a new folder inside parentId (or the tenant root if omitted) */
export async function createFolder(
  organizationId: string,
  name: string,
  parentId?: string
): Promise<DriveFile> {
  const { drive, rootFolderId } = await getDriveClientForTenant(organizationId);
  const res = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId || rootFolderId],
    },
    fields: REQUIRED_FILE_FIELDS,
    supportsAllDrives: true,
  });
  return res.data;
}

/** Upload a small file (multipart, from a Buffer). Use for < ~4MB. */
export async function uploadFile(
  organizationId: string,
  opts: {
    name: string;
    mimeType: string;
    buffer: Buffer;
    parentId?: string;
  }
): Promise<DriveFile> {
  const { drive, rootFolderId } = await getDriveClientForTenant(organizationId);
  const res = await drive.files.create({
    requestBody: {
      name: opts.name,
      parents: [opts.parentId || rootFolderId],
    },
    media: {
      mimeType: opts.mimeType,
      body: Readable.from(opts.buffer),
    },
    fields: REQUIRED_FILE_FIELDS,
    supportsAllDrives: true,
  });
  return res.data;
}

/**
 * Start a resumable upload session directly with Google and return the
 * upload URL. The browser will then PUT the file bytes directly to that URL,
 * bypassing the Vercel 4.5MB function body limit.
 *
 * IMPORTANT: we forward the browser's Origin to Google so the upload URL
 * returned is CORS-enabled for that origin. Without this, the browser's PUT
 * fails the preflight and shows a generic network error.
 *
 * See: https://developers.google.com/drive/api/guides/manage-uploads#resumable
 */
export async function createResumableUploadSession(
  organizationId: string,
  opts: {
    name: string;
    mimeType: string;
    size: number;
    parentId?: string;
    origin: string;
  }
): Promise<{ uploadUrl: string }> {
  const { oauth2Client, rootFolderId } = await getDriveClientForTenant(organizationId);

  // Make sure we have a fresh access token before creating the session.
  const { token } = await oauth2Client.getAccessToken();
  if (!token) throw new Error("Falha ao obter access token do Google");

  const metadata = {
    name: opts.name,
    parents: [opts.parentId || rootFolderId],
  };

  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": opts.mimeType,
        "X-Upload-Content-Length": String(opts.size),
        // Forwarding the browser's origin makes Google return a CORS-enabled
        // upload URL. Without this, the subsequent PUT from the browser fails
        // the CORS preflight.
        Origin: opts.origin,
      },
      body: JSON.stringify(metadata),
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Falha ao iniciar upload resumable: ${response.status} ${text}`);
  }

  const uploadUrl = response.headers.get("location");
  if (!uploadUrl) throw new Error("Google não retornou a URL do upload resumable");
  return { uploadUrl };
}

/** Rename a file or folder */
export async function renameItem(
  organizationId: string,
  fileId: string,
  newName: string
): Promise<DriveFile> {
  const { drive } = await getDriveClientForTenant(organizationId);
  const res = await drive.files.update({
    fileId,
    requestBody: { name: newName },
    fields: REQUIRED_FILE_FIELDS,
    supportsAllDrives: true,
  });
  return res.data;
}

/** Move a file/folder to a new parent */
export async function moveItem(
  organizationId: string,
  fileId: string,
  newParentId: string
): Promise<DriveFile> {
  const { drive } = await getDriveClientForTenant(organizationId);
  // Need to know current parents to remove them
  const current = await drive.files.get({
    fileId,
    fields: "parents",
    supportsAllDrives: true,
  });
  const previousParents = (current.data.parents || []).join(",");
  const res = await drive.files.update({
    fileId,
    addParents: newParentId,
    removeParents: previousParents,
    fields: REQUIRED_FILE_FIELDS,
    supportsAllDrives: true,
  });
  return res.data;
}

/** Move file to trash (reversible). Pass `permanent: true` to hard-delete. */
export async function deleteItem(
  organizationId: string,
  fileId: string,
  permanent = false
): Promise<void> {
  const { drive } = await getDriveClientForTenant(organizationId);
  if (permanent) {
    await drive.files.delete({ fileId, supportsAllDrives: true });
  } else {
    await drive.files.update({
      fileId,
      requestBody: { trashed: true },
      supportsAllDrives: true,
    });
  }
}

/**
 * Stream file bytes back to the caller. Good for proxying downloads.
 * Returns the readable stream and the resolved metadata.
 */
export async function downloadFile(
  organizationId: string,
  fileId: string
): Promise<{ stream: NodeJS.ReadableStream; meta: DriveFile }> {
  const { drive } = await getDriveClientForTenant(organizationId);
  const meta = await drive.files.get({
    fileId,
    fields: REQUIRED_FILE_FIELDS,
    supportsAllDrives: true,
  });
  const res = await drive.files.get(
    { fileId, alt: "media", supportsAllDrives: true },
    { responseType: "stream" }
  );
  return { stream: res.data as unknown as NodeJS.ReadableStream, meta: meta.data };
}

/**
 * Persist a fresh refresh token (encrypted) for a tenant after a successful
 * OAuth connect.
 */
export async function saveTenantDriveConnection(
  organizationId: string,
  userId: string,
  refreshToken: string,
  accountEmail: string | null
) {
  await prisma.tenant.update({
    where: { id: organizationId },
    data: {
      googleDriveRefreshToken: encrypt(refreshToken),
      googleDriveAccountEmail: accountEmail,
      googleDriveConnectedAt: new Date(),
      googleDriveConnectedBy: userId,
    },
  });
}

/** Clear the Drive connection for a tenant (disconnect button) */
export async function clearTenantDriveConnection(organizationId: string) {
  await prisma.tenant.update({
    where: { id: organizationId },
    data: {
      googleDriveRefreshToken: null,
      googleDriveAccountEmail: null,
      googleDriveConnectedAt: null,
      googleDriveConnectedBy: null,
      googleDriveRootFolderId: null,
    },
  });
}
