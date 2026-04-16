import { redirect } from "next/navigation";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel, TASK_ASSIGNABLE_ROLES } from "@/lib/roles";
import TasksOverviewClient from "@/components/TasksOverviewClient";

export default async function TasksPage() {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    redirect("/dashboard");
  }

  const [tasks, clients, collaborators] = await Promise.all([
    ctx.db.task.findMany({
      include: {
        client: { select: { id: true, name: true } },
        collaborator: { select: { id: true, name: true, avatar: true } },
        reviewers: { include: { user: { select: { id: true, name: true, avatar: true } } } },
        group: { select: { id: true, name: true, color: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    ctx.db.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    ctx.db.user.findMany({
      where: { role: { in: [...TASK_ASSIGNABLE_ROLES] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const trashCount = await ctx.db.task.count({ where: { deletedAt: { not: null } } });

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1a0d2c]">Tarefas</h1>
          <p className="text-slate-500 mt-1">Visão geral de todas as tarefas em andamento</p>
        </div>
        <Link
          href="/dashboard/tasks/trash"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200"
        >
          <Trash2 className="w-4 h-4" />
          Lixeira
          {trashCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
              {trashCount}
            </span>
          )}
        </Link>
      </div>
      <TasksOverviewClient tasks={tasks as any} clients={clients} collaborators={collaborators} />
    </div>
  );
}
