import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";
import OperationalCalendar from "@/components/OperationalCalendar";

export default async function OperationalCalendarPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!isAdminLevel((session.user as any).role)) redirect("/dashboard");

  const [clients, internalUsers] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { role: { in: ["ADMIN", "DIRECTOR", "COLLABORATOR"] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const contents = await prisma.content.findMany({
    select: {
      id: true, title: true, status: true, scheduledAt: true, date: true,
      userId: true, user: { select: { id: true, name: true } },
    },
    orderBy: { date: "asc" },
  });

  const tasks = await prisma.task.findMany({
    select: {
      id: true, title: true, type: true, status: true, startDate: true, endDate: true,
      clientId: true, client: { select: { id: true, name: true } },
      collaborator: { select: { id: true, name: true } },
    },
    orderBy: { startDate: "asc" },
  });

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>Calendário Operacional</h1>
        <p className="text-slate-500 text-sm mt-1">Visão geral de conteúdos e tarefas de todos os clientes</p>
      </div>
      <OperationalCalendar clients={clients} contents={contents as any} tasks={tasks as any} internalUsers={internalUsers} />
    </div>
  );
}
