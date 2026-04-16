import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import DashboardShellV2 from "@/components/DashboardShellV2";
import PlanBanner from "@/components/PlanBanner";
import AICustomizerFloat from "@/components/AICustomizerFloat";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const [unreadCount, dbUser, tenant] = await Promise.all([
    ctx.db.notification.count({ where: { userId: ctx.userId, read: false } }),
    ctx.db.user.findUnique({ where: { id: ctx.userId }, select: { avatar: true, name: true, email: true, organizationId: true } }),
    ctx.db.tenant.findUnique({ where: { id: ctx.organizationId }, select: { plan: true, planExpiresAt: true, stripeSubscriptionId: true, source: true } }),
  ]);

  const user = { ...(ctx.session.user as any), avatar: dbUser?.avatar, name: dbUser?.name, email: dbUser?.email };
  const isAdmin = ctx.role === "ADMIN" || ctx.role === "DIRECTOR";
  const isLoopToolsTenant = tenant?.source === "LOOPTOOLS";

  return (
    <DashboardShellV2 user={user} unreadCount={unreadCount}>
      {isAdmin && tenant && (
        <PlanBanner plan={tenant.plan} hasSubscription={!!tenant.stripeSubscriptionId} planExpiresAt={tenant.planExpiresAt?.toISOString() ?? null} />
      )}
      {children}
      {isLoopToolsTenant && isAdmin && <AICustomizerFloat />}
    </DashboardShellV2>
  );
}
