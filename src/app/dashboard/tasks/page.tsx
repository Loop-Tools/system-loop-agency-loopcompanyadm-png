import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";
import TasksOverviewClient from "@/components/TasksOverviewClient";

export default async function TasksPage() {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    redirect("/dashboard");
  }

  const [tasks, clients, collaborators] = await Promise.all([
    prisma.task.findMany({
      include: {
        client: { select: { id: true, name: true } },
        collaborator: { select: { id: true, name: true, avatar: true } },
        reviewer: { select: { id: true, name: true, avatar: true } },
        group: { select: { id: true, name: true, color: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { role: { in: ["COLLABORATOR", "DIRECTOR", "ADMIN"] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1a0d2c]">Tarefas</h1>
        <p className="text-slate-500 mt-1">Visão geral de todas as tarefas em andamento</p>
      </div>
      <TasksOverviewClient tasks={tasks as any} clients={clients} collaborators={collaborators} />
    </div>
  );
}
