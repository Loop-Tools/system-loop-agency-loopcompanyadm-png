import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import OperationalView from "@/components/OperationalView";
import Link from "next/link";
import { CalendarDays } from "lucide-react";

export default async function OperationalPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if ((session.user as any).role !== "ADMIN") redirect("/dashboard");

  const [clients, collaborators] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { role: "COLLABORATOR" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const rawContents = await prisma.content.findMany({
    select: { id: true, title: true, userId: true, status: true, scheduledAt: true },
    orderBy: { date: "desc" },
  });
  const contents = rawContents.map((c) => ({
    ...c,
    scheduledAt: c.scheduledAt ? c.scheduledAt.toISOString() : null,
  }));

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>Operacional</h1>
          <p className="text-slate-500 text-sm mt-1">Gestão de tarefas por cliente</p>
        </div>
        <Link href="/dashboard/operational/calendar"
          className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-slate-600 whitespace-nowrap">
          <CalendarDays className="w-4 h-4" /> Ver Calendário
        </Link>
      </div>
      <OperationalView clients={clients} collaborators={collaborators} contents={contents} />
    </div>
  );
}
