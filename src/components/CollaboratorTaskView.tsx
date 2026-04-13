"use client";
import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { format, differenceInHours, startOfMonth, endOfMonth, eachDayOfInterval,
  addMonths, subMonths, isSameDay, parseISO, startOfDay, endOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Loader2, AlertCircle, FileText, ExternalLink,
  ChevronDown, ChevronRight, ChevronLeft, Filter, X,
  LayoutList, Trello, CalendarDays, GanttChartSquare,
} from "lucide-react";
import Link from "next/link";
import { StatusPill } from "@/components/operational/ui/StatusPill";
import { TaskDetailSlideOver } from "@/components/operational/TaskDetailSlideOver";
import type { Task as OpTask, Person, TaskComment } from "@/components/operational/types";
import LoopSpinner from "@/components/LoopSpinner";
import { useSSE } from "@/hooks/useSSE";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Task {
  id: string; clientId: string; collaboratorId: string | null; contentId: string | null;
  title: string; type: string; status: string;
  startDate: string | null; endDate: string | null;
  notes: string | null; address: string | null; videoCount: number | null; briefFile: string | null;
  createdAt: string;
  client: { id: string; name: string };
  collaborator: { id: string; name: string } | null;
  reviewers?: { id: string; user: { id: string; name: string; avatar?: string | null } }[];
  content: { id: string; title: string; status: string; scheduledAt: string | null } | null;
  taskComments: TaskComment[];
}

type ViewMode = "list" | "kanban" | "calendar" | "timeline";

// ─── Constants ────────────────────────────────────────────────────────────────
const TASK_TYPES: Record<string, string> = {
  GRAVACAO: "Gravação", EDICAO_VIDEO: "Edição de Vídeo", BLOG: "Blog",
  DESIGN: "Design", COPY: "Copy", SOCIAL_MEDIA: "Social Media", OUTRO: "Outro",
};
const TYPE_COLORS: Record<string, string> = {
  GRAVACAO: "#8b5cf6", EDICAO_VIDEO: "#3b82f6", BLOG: "#f59e0b",
  DESIGN: "#ec4899", COPY: "#14b8a6", SOCIAL_MEDIA: "#f97316", OUTRO: "#94a3b8",
};
const URGENCY_BORDER: Record<string, string> = { HIGH: "#ef4444", MEDIUM: "#f59e0b", LOW: "#22c55e" };
const TASK_STATUS_COLORS: Record<string, string> = {
  PENDING: "#94a3b8", IN_PROGRESS: "#3b82f6", IN_REVIEW: "#8b5cf6",
  DONE: "#22c55e", FINALIZADO: "#16a34a", BLOCKED: "#ef4444",
};
const KANBAN_COLS = [
  { key: "PENDING", label: "Pendente", bg: "#f1f5f9" },
  { key: "IN_PROGRESS", label: "Em andamento", bg: "#eff6ff" },
  { key: "IN_REVIEW", label: "Em revisão", bg: "#f5f3ff" },
  { key: "DONE", label: "Concluído", bg: "#f0fdf4" },
];

function calcUrgency(scheduledAt: string | null, status: string): "HIGH" | "MEDIUM" | "LOW" | null {
  if (!scheduledAt || status === "DONE" || status === "FINALIZADO") return null;
  const hours = differenceInHours(new Date(scheduledAt), new Date());
  if (hours <= 24) return "HIGH";
  if (hours <= 48) return "MEDIUM";
  return "LOW";
}

const COLS = "minmax(200px,1fr) 110px 130px 95px 120px";
const HEADERS = ["Elemento", "Tipo", "Status", "Data Entrega", "Conteúdo"];

// ─── TaskRow (List view) ──────────────────────────────────────────────────────
function TaskRow({ task, onUpdate, onOpenDetail }: { task: Task; onUpdate: (t: Task) => void; onOpenDetail: (t: Task) => void }) {
  const urgency = calcUrgency(task.content?.scheduledAt ?? null, task.status);
  const borderColor = urgency ? URGENCY_BORDER[urgency] : "transparent";
  const isDone = task.status === "DONE" || task.status === "FINALIZADO";

  async function handleStatusChange(newStatus: string) {
    onUpdate({ ...task, status: newStatus });
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!res.ok) onUpdate(task);
  }

  return (
    <div
      className="border-b last:border-b-0 transition-colors hover:bg-slate-50 cursor-pointer"
      style={{ borderLeftWidth: 3, borderLeftColor: borderColor, borderBottomColor: "#E6E9EF" }}
    >
      <div
        className="grid items-center select-none"
        style={{ gridTemplateColumns: COLS, minHeight: 40 }}
        onClick={() => onOpenDetail(task)}
      >
        <div className="flex items-center gap-2 px-3 py-2 min-w-0">
          <span className="text-sm font-medium text-slate-700 truncate"
            style={{ textDecoration: isDone ? "line-through" : "none", opacity: isDone ? 0.5 : 1 }}>
            {task.title}
          </span>
          {urgency === "HIGH" && <span className="text-[10px] font-bold bg-red-100 text-red-700 px-1.5 rounded flex-shrink-0">URGENTE</span>}
          {urgency === "MEDIUM" && <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 rounded flex-shrink-0">Médio</span>}
        </div>
        <div className="px-2 py-2 flex items-center" onClick={e => e.stopPropagation()}>
          <span className="text-xs font-medium px-2 py-0.5 rounded-full"
            style={{ background: `${TYPE_COLORS[task.type] ?? "#94a3b8"}20`, color: TYPE_COLORS[task.type] ?? "#94a3b8" }}>
            {TASK_TYPES[task.type] ?? task.type}
          </span>
        </div>
        <div className="px-2 py-1" onClick={e => e.stopPropagation()}>
          <StatusPill status={task.status} onChange={handleStatusChange} />
        </div>
        <div className="px-2 py-2 text-xs text-slate-500">
          {task.endDate ? format(new Date(task.endDate), "dd/MM/yy", { locale: ptBR }) : "—"}
        </div>
        <div className="px-2 py-2" onClick={e => e.stopPropagation()}>
          {task.content ? (
            <Link href={`/dashboard/content/${task.content.id}`}
              className="flex items-center gap-1 text-xs text-[#e67efa] hover:underline truncate">
              <FileText className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{task.content.title}</span>
              <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
            </Link>
          ) : <span className="text-xs text-slate-300">—</span>}
        </div>
      </div>
    </div>
  );
}

// ─── Client Group (List view) ─────────────────────────────────────────────────
function ClientGroup({ clientName, tasks, onUpdate, onOpenDetail, accentColor }: {
  clientName: string; tasks: Task[]; onUpdate: (t: Task) => void; onOpenDetail: (t: Task) => void;
  accentColor?: string;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const done = tasks.filter(t => t.status === "DONE" || t.status === "FINALIZADO").length;

  return (
    <div
      className="bg-white rounded-xl border shadow-sm overflow-hidden mb-4"
      style={{ borderColor: accentColor ? accentColor + "55" : undefined, borderLeftWidth: accentColor ? 3 : 1, borderLeftColor: accentColor }}
    >
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none border-b border-slate-100 hover:bg-slate-50 transition-colors"
        onClick={() => setCollapsed(v => !v)}>
        {collapsed ? <ChevronRight className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        <span className="font-semibold text-sm" style={{ color: accentColor ?? "#1a0d2c" }}>{clientName}</span>
        <span className="text-xs text-slate-400 font-medium">
          {tasks.length} tarefa{tasks.length !== 1 ? "s" : ""}
          {done > 0 && ` · ${done} concluída${done !== 1 ? "s" : ""}`}
        </span>
      </div>
      {!collapsed && (
        <>
          <div className="grid border-b border-slate-100 bg-slate-50/80" style={{ gridTemplateColumns: COLS }}>
            {HEADERS.map((h) => (
              <div key={h} className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</div>
            ))}
          </div>
          <div>
            {tasks.map(task => <TaskRow key={task.id} task={task} onUpdate={onUpdate} onOpenDetail={onOpenDetail} />)}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Kanban Card ──────────────────────────────────────────────────────────────
function KanbanCard({ task, onUpdate, onOpenDetail }: { task: Task; onUpdate: (t: Task) => void; onOpenDetail: (t: Task) => void }) {
  const urgency = calcUrgency(task.content?.scheduledAt ?? null, task.status);
  const isDone = task.status === "DONE" || task.status === "FINALIZADO";

  async function handleStatusChange(newStatus: string) {
    onUpdate({ ...task, status: newStatus });
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!res.ok) onUpdate(task);
  }

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-3 space-y-2 cursor-pointer hover:shadow-md transition-shadow"
      style={{ borderLeftWidth: 3, borderLeftColor: urgency ? URGENCY_BORDER[urgency] : "#e2e8f0" }}
      onClick={() => onOpenDetail(task)}>
      <p className="text-sm font-medium text-slate-700 leading-snug"
        style={{ textDecoration: isDone ? "line-through" : "none", opacity: isDone ? 0.5 : 1 }}>
        {task.title}
      </p>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full"
          style={{ background: `${TYPE_COLORS[task.type] ?? "#94a3b8"}20`, color: TYPE_COLORS[task.type] ?? "#94a3b8" }}>
          {TASK_TYPES[task.type] ?? task.type}
        </span>
        {task.endDate && <span className="text-xs text-slate-400">{format(new Date(task.endDate), "dd/MM", { locale: ptBR })}</span>}
      </div>
      <div className="flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
        <span className="text-xs text-slate-400 truncate">{task.client.name}</span>
        <StatusPill status={task.status} onChange={handleStatusChange} />
      </div>
    </div>
  );
}

// ─── Kanban View ──────────────────────────────────────────────────────────────
function KanbanView({ tasks, onUpdate, onOpenDetail }: { tasks: Task[]; onUpdate: (t: Task) => void; onOpenDetail: (t: Task) => void }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {KANBAN_COLS.map(({ key, label, bg }) => {
        const colTasks = tasks.filter(t =>
          key === "DONE" ? (t.status === "DONE" || t.status === "FINALIZADO") : t.status === key
        );
        return (
          <div key={key} className="rounded-xl p-3 space-y-2 min-h-[200px]" style={{ background: bg }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">{label}</span>
              <span className="text-xs bg-white/80 text-slate-500 rounded-full px-1.5 py-0.5 font-medium">{colTasks.length}</span>
            </div>
            {colTasks.map(task => <KanbanCard key={task.id} task={task} onUpdate={onUpdate} onOpenDetail={onOpenDetail} />)}
            {colTasks.length === 0 && <p className="text-xs text-slate-400 text-center py-4">Sem tarefas</p>}
          </div>
        );
      })}
    </div>
  );
}

// ─── Calendar View ────────────────────────────────────────────────────────────
function CalendarView({ tasks, onOpenDetail }: { tasks: Task[]; onOpenDetail: (t: Task) => void }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDow = monthStart.getDay();
  const padStart = (startDow + 6) % 7;

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <button onClick={() => setCurrentMonth(m => subMonths(m, 1))}
          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-500">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-semibold text-slate-700 capitalize">
          {format(currentMonth, "MMMM yyyy", { locale: ptBR })}
        </span>
        <button onClick={() => setCurrentMonth(m => addMonths(m, 1))}
          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-500">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 border-b border-slate-100">
        {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map(d => (
          <div key={d} className="text-center text-xs font-semibold text-slate-400 py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {Array.from({ length: padStart }).map((_, i) => <div key={`pad-${i}`} className="h-24 border-r border-b border-slate-50" />)}
        {days.map((day) => {
          const dayTasks = tasks.filter(t => t.endDate && isSameDay(parseISO(t.endDate), day));
          const isToday = isSameDay(day, new Date());
          return (
            <div key={day.toISOString()} className="h-24 border-r border-b border-slate-50 p-1.5 overflow-hidden">
              <div className={`text-xs font-semibold mb-1 w-6 h-6 rounded-full flex items-center justify-center
                ${isToday ? "bg-[#1a0d2c] text-white" : "text-slate-500"}`}>
                {format(day, "d")}
              </div>
              <div className="space-y-0.5 overflow-hidden">
                {dayTasks.slice(0, 3).map(t => (
                  <button key={t.id}
                    onClick={() => onOpenDetail(t)}
                    className="w-full text-left text-[10px] truncate rounded px-1 py-0.5 font-medium hover:opacity-80 transition-opacity"
                    style={{ background: `${TASK_STATUS_COLORS[t.status] ?? "#94a3b8"}20`, color: TASK_STATUS_COLORS[t.status] ?? "#94a3b8" }}>
                    {t.title}
                  </button>
                ))}
                {dayTasks.length > 3 && <div className="text-[10px] text-slate-400">+{dayTasks.length - 3} mais</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Timeline View ────────────────────────────────────────────────────────────
function TimelineView({ tasks, onOpenDetail }: { tasks: Task[]; onOpenDetail: (t: Task) => void }) {
  const tasksWithDates = tasks.filter(t => t.startDate || t.endDate);
  if (tasksWithDates.length === 0) {
    return (
      <div className="text-center py-16 text-slate-400">
        <GanttChartSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p>Nenhuma tarefa com datas definidas para mostrar na timeline.</p>
      </div>
    );
  }

  const today = new Date();
  const rangeStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const rangeEnd = new Date(today.getFullYear(), today.getMonth() + 2, 0);
  const totalDays = Math.ceil((rangeEnd.getTime() - rangeStart.getTime()) / 86400000) + 1;
  const rangeDays = eachDayOfInterval({ start: rangeStart, end: rangeEnd });

  function dayOffset(date: Date): number {
    return Math.floor((date.getTime() - rangeStart.getTime()) / 86400000);
  }

  const clientMap = new Map<string, { name: string; tasks: Task[] }>();
  for (const task of tasksWithDates) {
    if (!clientMap.has(task.client.id)) clientMap.set(task.client.id, { name: task.client.name, tasks: [] });
    clientMap.get(task.client.id)!.tasks.push(task);
  }

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="flex border-b border-slate-100 overflow-x-auto">
        <div className="w-48 flex-shrink-0 px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Tarefa</div>
        <div className="flex-1 relative" style={{ minWidth: totalDays * 28 }}>
          <div className="flex">
            {rangeDays.map(day => {
              const isToday = isSameDay(day, today);
              return (
                <div key={day.toISOString()} className="flex-shrink-0 text-center border-r border-slate-50" style={{ width: 28 }}>
                  <div className={`text-[10px] py-1 ${isToday ? "font-bold text-[#e67efa]" : "text-slate-300"}`}>{format(day, "d")}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        {Array.from(clientMap.values()).map(({ name: clientName, tasks: clientTasks }) => (
          <div key={clientName}>
            <div className="flex items-center px-4 py-1.5 bg-slate-50/80 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">{clientName}</span>
            </div>
            {clientTasks.map(task => {
              const start = task.startDate ? new Date(task.startDate) : (task.endDate ? new Date(task.endDate) : null);
              const end = task.endDate ? new Date(task.endDate) : (task.startDate ? new Date(task.startDate) : null);
              if (!start || !end) return null;
              const clampedStart = start < rangeStart ? rangeStart : start;
              const clampedEnd = end > rangeEnd ? rangeEnd : end;
              if (clampedStart > rangeEnd || clampedEnd < rangeStart) return null;
              const offsetPx = dayOffset(clampedStart) * 28;
              const widthPx = Math.max((dayOffset(clampedEnd) - dayOffset(clampedStart) + 1) * 28, 28);
              const color = TASK_STATUS_COLORS[task.status] ?? "#94a3b8";

              return (
                <div key={task.id}
                  className="flex items-center border-b border-slate-50 hover:bg-slate-50/50 transition-colors cursor-pointer"
                  style={{ minHeight: 36 }}
                  onClick={() => onOpenDetail(task)}>
                  <div className="w-48 flex-shrink-0 px-4 py-1 text-xs font-medium text-slate-700 truncate">{task.title}</div>
                  <div className="flex-1 relative" style={{ minWidth: totalDays * 28, height: 36 }}>
                    <div className="absolute top-1/2 -translate-y-1/2 rounded-full flex items-center px-2 text-[10px] font-semibold text-white whitespace-nowrap overflow-hidden hover:opacity-80 transition-opacity"
                      style={{ left: offsetPx, width: widthPx, background: color, opacity: 0.9 }}>
                      <span className="truncate">{task.title}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CollaboratorTaskView() {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>("list");
  const [filterClient, setFilterClient] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [selectedTask, setSelectedTask] = useState<OpTask | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [mentionUsers, setMentionUsers] = useState<{ id: string; name: string; email: string }[]>([]);
  const recentLocalUpdates = useRef(new Set<string>());

  async function loadTasks() {
    const res = await fetch("/api/tasks?mine=true");
    const data = await res.json();
    if (Array.isArray(data)) setTasks(data);
  }

  useEffect(() => {
    loadTasks().finally(() => setLoading(false));
    // Fetch mentionable users
    fetch("/api/users/mentionable").then(r => r.json()).then(data => {
      if (Array.isArray(data)) setMentionUsers(data);
    }).catch(() => {});
  }, []);

  // Fallback poll every 30s, pause when tab hidden
  useEffect(() => {
    function poll() { if (!document.hidden) loadTasks(); }
    function onFocus() { if (!document.hidden) loadTasks(); }
    const interval = setInterval(poll, 30000);
    document.addEventListener("visibilitychange", onFocus);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", onFocus); };
  }, []);

  // Real-time updates via SSE — fetch only the changed task
  useSSE({
    "task-updated": (data) => {
      const taskId = data.taskId as string | undefined;
      if (taskId && recentLocalUpdates.current.has(taskId)) return;
      if (taskId) {
        fetch(`/api/tasks/${taskId}`).then(r => r.ok ? r.json() : null).then(task => {
          if (task) setTasks(ts => ts.map(t => t.id === task.id ? { ...t, ...task } : t));
        }).catch(() => {});
      } else {
        loadTasks();
      }
    },
    "task-deleted": (data) => setTasks(ts => ts.filter(t => t.id !== (data.taskId as string))),
  });

  async function openDetail(task: Task) {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}`);
      if (res.ok) setSelectedTask(await res.json());
    } finally { setLoadingDetail(false); }
  }

  function handleLocalUpdate(task: Task) {
    recentLocalUpdates.current.add(task.id);
    setTimeout(() => recentLocalUpdates.current.delete(task.id), 3000);
    setTasks(all => all.map(t => t.id === task.id ? task : t));
  }

  function handleUpdate(updated: OpTask) {
    recentLocalUpdates.current.add(updated.id);
    setTimeout(() => recentLocalUpdates.current.delete(updated.id), 3000);
    setTasks(all => all.map(t => t.id === updated.id ? { ...t, ...updated } as any : t));
    // Only refresh the slide-over data if it's still showing the same task.
    // Functional form avoids stale closures and prevents reopening after the user has closed it.
    setSelectedTask(prev => (prev && prev.id === updated.id ? updated : prev));
  }

  function handleDelete(id: string) {
    setTasks(all => all.filter(t => t.id !== id));
    setSelectedTask(null);
  }

  const clients = Array.from(new Map(tasks.map(t => [t.client.id, t.client])).values())
    .sort((a, b) => a.name.localeCompare(b.name));

  const filteredTasks = tasks.filter(task => {
    if (filterClient && task.clientId !== filterClient) return false;
    if (filterDateFrom && task.endDate && new Date(task.endDate) < startOfDay(parseISO(filterDateFrom))) return false;
    if (filterDateTo && task.endDate && new Date(task.endDate) > endOfDay(parseISO(filterDateTo))) return false;
    return true;
  });

  const hasFilters = filterClient || filterDateFrom || filterDateTo;

  const URGENCY_ORDER: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

  function sortTasks(list: Task[]) {
    list.sort((a: Task, b: Task) => {
      const doneA = a.status === "DONE" || a.status === "FINALIZADO";
      const doneB = b.status === "DONE" || b.status === "FINALIZADO";
      if (doneA && !doneB) return 1;
      if (!doneA && doneB) return -1;
      const urgA = calcUrgency(a.content?.scheduledAt ?? null, a.status);
      const urgB = calcUrgency(b.content?.scheduledAt ?? null, b.status);
      return (urgA ? URGENCY_ORDER[urgA] : 3) - (urgB ? URGENCY_ORDER[urgB] : 3);
    });
  }

  // Tasks where I'm a reviewer AND the content is waiting for admin approval.
  // Leaves the group as soon as I approve (→ CLIENT_REVIEW) or reject (→ ADMIN_REVIEW_REJECTED).
  const reviewTasks = currentUserId
    ? filteredTasks.filter(t =>
        t.reviewers?.some(r => r.user.id === currentUserId)
        && t.content?.status === "ADMIN_REVIEW"
      )
    : [];
  sortTasks(reviewTasks);

  const reviewTaskIds = new Set(reviewTasks.map(t => t.id));
  const clientMap = new Map<string, { name: string; tasks: Task[] }>();
  for (const task of filteredTasks) {
    if (reviewTaskIds.has(task.id)) continue;
    if (!clientMap.has(task.client.id)) clientMap.set(task.client.id, { name: task.client.name, tasks: [] });
    clientMap.get(task.client.id)!.tasks.push(task);
  }
  for (const group of Array.from(clientMap.values())) sortTasks(group.tasks);

  const VIEW_BUTTONS: { id: ViewMode; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "list", label: "Lista", Icon: LayoutList },
    { id: "kanban", label: "Kanban", Icon: Trello },
    { id: "calendar", label: "Calendário", Icon: CalendarDays },
    { id: "timeline", label: "Timeline", Icon: GanttChartSquare },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <LoopSpinner className="w-6 h-6 text-[#e67efa]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
          {VIEW_BUTTONS.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setView(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
                ${view === id ? "bg-white shadow-sm text-[#1a0d2c]" : "text-slate-500 hover:text-slate-700"}`}>
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-nowrap flex-1 overflow-x-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          {clients.length > 1 && (
            <select value={filterClient} onChange={e => setFilterClient(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#e67efa]">
              <option value="">Todos os clientes</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          <input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#e67efa]" />
          <input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#e67efa]" />
          {hasFilters && (
            <button onClick={() => { setFilterClient(""); setFilterDateFrom(""); setFilterDateTo(""); }}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-500 transition-colors">
              <X className="w-3 h-3" /> Limpar
            </button>
          )}
        </div>
      </div>

      {/* Loading detail overlay */}
      {loadingDetail && (
        <div className="fixed inset-0 z-[290] flex items-center justify-center bg-black/20">
          <LoopSpinner className="w-8 h-8 text-[#e67efa]" />
        </div>
      )}

      {/* Task Detail SlideOver */}
      {selectedTask && (
        <TaskDetailSlideOver
          task={selectedTask}
          internalUsers={[]}
          clientName={selectedTask.client?.name ?? ""}
          mentionUsers={mentionUsers}
          onClose={() => setSelectedTask(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}

      {/* Empty state */}
      {filteredTasks.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p>{tasks.length === 0 ? "Nenhuma tarefa atribuída a ti de momento." : "Nenhuma tarefa corresponde aos filtros."}</p>
        </div>
      )}

      {/* Views */}
      {filteredTasks.length > 0 && (
        <>
          {view === "list" && (
            <div>
              {reviewTasks.length > 0 && (
                <ClientGroup
                  clientName="Conteúdos para aprovar"
                  tasks={reviewTasks}
                  onUpdate={handleLocalUpdate}
                  onOpenDetail={openDetail}
                  accentColor="#e67efa"
                />
              )}
              {Array.from(clientMap.entries()).map(([clientId, { name, tasks: clientTasks }]: [string, { name: string; tasks: Task[] }]) => (
                <ClientGroup key={clientId} clientName={name} tasks={clientTasks} onUpdate={handleLocalUpdate} onOpenDetail={openDetail} />
              ))}
            </div>
          )}
          {view === "kanban" && <KanbanView tasks={filteredTasks} onUpdate={handleLocalUpdate} onOpenDetail={openDetail} />}
          {view === "calendar" && <CalendarView tasks={filteredTasks} onOpenDetail={openDetail} />}
          {view === "timeline" && <TimelineView tasks={filteredTasks} onOpenDetail={openDetail} />}
        </>
      )}
    </div>
  );
}
