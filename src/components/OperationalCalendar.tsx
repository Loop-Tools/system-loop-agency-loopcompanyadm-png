"use client";
import { useState, useEffect } from "react";
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  isSameDay, addMonths, subMonths, isToday,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, FileText, ClipboardList } from "lucide-react";
import Link from "next/link";
import { TaskDetailSlideOver } from "./operational/TaskDetailSlideOver";
import type { Task, Person } from "./operational/types";
import type { MentionUser } from "./CommentInput";
import LoopSpinner from "@/components/LoopSpinner";

const STATUS_DOT: Record<string, string> = {
  PENDING: "#f59e0b", APPROVED: "#10b981", SCHEDULED: "#3b82f6",
  PUBLISHED: "#8b5cf6", REJECTED: "#ef4444",
  ADMIN_REVIEW: "#60a5fa", CLIENT_REVIEW: "#a78bfa",
  CLIENT_APPROVED: "#34d399", CLIENT_REJECTED: "#f87171",
};

const TASK_TYPE_COLORS: Record<string, string> = {
  GRAVACAO: "#8b5cf6", EDICAO_VIDEO: "#3b82f6", BLOG: "#f59e0b",
  DESIGN: "#ec4899", COPY: "#14b8a6", SOCIAL_MEDIA: "#f97316", OUTRO: "#94a3b8",
};
const TASK_TYPES: Record<string, string> = {
  GRAVACAO: "Grav.", EDICAO_VIDEO: "Edição", BLOG: "Blog",
  DESIGN: "Design", COPY: "Copy", SOCIAL_MEDIA: "Social", OUTRO: "Outro",
};

interface Client { id: string; name: string; }
interface ContentItem {
  id: string; title: string; status: string; scheduledAt: string | null; date: string;
  userId: string; user: { id: string; name: string };
}
interface TaskItem {
  id: string; title: string; type: string; status: string;
  startDate: string | null; endDate: string | null;
  clientId: string; client: { id: string; name: string };
  collaborator: { id: string; name: string } | null;
}

interface Props { clients: Client[]; contents: ContentItem[]; tasks: TaskItem[]; internalUsers: Person[]; }

export default function OperationalCalendar({ clients, contents, tasks, internalUsers }: Props) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [filterClientId, setFilterClientId] = useState<string>("all");
  const [showType, setShowType] = useState<"all" | "content" | "tasks">("all");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [mentionUsers, setMentionUsers] = useState<MentionUser[]>([]);

  useEffect(() => {
    fetch("/api/users/mentionable").then(r => r.json()).then(data => {
      if (Array.isArray(data)) setMentionUsers(data);
    }).catch(() => {});
  }, []);

  async function openTaskDetail(task: TaskItem) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}`);
      if (res.ok) setSelectedTask(await res.json());
    } finally { setLoadingDetail(false); }
  }

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const firstDayOfWeek = getDay(startOfMonth(currentMonth)); // 0=Sun
  const startOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1; // Mon-start

  function contentsForDay(day: Date) {
    return contents.filter((c) => {
      if (!c.scheduledAt && !c.date) return false;
      const d = c.scheduledAt ? new Date(c.scheduledAt) : new Date(c.date!);
      if (!isSameDay(d, day)) return false;
      if (filterClientId !== "all" && c.userId !== filterClientId) return false;
      return true;
    });
  }

  function tasksForDay(day: Date) {
    return tasks.filter((t) => {
      if (!t.startDate) return false;
      const start = new Date(t.startDate);
      const end = t.endDate ? new Date(t.endDate) : start;
      if (day < start || day > end) return false;
      if (filterClientId !== "all" && t.clientId !== filterClientId) return false;
      return true;
    });
  }

  const WEEK_DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

  return (
    <>
    <div>
      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
        {/* Month nav */}
        <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-100 px-3 py-2">
          <button onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
            className="p-1 rounded-lg hover:bg-slate-100 transition-colors text-slate-500">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-semibold text-[#1a0d2c] min-w-[130px] text-center text-sm">
            {format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR })}
          </span>
          <button onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
            className="p-1 rounded-lg hover:bg-slate-100 transition-colors text-slate-500">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Client filter */}
        <select value={filterClientId} onChange={(e) => setFilterClientId(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white">
          <option value="all">Todos os clientes</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        {/* Type filter */}
        <div className="flex gap-1 bg-white rounded-xl border border-slate-100 p-1">
          {(["all", "content", "tasks"] as const).map((t) => (
            <button key={t} onClick={() => setShowType(t)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${showType === t ? "text-[#1a0d2c]" : "text-slate-500 hover:text-slate-700"}`}
              style={showType === t ? { background: "#e67efa" } : {}}>
              {t === "all" ? "Tudo" : t === "content" ? "Conteúdos" : "Tarefas"}
            </button>
          ))}
        </div>

        {/* Back to Operational link */}
        <Link href="/dashboard/operational"
          className="ml-auto text-sm text-slate-500 hover:text-[#1a0d2c] transition-colors">
          ← Voltar ao Operacional
        </Link>
      </div>

      {/* Calendar grid */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Week day headers */}
        <div className="grid grid-cols-7 border-b border-slate-100">
          {WEEK_DAYS.map((d) => (
            <div key={d} className="py-3 text-center text-xs font-semibold text-slate-400 uppercase tracking-wide">
              {d}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7">
          {/* Empty cells before first day */}
          {Array.from({ length: startOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[100px] border-b border-r border-slate-50 bg-slate-50/30" />
          ))}

          {days.map((day) => {
            const dayContents = showType !== "tasks" ? contentsForDay(day) : [];
            const dayTasks = showType !== "content" ? tasksForDay(day) : [];
            const today = isToday(day);

            return (
              <div key={day.toISOString()}
                className={`min-h-[100px] border-b border-r border-slate-50 p-1.5 ${today ? "bg-[rgba(230,127,250,0.04)]" : ""}`}>
                {/* Day number */}
                <div className={`text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full mb-1 ${
                  today ? "text-[#1a0d2c]" : "text-slate-400"
                }`} style={today ? { background: "#e67efa" } : {}}>
                  {format(day, "d")}
                </div>

                {/* Content items */}
                <div className="space-y-0.5">
                  {dayContents.slice(0, 3).map((c) => (
                    <Link key={c.id} href={`/dashboard/content/${c.id}`}
                      className="flex items-center gap-1 rounded px-1 py-0.5 hover:bg-slate-50 group min-w-0"
                      title={`${c.title} — ${c.user.name}`}>
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ background: STATUS_DOT[c.status] ?? "#94a3b8" }} />
                      <span className="text-[10px] text-slate-600 truncate leading-tight flex-1 min-w-0 group-hover:text-[#1a0d2c]">
                        {c.scheduledAt ? format(new Date(c.scheduledAt), "HH:mm") + " " : ""}{c.title}
                      </span>
                    </Link>
                  ))}
                  {dayContents.length > 3 && (
                    <span className="text-[10px] text-slate-400 px-1">+{dayContents.length - 3} mais</span>
                  )}

                  {dayTasks.slice(0, 2).map((t) => (
                    <button key={t.id} onClick={() => openTaskDetail(t)}
                      className="flex items-center gap-1 rounded px-1 py-0.5 min-w-0 w-full text-left hover:bg-slate-50 transition-colors"
                      title={`${t.title} — ${t.client.name}`}>
                      <ClipboardList className="w-2.5 h-2.5 flex-shrink-0" style={{ color: TASK_TYPE_COLORS[t.type] ?? "#94a3b8" }} />
                      <span className="text-[10px] truncate leading-tight flex-1 min-w-0" style={{ color: TASK_TYPE_COLORS[t.type] ?? "#94a3b8" }}>
                        {TASK_TYPES[t.type] ?? t.type}: {t.title}
                      </span>
                    </button>
                  ))}
                  {dayTasks.length > 2 && (
                    <span className="text-[10px] text-slate-400 px-1">+{dayTasks.length - 2} tarefas</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-amber-400" /> Em análise
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-blue-400" /> Revisão interna
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-violet-400" /> Aguarda cliente
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-400" /> Aprovado
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-blue-500" /> Programado
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-purple-500" /> Publicado
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-red-400" /> Reprovado
        </div>
      </div>
    </div>

      {/* Loading overlay */}
      {loadingDetail && (
        <div className="fixed inset-0 bg-black/20 z-40 flex items-center justify-center">
          <div className="bg-white rounded-xl p-4 shadow-lg flex items-center gap-3">
            <LoopSpinner className="w-5 h-5 text-[#e67efa]" />
            <span className="text-sm text-slate-600">Carregando...</span>
          </div>
        </div>
      )}

      {/* Task detail slide-over */}
      {selectedTask && (
        <TaskDetailSlideOver
          task={selectedTask}
          internalUsers={internalUsers}
          clientName={selectedTask.client?.name ?? ""}
          onClose={() => setSelectedTask(null)}
          onUpdate={updated => setSelectedTask(updated)}
          onDelete={() => setSelectedTask(null)}
          mentionUsers={mentionUsers}
        />
      )}
    </>
  );
}
