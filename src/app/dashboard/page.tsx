import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { STATUS_LABELS } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import { isAdminLevel } from "@/lib/roles";
import { LayoutGrid, Clock, CheckCircle2, XCircle, ClipboardList, Zap } from "lucide-react";

const STATUS_V2_MAP: Record<string, { bg: string; color: string }> = {
  PENDING:   { bg: "rgba(245,158,11,0.12)", color: "#92400e" },
  APPROVED:  { bg: "rgba(16,185,129,0.12)", color: "#065f46" },
  REJECTED:  { bg: "rgba(239,68,68,0.12)",  color: "#991b1b" },
  SCHEDULED: { bg: "rgba(6,182,212,0.12)",  color: "#164e63" },
  PUBLISHED: { bg: "rgba(59,130,246,0.12)", color: "#1e3a8a" },
};

const TASK_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendente", IN_PROGRESS: "Em andamento", IN_REVIEW: "Em revisão",
  DONE: "Concluído", FINALIZADO: "Finalizado", BLOCKED: "Bloqueado",
};

const TASK_STATUS_COLORS: Record<string, string> = {
  PENDING:     "bg-yellow-50 text-yellow-700 border-yellow-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  IN_REVIEW:   "bg-purple-50 text-purple-700 border-purple-200",
  DONE:        "bg-green-50 text-green-700 border-green-200",
  FINALIZADO:  "bg-green-100 text-green-800 border-green-300",
  BLOCKED:     "bg-red-50 text-red-700 border-red-200",
};

const cardStyle = { background: "#ffffff", border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" };

export default async function DashboardPage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const role = ctx.role;
  if (role === "COMERCIAL") redirect("/dashboard/crm");
  const isAdmin = isAdminLevel(role);
  const isCollaborator = role === "COLLABORATOR";

  const today = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });

  // ── Collaborator dashboard ────────────────────────────────────────────────
  if (isCollaborator) {
    const userId = ctx.userId;
    const [totalTasks, pendingTasks, inProgressTasks, doneTasks, recentTasks] = await Promise.all([
      ctx.db.task.count({ where: { collaboratorId: userId } }),
      ctx.db.task.count({ where: { collaboratorId: userId, status: "PENDING" } }),
      ctx.db.task.count({ where: { collaboratorId: userId, status: { in: ["IN_PROGRESS", "IN_REVIEW"] } } }),
      ctx.db.task.count({ where: { collaboratorId: userId, status: { in: ["DONE", "FINALIZADO"] } } }),
      ctx.db.task.findMany({
        where: { collaboratorId: userId },
        include: { client: { select: { name: true } } },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
    ]);

    return (
      <div className="p-4 sm:p-8">
        <div className="mb-6 sm:mb-8">
          <p className="text-[11px] font-semibold mb-1.5 uppercase tracking-widest" style={{ color: "#b870fc" }}>
            {today}
          </p>
          <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>
            Olá, {ctx.session.user.name?.split(" ")[0]}!
          </h1>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          {[
            { label: "Total de Tarefas",  value: totalTasks,      Icon: ClipboardList, accent: "#6366f1", bg: "rgba(99,102,241,0.10)" },
            { label: "Pendentes",         value: pendingTasks,    Icon: Clock,         accent: "#f59e0b", bg: "rgba(245,158,11,0.10)" },
            { label: "Em andamento",      value: inProgressTasks, Icon: Zap,           accent: "#3b82f6", bg: "rgba(59,130,246,0.10)" },
            { label: "Concluídas",        value: doneTasks,       Icon: CheckCircle2,  accent: "#10b981", bg: "rgba(16,185,129,0.10)" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl p-5" style={cardStyle}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: stat.bg }}>
                  <stat.Icon className="w-4 h-4" style={{ color: stat.accent }} />
                </div>
              </div>
              <p className="text-3xl font-bold" style={{ color: "#1a0d2c" }}>{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl overflow-hidden" style={cardStyle}>
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold" style={{ color: "#1a0d2c" }}>Tarefas Recentes</h2>
            <Link href="/dashboard/my-tasks" className="text-sm font-medium transition-opacity hover:opacity-75" style={{ color: "#b870fc" }}>
              Ver todas →
            </Link>
          </div>
          <div className="divide-y divide-slate-50">
            {recentTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between p-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 truncate">{task.title}</p>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {(task as any).client?.name ?? "—"}
                    {task.endDate && ` • ${format(new Date(task.endDate), "dd MMM yyyy", { locale: ptBR })}`}
                  </p>
                </div>
                <span className={`ml-4 text-xs font-medium px-2.5 py-1 rounded-full border ${TASK_STATUS_COLORS[task.status] ?? "bg-slate-50 text-slate-600 border-slate-200"}`}>
                  {TASK_STATUS_LABELS[task.status] ?? task.status}
                </span>
              </div>
            ))}
            {recentTasks.length === 0 && (
              <p className="text-slate-500 text-center py-8">Nenhuma tarefa atribuída ainda</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Admin / Director / Client dashboard ───────────────────────────────────
  const where = isAdmin ? {} : { userId: ctx.userId };

  const [totalContent, pendingCount, approvedCount, rejectedCount, recentContent] = await Promise.all([
    ctx.db.content.count({ where }),
    ctx.db.content.count({ where: { ...where, status: "PENDING" } }),
    ctx.db.content.count({ where: { ...where, status: { in: ["APPROVED", "SCHEDULED", "PUBLISHED"] } } }),
    ctx.db.content.count({ where: { ...where, status: "REJECTED" } }),
    ctx.db.content.findMany({
      where,
      include: { user: { select: { name: true } } },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
  ]);

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 sm:mb-8">
        <p className="text-[11px] font-semibold mb-1.5 uppercase tracking-widest" style={{ color: "#b870fc" }}>
          {today}
        </p>
        <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>
          Olá, {ctx.session.user.name?.split(" ")[0]}!
        </h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
        {[
          { label: "Total de Conteúdos", value: totalContent,  Icon: LayoutGrid,   accent: "#6366f1", bg: "rgba(99,102,241,0.10)" },
          { label: "Em Análise",         value: pendingCount,  Icon: Clock,        accent: "#f59e0b", bg: "rgba(245,158,11,0.10)" },
          { label: "Aprovados",          value: approvedCount, Icon: CheckCircle2, accent: "#10b981", bg: "rgba(16,185,129,0.10)" },
          { label: "Reprovados",         value: rejectedCount, Icon: XCircle,      accent: "#ef4444", bg: "rgba(239,68,68,0.10)" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl p-5" style={cardStyle}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: stat.bg }}>
                <stat.Icon className="w-4 h-4" style={{ color: stat.accent }} />
              </div>
            </div>
            <p className="text-3xl font-bold" style={{ color: "#1a0d2c" }}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl overflow-hidden" style={cardStyle}>
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-semibold" style={{ color: "#1a0d2c" }}>Atividade Recente</h2>
          <Link href="/dashboard/content" className="text-sm font-medium transition-opacity hover:opacity-75" style={{ color: "#b870fc" }}>
            Ver todos →
          </Link>
        </div>
        <div className="divide-y divide-slate-50">
          {recentContent.map((item) => (
            <Link
              key={item.id}
              href={`/dashboard/content/${item.id}`}
              className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate text-sm" style={{ color: "#1a0d2c" }}>{item.title}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isAdmin && `${item.user.name} • `}
                  {item.date ? format(new Date(item.date), "dd MMM yyyy", { locale: ptBR }) : "Sem data"}
                </p>
              </div>
              <span className="ml-4 text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0"
                style={(() => {
                  const s = STATUS_V2_MAP[item.status] ?? { bg: "rgba(0,0,0,0.06)", color: "#6b7280" };
                  return { background: s.bg, color: s.color };
                })()}>
                {STATUS_LABELS[item.status]}
              </span>
            </Link>
          ))}
          {recentContent.length === 0 && (
            <p className="text-slate-500 text-center py-8 text-sm">Nenhum conteúdo ainda</p>
          )}
        </div>
      </div>
    </div>
  );
}
