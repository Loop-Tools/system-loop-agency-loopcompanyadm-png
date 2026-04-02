import { auth } from "@/lib/auth";
import { tenantDb, TenantPrismaClient } from "@/lib/prisma-tenant";
import { prisma } from "@/lib/db";

export interface TenantContext {
  session: any;
  userId: string;
  tenantId: string;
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
  const tenantId = (session.user as any).tenantId as string;
  const role = (session.user as any).role as string;

  if (!tenantId) return null;

  return {
    session,
    userId,
    tenantId,
    role,
    db: tenantDb(tenantId),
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
export async function getTenantConfig(tenantId: string) {
  return prisma.tenant.findUnique({
    where: { id: tenantId },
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
