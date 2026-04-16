import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";
import TasksTrashClient from "@/components/TasksTrashClient";

export default async function TasksTrashPage() {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    redirect("/dashboard");
  }

  const tasks = await ctx.db.task.findMany({
    where: { deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
    select: {
      id: true,
      title: true,
      type: true,
      status: true,
      deletedAt: true,
      deletedById: true,
      client: { select: { id: true, name: true } },
      collaborator: { select: { id: true, name: true } },
      group: { select: { id: true, name: true, color: true } },
    },
  });

  const userIds = Array.from(new Set(tasks.map((t) => t.deletedById).filter((v): v is string => Boolean(v))));
  const users = userIds.length > 0
    ? await ctx.db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const initialItems = tasks.map((t) => ({
    ...t,
    deletedAt: t.deletedAt ? t.deletedAt.toISOString() : null,
    deletedByName: t.deletedById ? userMap.get(t.deletedById) ?? null : null,
  }));

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href="/dashboard/tasks"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-[#1a0d2c] mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar para Tarefas
          </Link>
          <h1 className="text-2xl font-bold text-[#1a0d2c]">Lixeira</h1>
          <p className="text-slate-500 mt-1">
            Tarefas excluídas. Restaure ou apague permanentemente.
          </p>
        </div>
      </div>
      <TasksTrashClient initialItems={initialItems} />
    </div>
  );
}
