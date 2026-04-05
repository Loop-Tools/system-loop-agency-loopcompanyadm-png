import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import DashboardShellV2 from "@/components/DashboardShellV2";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const [unreadCount, dbUser] = await Promise.all([
    ctx.db.notification.count({ where: { userId: ctx.userId, read: false } }),
    ctx.db.user.findUnique({ where: { id: ctx.userId }, select: { avatar: true, name: true, email: true, tenantId: true } }),
  ]);

  const user = { ...(ctx.session.user as any), avatar: dbUser?.avatar, name: dbUser?.name, email: dbUser?.email };

  return (
    <DashboardShellV2 user={user} unreadCount={unreadCount}>
      {children}
    </DashboardShellV2>
  );
}
