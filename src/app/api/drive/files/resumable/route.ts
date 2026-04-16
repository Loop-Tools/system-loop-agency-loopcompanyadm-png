import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { createResumableUploadSession } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

/**
 * POST /api/drive/files/resumable
 * Body: { name: string; mimeType: string; size: number; parentId?: string }
 *
 * Creates a resumable upload session directly with Google and returns the
 * upload URL. The browser PUTs the bytes to this URL directly — they do NOT
 * pass through the Vercel function (avoids the 4.5MB body limit).
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = (await req.json()) as {
      name?: string;
      mimeType?: string;
      size?: number;
      parentId?: string;
    };

    if (!body.name || !body.mimeType || typeof body.size !== "number") {
      return NextResponse.json(
        { error: "name, mimeType e size são obrigatórios" },
        { status: 400 }
      );
    }

    // Google returns a CORS-enabled upload URL only if the session-creation
    // request carries the browser's Origin. We trust the request's own Origin
    // header (the browser always sets it on cross-origin-capable requests).
    const origin =
      req.headers.get("origin") ||
      (req.headers.get("referer")
        ? new URL(req.headers.get("referer")!).origin
        : null);
    if (!origin) {
      return NextResponse.json(
        { error: "Origin header ausente — recarregue a página" },
        { status: 400 }
      );
    }

    const { uploadUrl } = await createResumableUploadSession(ctx.organizationId, {
      name: body.name,
      mimeType: body.mimeType,
      size: body.size,
      parentId: body.parentId,
      origin,
    });

    return NextResponse.json({ uploadUrl });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive resumable init error:", error);
    return NextResponse.json(
      { error: err.message || "Erro ao iniciar upload" },
      { status: 500 }
    );
  }
}
