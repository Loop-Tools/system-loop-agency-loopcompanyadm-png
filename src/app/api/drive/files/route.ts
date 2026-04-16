import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { listFolder, uploadFile, getFolderPath, searchFiles } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

/**
 * GET /api/drive/files?folderId=...&pageToken=...
 * Lists direct children of a folder. Includes a breadcrumb when folderId is
 * provided so the UI can render the path.
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const q = req.nextUrl.searchParams.get("q")?.trim();

    // Search mode: return flat results across the whole Drive
    if (q) {
      const files = await searchFiles(ctx.organizationId, q);
      return NextResponse.json({ files, nextPageToken: null, currentFolderId: null, breadcrumb: [] });
    }

    const folderId = req.nextUrl.searchParams.get("folderId") || undefined;
    const pageToken = req.nextUrl.searchParams.get("pageToken") || undefined;

    const [result, breadcrumb] = await Promise.all([
      listFolder(ctx.organizationId, folderId, pageToken),
      folderId ? getFolderPath(ctx.organizationId, folderId) : Promise.resolve([]),
    ]);

    return NextResponse.json({
      files: result.files,
      nextPageToken: result.nextPageToken || null,
      currentFolderId: result.currentFolderId,
      breadcrumb,
    });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive list error:", error);
    return NextResponse.json({ error: err.message || "Erro ao listar" }, { status: 500 });
  }
}

/**
 * POST /api/drive/files
 * Small-file multipart upload (< ~4MB — Vercel body limit).
 * For larger files the client must use /api/drive/files/resumable.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const form = await req.formData();
    const file = form.get("file");
    const parentId = (form.get("parentId") as string) || undefined;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Arquivo não enviado" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const created = await uploadFile(ctx.organizationId, {
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      buffer,
      parentId,
    });

    return NextResponse.json({ file: created });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive upload error:", error);
    return NextResponse.json({ error: err.message || "Erro no upload" }, { status: 500 });
  }
}
