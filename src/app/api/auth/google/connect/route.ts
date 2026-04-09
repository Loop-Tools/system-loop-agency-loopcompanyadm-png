import { NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { getTenantContext } from "@/lib/tenant";
import { getAuthUrl } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/google/connect
 * Only ADMIN can connect a Drive to the tenant. Generates an opaque random
 * `state`, stores it in an httpOnly cookie, and redirects to Google's
 * consent screen.
 */
export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) {
    return NextResponse.redirect(new URL("/login", process.env.NEXTAUTH_URL || "http://localhost:3000"));
  }
  if (ctx.role !== "ADMIN") {
    return NextResponse.json({ error: "Apenas ADMIN pode conectar o Drive" }, { status: 403 });
  }

  const state = crypto.randomBytes(24).toString("hex");
  cookies().set("drive_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10, // 10 min
  });

  const url = getAuthUrl(state);
  return NextResponse.redirect(url);
}
