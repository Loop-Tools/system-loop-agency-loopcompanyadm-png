import { PrismaClient } from "@prisma/client";
import { withTenant, type TenantPrismaClient } from "./prisma-tenant";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaTenant: TenantPrismaClient | undefined;
};

const raw =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV !== "production" ? ["query"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = raw;

const envOrgId = process.env.NEXT_PUBLIC_ORGANIZATION_ID;

export const prismaRaw = raw;

/**
 * When NEXT_PUBLIC_ORGANIZATION_ID is set (LoopTools fork-per-buyer mode)
 * every query through `prisma` is auto-scoped to that org.
 * Otherwise `prisma` is the raw client and per-request scoping is applied
 * via `tenantDb(orgId)` from the session in getTenantContext().
 */
export const prisma: PrismaClient = envOrgId
  ? ((globalForPrisma.prismaTenant ??= withTenant(raw, envOrgId)) as unknown as PrismaClient)
  : raw;

/** Back-compat factory used by getTenantContext() in multi-tenant mode. */
export function tenantDb(organizationId: string): TenantPrismaClient {
  return withTenant(raw, organizationId);
}
