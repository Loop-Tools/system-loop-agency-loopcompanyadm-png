import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { generateUniqueSlug } from "@/lib/slug";

/**
 * POST /api/looptools/provision
 *
 * Provisioning endpoint called by the LoopTools marketplace when
 * someone "acquires" this system. Creates a fresh Tenant + ADMIN
 * User and returns a one-shot login URL the buyer uses to set
 * their password and enter their new instance.
 *
 * Auth: bearer token shared with LoopTools via env var
 *       LOOPTOOLS_PROVISION_SECRET. The token is checked with
 *       a constant-time comparison so timing attacks can't probe
 *       the value.
 *
 * Request body:
 *   {
 *     "buyerEmail": "ana@pixel.agency",
 *     "buyerName":  "Ana Ribeiro",
 *     "orgName":    "Pixel Agency",
 *     "orgSlug":    "pixel"            // optional, derived from orgName
 *   }
 *
 * Response 201:
 *   {
 *     "tenantId":  "clxxx...",
 *     "tenantSlug": "pixel",
 *     "userId":    "clxxx...",
 *     "loginUrl":  "https://app.looptools.io/reset-password?token=...&welcome=1",
 *     "expiresAt": "2026-04-11T01:23:45.000Z"
 *   }
 *
 * Response codes:
 *   - 201 success
 *   - 400 missing or invalid fields
 *   - 401 missing/wrong bearer
 *   - 409 the requested orgSlug already belongs to another tenant
 *   - 500 unexpected
 */
export async function POST(req: NextRequest) {
  // ── 1. Auth ────────────────────────────────────────────────
  const expected = process.env.LOOPTOOLS_PROVISION_SECRET;
  if (!expected) {
    console.error("LOOPTOOLS_PROVISION_SECRET is not set");
    return NextResponse.json(
      { error: "Provisioning is not configured on this instance." },
      { status: 500 }
    );
  }

  const header = req.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ")
    ? header.slice("Bearer ".length).trim()
    : "";

  if (!provided || !timingSafeEqual(provided, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── 2. Validate body ──────────────────────────────────────
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { buyerEmail, buyerName, orgName, orgSlug } = (body ?? {}) as {
    buyerEmail?: string;
    buyerName?: string;
    orgName?: string;
    orgSlug?: string;
  };

  if (!buyerEmail || !buyerName || !orgName) {
    return NextResponse.json(
      { error: "buyerEmail, buyerName and orgName are required." },
      { status: 400 }
    );
  }

  const email = buyerEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email." }, { status: 400 });
  }

  // ── 3. Resolve a unique slug ──────────────────────────────
  // If the caller passed an orgSlug we trust it but still ensure
  // it's unique — if it collides, fall back to generating from
  // the org name.
  let finalSlug: string;
  if (orgSlug && /^[a-z0-9-]+$/.test(orgSlug)) {
    const collision = await prisma.tenant.findUnique({
      where: { slug: orgSlug },
    });
    if (collision) {
      return NextResponse.json(
        {
          error: `Slug "${orgSlug}" is already taken.`,
          code: "slug_taken",
        },
        { status: 409 }
      );
    }
    finalSlug = orgSlug;
  } else {
    finalSlug = await generateUniqueSlug(orgName);
  }

  // ── 4. Create tenant + admin user + reset token ──────────
  // We populate `resetToken` (NOT `verificationToken`) and
  // `emailVerified = true` so the buyer can land on the
  // existing /reset-password page to set their password and
  // log in immediately. The throwaway hashed password makes
  // the account effectively unusable until they finish the flow.
  const plainResetToken = crypto.randomBytes(32).toString("hex");
  const hashedResetToken = crypto
    .createHash("sha256")
    .update(plainResetToken)
    .digest("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

  const throwawayPassword = await bcrypt.hash(
    crypto.randomBytes(32).toString("hex"),
    10
  );

  let result;
  try {
    result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: orgName.trim(),
          slug: finalSlug,
          plan: "TRIAL",
          planExpiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          maxUsers: 5,
          maxContents: 50,
          maxStorageMb: 500,
          onboardingComplete: false,
          active: true,
        },
      });

      const user = await tx.user.create({
        data: {
          name: buyerName.trim(),
          email,
          password: throwawayPassword,
          role: "ADMIN",
          tenantId: tenant.id,
          emailVerified: true,
          resetToken: hashedResetToken,
          resetTokenExpiry: expiresAt,
        },
      });

      return { tenant, user };
    });
  } catch (e) {
    // Most likely a unique-violation on (email, tenantId) — but
    // since we just created the tenant, that means the same email
    // is already an ADMIN here, which can't actually happen on a
    // brand-new tenant. Log it and 500.
    console.error("Provisioning transaction failed:", e);
    return NextResponse.json(
      { error: "Failed to provision tenant. Try a different slug." },
      { status: 500 }
    );
  }

  // ── 5. Build the welcome URL ─────────────────────────────
  // .trim() defends against env vars accidentally saved with a
  // trailing newline (which happened in production once and broke
  // the URL).
  const rawAppUrl =
    process.env.NEXTAUTH_URL ?? `https://${req.headers.get("host")}`;
  const appUrl = rawAppUrl.trim().replace(/\/$/, "");
  const loginUrl = `${appUrl}/reset-password?token=${plainResetToken}&welcome=1`;

  return NextResponse.json(
    {
      tenantId: result.tenant.id,
      tenantSlug: result.tenant.slug,
      userId: result.user.id,
      loginUrl,
      expiresAt: expiresAt.toISOString(),
    },
    { status: 201 }
  );
}

/**
 * Constant-time string compare. Falls back to false on length
 * mismatch (which is itself constant-time-safe because we don't
 * branch on contents).
 */
function timingSafeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}
