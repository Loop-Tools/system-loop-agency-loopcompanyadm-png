import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import NotificationsClient from "@/components/NotificationsClient";

export default async function NotificationsPage({ searchParams }: { searchParams: { filter?: string } }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id! },
    include: {
      content: { select: { id: true, title: true } },
      task: { select: { id: true, title: true, clientId: true } },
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
