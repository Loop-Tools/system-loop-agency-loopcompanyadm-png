import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { broadcaster, type SSEEvent } from "@/lib/sse";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const organizationId = (session.user as any).organizationId as string;
  if (!organizationId) {
    return new Response("No tenant", { status: 403 });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection event
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "connected" })}\n\n`));

      // Heartbeat every 30s to keep the connection alive
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: heartbeat\n\n`));
        } catch {
          clearInterval(heartbeat);
        }
      }, 30000);

      // Subscribe to events for this tenant
      unsubscribe = broadcaster.subscribe(organizationId, (event: SSEEvent) => {
        try {
          const data = JSON.stringify({ type: event.type, ...event.payload });
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        } catch {
          // Client disconnected
        }
      });

      // Cleanup on abort (client disconnects)
      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe?.();
        try { controller.close(); } catch {}
      });
    },
    cancel() {
      unsubscribe?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
