import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { getFileMetadata, getDriveClientForTenant } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

/**
 * GET /api/drive/files/[fileId]/download
 * Proxies a Drive file download back to the browser.
 * Supports HTTP Range requests so <video> and <audio> elements work.
 */
export async function GET(req: NextRequest, { params }: { params: { fileId: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { fileId } = params;
    const meta = await getFileMetadata(ctx.organizationId, fileId);
    const totalSize = meta.size ? Number(meta.size) : null;
    const mimeType = meta.mimeType || "application/octet-stream";
    const filename = meta.name || "download";

    const { drive } = await getDriveClientForTenant(ctx.organizationId);
    const rangeHeader = req.headers.get("range");

    // If a Range header is present and we know the file size, do a partial response.
    if (rangeHeader && totalSize) {
      const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
      if (!match) {
        return new NextResponse("Invalid Range", { status: 416 });
      }

      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : totalSize - 1;

      if (start >= totalSize || end >= totalSize) {
        return new NextResponse("Range Not Satisfiable", {
          status: 416,
          headers: { "Content-Range": `bytes */${totalSize}` },
        });
      }

      const res = await drive.files.get(
        { fileId, alt: "media", supportsAllDrives: true },
        {
          responseType: "stream",
          headers: { Range: `bytes=${start}-${end}` },
        }
      );

      const stream = res.data as unknown as NodeJS.ReadableStream;
      const webStream = nodeToWeb(stream);
      const contentLength = end - start + 1;

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          "Content-Type": mimeType,
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Content-Length": String(contentLength),
          "Accept-Ranges": "bytes",
          "Content-Disposition": `inline; filename="${encodeURIComponent(filename)}"`,
        },
      });
    }

    // Full download (no Range header or unknown size)
    const res = await drive.files.get(
      { fileId, alt: "media", supportsAllDrives: true },
      { responseType: "stream" }
    );

    const stream = res.data as unknown as NodeJS.ReadableStream;
    const webStream = nodeToWeb(stream);

    const headers: Record<string, string> = {
      "Content-Type": mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(filename)}"`,
      "Accept-Ranges": "bytes",
    };
    if (totalSize) {
      headers["Content-Length"] = String(totalSize);
    }

    return new NextResponse(webStream, { headers });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive download error:", error);
    return NextResponse.json({ error: err.message || "Erro no download" }, { status: 500 });
  }
}

function nodeToWeb(stream: NodeJS.ReadableStream): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      stream.on("data", (chunk: Buffer) => controller.enqueue(new Uint8Array(chunk)));
      stream.on("end", () => controller.close());
      stream.on("error", (err) => controller.error(err));
    },
    cancel() {
      (stream as NodeJS.ReadableStream & { destroy?: () => void }).destroy?.();
    },
  });
}
