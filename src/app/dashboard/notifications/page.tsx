import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import NotificationsClient from "@/components/NotificationsClient";

export default async function NotificationsPage({ searchParams }: { searchParams: { filter?: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const notifications = await ctx.db.notification.findMany({
    where: { userId: ctx.userId },
    include: {
      content: { select: { id: true, title: true, user: { select: { id: true, name: true } } } },
      task: { select: { id: true, title: true, clientId: true, client: { select: { id: true, name: true } } } },
    },
    orderBy: [{ read: "asc" }, { createdAt: "desc" }],
    take: 100,
  });

  const filter = searchParams.filter === "mentions" ? "mentions" : "all";

  return (
    <div className="p-4 sm:p-8 max-w-2xl mx-auto">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-[#1a0d2c]">Notificações</h1>
        <p className="text-slate-500 mt-1">Atualizações e menções</p>
      </div>
      <NotificationsClient notifications={notifications as any} filter={filter} />
    </div>
  );
}
