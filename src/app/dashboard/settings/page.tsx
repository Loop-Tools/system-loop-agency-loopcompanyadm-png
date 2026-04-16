import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import SettingsClient from "@/components/SettingsClient";

export default async function SettingsPage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const isAdmin = ctx.role === "ADMIN" || ctx.role === "DIRECTOR";

  const [tenant, teamCount] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: ctx.organizationId },
      select: {
        id: true, name: true, slug: true, logoUrl: true,
        primaryColor: true, darkBg: true,
        plan: true, planExpiresAt: true,
        stripeSubscriptionId: true,
        maxUsers: true, maxContents: true, maxStorageMb: true,
      },
    }),
    prisma.user.count({ where: { organizationId: ctx.organizationId } }),
  ]);

  return (
    <SettingsClient
      profile={{
        id: ctx.userId,
        name: ctx.session.user.name ?? "",
        email: ctx.session.user.email ?? "",
        role: ctx.role,
        avatar: (ctx.session.user as any).avatar ?? null,
      }}
      isAdmin={isAdmin}
      tenant={tenant ? {
        name: tenant.name,
        slug: tenant.slug,
        logoUrl: tenant.logoUrl,
        primaryColor: tenant.primaryColor,
        darkBg: tenant.darkBg,
        plan: tenant.plan,
        planExpiresAt: tenant.planExpiresAt?.toISOString() ?? null,
        hasSubscription: !!tenant.stripeSubscriptionId,
        maxUsers: tenant.maxUsers,
        maxContents: tenant.maxContents,
        maxStorageMb: tenant.maxStorageMb,
        currentUsers: teamCount,
      } : undefined}
    />
  );
}
