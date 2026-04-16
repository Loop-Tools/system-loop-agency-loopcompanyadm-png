import { NextRequest, NextResponse } from "next/server";
import { encode } from "@auth/core/jwt";
import { validateMagicToken } from "@/lib/magic-token";
import { rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const SECRET = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "";

/**
 * GET /api/auth/magic?token=xxx&redirect=/dashboard/content/abc
 *
 * Validates a magic token, creates a NextAuth-compatible JWT session
 * cookie, and redirects the client to the content page.
 */
export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(`magic:${ip}`, 15, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Muitas tentativas. Tente novamente em 15 minutos." }, { status: 429 });
  }

  const token = req.nextUrl.searchParams.get("token");
  const redirectParam = req.nextUrl.searchParams.get("redirect") || "/dashboard/content";

  if (!token) {
    return redirectToLogin(req, "missing_token");
  }

  const user = await validateMagicToken(token);
  if (!user) {
    return redirectToLogin(req, "magic_expired");
  }

  // Validate redirect is a safe relative path
  const redirect = redirectParam.startsWith("/dashboard/") ? redirectParam : "/dashboard/content";

  // Build the same JWT payload that NextAuth's jwt callback produces
  const jwtPayload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatar: user.avatar,
    organizationId: user.organizationId,
    isSuperAdmin: user.isSuperAdmin,
  };

  const sessionToken = await encode({
    token: jwtPayload,
    secret: SECRET,
    salt: getCookieName(req),
  });

  const baseUrl = req.nextUrl.origin;
  const response = NextResponse.redirect(new URL(redirect, baseUrl));

  const isSecure = req.nextUrl.protocol === "https:";
  response.cookies.set(getCookieName(req), sessionToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60, // 30 days (match NextAuth default)
  });

  return response;
}

function getCookieName(req: NextRequest): string {
  const isSecure = req.nextUrl.protocol === "https:";
  return isSecure ? "__Secure-authjs.session-token" : "authjs.session-token";
}

function redirectToLogin(req: NextRequest, error: string) {
  const url = new URL("/login", req.nextUrl.origin);
  url.searchParams.set("error", error);
  return NextResponse.redirect(url);
}
