import { auth } from "@/lib/auth";
import { prisma, prismaRaw, tenantDb } from "@/lib/db";
import type { TenantPrismaClient } from "@/lib/prisma-tenant";

export interface TenantContext {
  session: any;
  userId: string;
  organizationId: string;
  role: string;
  db: TenantPrismaClient;
}

/**
 * Get the tenant context for the current request.
 * Returns null if not authenticated.
 * The `db` is a Prisma client scoped to the tenant — all queries are isolated.
 */
export async function getTenantContext(): Promise<TenantContext | null> {
  const session = await auth();
  if (!session?.user) return null;

  const userId = session.user.id!;
  const organizationId = (session.user as any).organizationId as string;
  const role = (session.user as any).role as string;

  if (!organizationId) return null;

  return {
    session,
    userId,
    organizationId,
    role,
    db: tenantDb(organizationId),
  };
}

/**
 * Get tenant context or throw 401.
 * Use in API routes for cleaner code.
 */
export async function requireTenantContext(): Promise<TenantContext> {
  const ctx = await getTenantContext();
  if (!ctx) throw new Error("Unauthorized");
  return ctx;
}

/**
 * Get tenant branding/config from database.
 * Uses the raw prisma client (no tenant filter needed — querying by ID).
 */
export async function getTenantConfig(organizationId: string) {
  return prismaRaw.tenant.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      primaryColor: true,
      darkBg: true,
      plan: true,
      maxUsers: true,
      maxContents: true,
      maxStorageMb: true,
      onboardingComplete: true,
      active: true,
      whatsappPhoneNumberId: true,
      whatsappLangCode: true,
    },
  });
}
