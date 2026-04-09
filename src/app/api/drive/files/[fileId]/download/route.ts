import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { downloadFile } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

/**
 * GET /api/drive/files/[fileId]/download
 * Proxies a Drive file download back to the browser. All tenant users can
 * download (matches the "read-only for clients" policy).
 */
export async function GET(_req: NextRequest, { params }: { params: { fileId: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { stream, meta } = await downloadFile(ctx.tenantId, params.fileId);

    // Convert Node stream to Web stream so NextResponse can pipe it.
    const webStream = new ReadableStream({
      start(controller) {
        stream.on("data", (chunk: Buffer) => controller.enqueue(chunk));
        stream.on("end", () => controller.close());
        stream.on("error", (err) => controller.error(err));
      },
      cancel() {
        (stream as NodeJS.ReadableStream & { destroy?: () => void }).destroy?.();
      },
    });

    const filename = meta.name || "download";
    return new NextResponse(webStream, {
      headers: {
        "Content-Type": meta.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}"`,
      },
    });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive download error:", error);
    return NextResponse.json({ error: err.message || "Erro no download" }, { status: 500 });
  }
}
