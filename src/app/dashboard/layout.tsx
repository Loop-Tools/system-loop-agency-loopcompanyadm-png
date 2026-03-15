import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import DashboardShell from "@/components/DashboardShell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  const [unreadCount, dbUser] = await Promise.all([
    prisma.notification.count({ where: { userId: session.user.id!, read: false } }),
    prisma.user.findUnique({ where: { id: session.user.id! }, select: { avatar: true, name: true, email: true } }),
  ]);

  const user = { ...(session.user as any), avatar: dbUser?.avatar, name: dbUser?.name, email: dbUser?.email };

  return (
    <DashboardShell user={user} unreadCount={unreadCount}>
      {children}
    </DashboardShell>
  );
}
