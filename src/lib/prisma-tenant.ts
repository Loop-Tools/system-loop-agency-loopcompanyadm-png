import type { PrismaClient } from "@prisma/client";

const TENANT_MODELS = new Set([
  "User", "ClientFolder", "ClientCollaborator", "Content", "Comment",
  "Notification", "BufferIntegration", "SocialAccount", "SocialPost",
  "Task", "TaskGroup", "TaskComment", "SubItem", "TaskAssignee", "TaskReviewer",
  "TaskActivityLog", "TaskAutomation", "TaskStatusConfig",
  "CrmContact", "CrmInteraction",
]);

const SOFT_DELETE_MODELS = new Set(["Task"]);

function applySoftDeleteFilter(model: string, where: any): any {
  if (!SOFT_DELETE_MODELS.has(model)) return where;
  if (where && Object.prototype.hasOwnProperty.call(where, "deletedAt")) return where;
  return { ...(where ?? {}), deletedAt: null };
}

function lcFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/**
 * Wraps a PrismaClient so every query against a tenant model is filtered
 * by `organizationId`. Matches the LoopTools Setup Guide, Passo 2 (Option A).
 */
export function withTenant(client: PrismaClient, organizationId: string) {
  return client.$extends({
    query: {
      $allModels: {
        async findMany({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, organizationId };
          }
          args.where = applySoftDeleteFilter(model, args.where);
          return query(args);
        },
        async findFirst({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, organizationId };
          }
          args.where = applySoftDeleteFilter(model, args.where);
          return query(args);
        },
        async findUnique({ model, args, query }) {
          const result = await query(args);
          if (TENANT_MODELS.has(model) && result && (result as any).organizationId !== organizationId) {
            return null;
          }
          if (SOFT_DELETE_MODELS.has(model) && result && (result as any).deletedAt) {
            return null;
          }
          return result;
        },
        async create({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            (args.data as any).organizationId = organizationId;
          }
          return query(args);
        },
        async createMany({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            if (Array.isArray(args.data)) {
              args.data = args.data.map((d: any) => ({ ...d, organizationId }));
            } else {
              (args.data as any).organizationId = organizationId;
            }
          }
          return query(args);
        },
        async update({ model, args, query }) {
          if (TENANT_MODELS.has(model) && args.where) {
            const existing = await (client as any)[lcFirst(model)].findUnique({ where: args.where });
            if (existing && (existing as any).organizationId !== organizationId) {
              throw new Error("Cross-tenant access denied");
            }
          }
          return query(args);
        },
        async updateMany({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, organizationId };
          }
          args.where = applySoftDeleteFilter(model, args.where);
          return query(args);
        },
        async delete({ model, args, query }) {
          if (TENANT_MODELS.has(model) && args.where) {
            const existing = await (client as any)[lcFirst(model)].findUnique({ where: args.where });
            if (existing && (existing as any).organizationId !== organizationId) {
              throw new Error("Cross-tenant access denied");
            }
          }
          return query(args);
        },
        async deleteMany({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, organizationId };
          }
          return query(args);
        },
        async count({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            args.where = { ...args.where, organizationId };
          }
          args.where = applySoftDeleteFilter(model, args.where);
          return query(args);
        },
        async aggregate({ model, args, query }) {
          if (TENANT_MODELS.has(model)) {
            (args as any).where = { ...(args as any).where, organizationId };
          }
          (args as any).where = applySoftDeleteFilter(model, (args as any).where);
          return query(args);
        },
      },
    },
  });
}

export type TenantPrismaClient = ReturnType<typeof withTenant>;
