import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  // Only check mutating methods on API routes
  if (req.nextUrl.pathname.startsWith("/api/") && ["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    // Skip webhook endpoint (Stripe sends without origin)
    if (req.nextUrl.pathname.startsWith("/api/stripe/webhook")) return NextResponse.next();
    // Skip cron endpoints (server-to-server)
    if (req.nextUrl.pathname.startsWith("/api/cron/")) return NextResponse.next();

    const origin = req.headers.get("origin");
    const host = req.headers.get("host");

    // Server-to-server requests (no origin header) are allowed
    if (!origin || !host) return NextResponse.next();

    try {
      const originHost = new URL(origin).host;
      const hostClean = host.replace(/^www\./, "");
      const originClean = originHost.replace(/^www\./, "");
      if (originClean !== hostClean && !originClean.endsWith("." + hostClean)) {
        return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
