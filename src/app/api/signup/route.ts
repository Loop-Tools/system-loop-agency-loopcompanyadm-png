import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { rateLimit } from "@/lib/rateLimit";
import { generateUniqueSlug } from "@/lib/slug";
import { sendVerificationEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "unknown";
    if (!rateLimit(`signup:${ip}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Demasiadas tentativas. Aguarda 1 hora." }, { status: 429 });
    }

    const body = await req.json();
    const { name, email, password, companyName } = body;

    if (!name || !email || !password || !companyName) {
      return NextResponse.json({ error: "Todos os campos são obrigatórios." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "A senha deve ter pelo menos 8 caracteres." }, { status: 400 });
    }

    // Check if email already exists as an ADMIN in another tenant
    const existing = await prisma.user.findFirst({
      where: { email: (email as string).trim().toLowerCase(), role: "ADMIN" },
    });
    if (existing) {
      return NextResponse.json({ error: "Já existe uma conta com este email." }, { status: 409 });
    }

    const slug = await generateUniqueSlug(companyName);
    const hashed = await bcrypt.hash(password, 10);

    // Generate verification token
    const verifyToken = crypto.randomBytes(32).toString("hex");
    const hashedVerifyToken = crypto.createHash("sha256").update(verifyToken).digest("hex");
    const verifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create Tenant + Admin User atomically
    const result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          name: companyName.trim(),
          slug,
          plan: "TRIAL",
          planExpiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          maxUsers: 3,
          maxContents: 20,
          maxStorageMb: 100,
        },
      });

      // Try with verification fields first, fall back without if columns don't exist yet
      let user;
      try {
        user = await tx.user.create({
          data: {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashed,
            role: "ADMIN",
            organizationId: tenant.id,
            emailVerified: false,
            verificationToken: hashedVerifyToken,
            verificationTokenExpiry: verifyExpiry,
          },
        });
      } catch {
        user = await tx.user.create({
          data: {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashed,
            role: "ADMIN",
            organizationId: tenant.id,
          },
        });
      }

      return { tenant, user };
    });

    // Send verification email (non-blocking)
    const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const verifyLink = `${appUrl}/verify-email?token=${verifyToken}`;
    sendVerificationEmail({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      verifyLink,
    }).catch(err => console.error("Failed to send verification email:", err));

    return NextResponse.json({
      ok: true,
      tenantSlug: result.tenant.slug,
    }, { status: 201 });
  } catch (e) {
    console.error("Signup error:", e);
    return NextResponse.json({ error: "Erro ao criar conta. Tente novamente." }, { status: 500 });
  }
}
