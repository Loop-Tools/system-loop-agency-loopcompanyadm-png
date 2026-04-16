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
          source: "LOOPTOOLS",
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
          organizationId: tenant.id,
          emailVerified: true,
          resetToken: hashedResetToken,
          resetTokenExpiry: expiresAt,
        },
      });

      return { tenant, user };
    });
  } catch (e) {
    console.error("Provisioning transaction failed:", e);
    return NextResponse.json(
      { error: "Failed to provision tenant. Try a different slug." },
      { status: 500 }
    );
  }

  // ── 5. Build the welcome URL ─────────────────────────────
  const rawAppUrl =
    process.env.NEXTAUTH_URL ?? `https://${req.headers.get("host")}`;
  const appUrl = rawAppUrl.trim().replace(/\/$/, "");
  const loginUrl = `${appUrl}/reset-password?token=${plainResetToken}&welcome=1`;

  return NextResponse.json(
    {
      organizationId: result.tenant.id,
      tenantSlug: result.tenant.slug,
      userId: result.user.id,
      loginUrl,
      expiresAt: expiresAt.toISOString(),
    },
    { status: 201 }
  );
}

/**
 * Constant-time string compare.
 */
function timingSafeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}
