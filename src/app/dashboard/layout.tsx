import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import DashboardShellV2 from "@/components/DashboardShellV2";
import PlanBanner from "@/components/PlanBanner";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const [unreadCount, dbUser, tenant] = await Promise.all([
    ctx.db.notification.count({ where: { userId: ctx.userId, read: false } }),
    ctx.db.user.findUnique({ where: { id: ctx.userId }, select: { avatar: true, name: true, email: true, tenantId: true } }),
    ctx.db.tenant.findUnique({ where: { id: ctx.tenantId }, select: { plan: true, planExpiresAt: true, stripeSubscriptionId: true } }),
  ]);

  const user = { ...(ctx.session.user as any), avatar: dbUser?.avatar, name: dbUser?.name, email: dbUser?.email };
  const isAdmin = ctx.role === "ADMIN" || ctx.role === "DIRECTOR";

  return (
    <DashboardShellV2 user={user} unreadCount={unreadCount}>
      {isAdmin && tenant && (
        <PlanBanner plan={tenant.plan} hasSubscription={!!tenant.stripeSubscriptionId} planExpiresAt={tenant.planExpiresAt?.toISOString() ?? null} />
      )}
      {children}
    </DashboardShellV2>
  );
}
