/**
 * LoopTools bootstrap admin — Passo 4 do LoopTools Setup Guide.
 *
 * Corre no build, idempotente. Lê as env vars injectadas pelo LoopTools
 * (`NEXT_PUBLIC_ORGANIZATION_*` + `INITIAL_ADMIN_*`) e garante que existe:
 *
 *   1. Um `Tenant` com id = NEXT_PUBLIC_ORGANIZATION_ID.
 *   2. Um `User` admin com email = INITIAL_ADMIN_EMAIL, password hash,
 *      role ADMIN, ligado a esse tenant.
 *
 * Se qualquer var faltar, faz skip silencioso (útil em builds locais).
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

async function bootstrap() {
  const organizationId = process.env.NEXT_PUBLIC_ORGANIZATION_ID;
  const orgName = process.env.NEXT_PUBLIC_ORGANIZATION_NAME;
  const orgSlug = process.env.NEXT_PUBLIC_ORGANIZATION_SLUG;
  const email = process.env.INITIAL_ADMIN_EMAIL;
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  const name = process.env.INITIAL_ADMIN_NAME;

  if (!organizationId || !email || !password) {
    console.log("[bootstrap-admin] Skipping (missing ORGANIZATION_ID/INITIAL_ADMIN vars).");
    return;
  }

  const prisma = new PrismaClient();

  try {
    await prisma.tenant.upsert({
      where: { id: organizationId },
      update: {},
      create: {
        id: organizationId,
        name: orgName ?? "Minha Organização",
        slug: orgSlug ?? organizationId.slice(0, 12).toLowerCase(),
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

    const existing = await prisma.user.findFirst({
      where: { email, organizationId },
    });
    if (existing) {
      console.log(`[bootstrap-admin] Admin já existe (${email}), skip.`);
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name ?? email,
        role: "ADMIN",
        organizationId,
        emailVerified: true,
      },
    });
    console.log(`[bootstrap-admin] Admin criado: ${email} @ ${organizationId}`);
  } finally {
    await prisma.$disconnect();
  }
}

bootstrap().catch((e) => {
  console.error("[bootstrap-admin] Erro:", e);
  process.exit(1);
});
