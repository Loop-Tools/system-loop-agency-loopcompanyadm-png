import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./db";

/**
 * Models that have a tenantId column.
 * Used to auto-inject tenantId in queries and creates.
 */
const TENANT_MODELS = new Set([
  "User", "ClientFolder", "ClientCollaborator", "Content", "Comment",
  "Notification", "BufferIntegration", "Task", "TaskGroup", "TaskComment",
  "SubItem", "TaskAssignee", "TaskActivityLog", "TaskAutomation", "TaskStatusConfig",
  "CrmContact", "CrmInteraction",
]);

/**
 * Creates a Prisma client scoped to a specific tenant.
 * All queries automatically include `tenantId` in the WHERE clause.
 * All creates automatically set `tenantId` in the data.
 */
export function tenantDb(tenantId: string) {
  return prisma.$extends({
    query: {
      $allModels: {
        async findMany({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async findFirst({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async findUnique({ model, args, query }) {
          // findUnique uses unique fields, so we verify AFTER fetch
          const result = await query(args);
          if (TENANT_MODELS.has(model) && result && (result as any).tenantId !== tenantId) {
            return null; // Block cross-tenant access
          }
          return result;
        },
        async create({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            (args.data as any).tenantId = tenantId;
          }
          return query(args);
        },
        async createMany({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            if (Array.isArray(args.data)) {
              args.data = args.data.map((d: any) => ({ ...d, tenantId }));
            } else {
              (args.data as any).tenantId = tenantId;
            }
          }
          return query(args);
        },
        async update({ model, args, query }) {
          // Verify the record belongs to this tenant before updating
          if (TENANT_MODELS.has(model) && args.where) {
            const existing = await (prisma as any)[lcFirst(model)].findUnique({ where: args.where });
            if (existing && (existing as any).tenantId !== tenantId) {
              throw new Error("Cross-tenant access denied");
            }
          }
          return query(args);
        },
        async updateMany({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async delete({ model, args, query }) {
          if (TENANT_MODELS.has(model) && args.where) {
            const existing = await (prisma as any)[lcFirst(model)].findUnique({ where: args.where });
            if (existing && (existing as any).tenantId !== tenantId) {
              throw new Error("Cross-tenant access denied");
            }
          }
          return query(args);
        },
        async deleteMany({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async count({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, tenantId };
          }
          return query(args);
        },
        async aggregate({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            (args as any).where = { ...(args as any).where, tenantId };
          }
          return query(args);
        },
      },
    },
  });
}

function lcFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Type alias for the tenant-scoped Prisma client */
export type TenantPrismaClient = ReturnType<typeof tenantDb>;
