"use client";
import { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Figtree } from "next/font/google";
import { X, UserCheck, Tag, CalendarDays, Trash2, ChevronDown, Check } from "lucide-react";
import { PersonCell } from "./operational/ui/PersonCell";
import { MultiPersonCell } from "./operational/ui/MultiPersonCell";
import { BoardToolbar } from "./operational/ui/BoardToolbar";
import { BoardView } from "./operational/board/BoardView";
import { KanbanView } from "./operational/KanbanView";
import { TimelineView } from "./operational/TimelineView";
import { CalendarView } from "./operational/CalendarView";
import { AutomationView } from "./operational/AutomationView";
import { StatusManagerView } from "./operational/StatusManagerView";
import { TaskDetailSlideOver } from "./operational/TaskDetailSlideOver";
import { AgentPanel } from "./operational/ui/AgentPanel";
import { useSSE } from "@/hooks/useSSE";
import { COLOR, FALLBACK_STATUSES } from "./operational/constants";
import ConfirmModal from "@/components/ConfirmModal";
import { showToast } from "@/lib/toast";
import type { Task, TaskGroup, Person, BoardView as BoardViewType, BoardFilters, StatusConfig } from "./operational/types";
import type { MentionUser } from "./CommentInput";
import LoopSpinner from "@/components/LoopSpinner";

function BulkStatusDropdown({ onSelect, statuses }: { onSelect: (s: string) => void; statuses: StatusConfig[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 text-white/70 hover:text-white text-sm transition-colors px-2 py-1 rounded hover:bg-white/10"
      >
        <Tag className="w-4 h-4" />
        <span>Status</span>
        <ChevronDown className="w-3 h-3" />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-xl border border-slate-200 py-1 min-w-[160px] z-50">
          {statuses.map(s => (
            <button
              key={s.value}
              onClick={() => { onSelect(s.value); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 transition-colors text-left"
            >
              <div className="rounded-sm flex-shrink-0" style={{ background: s.bg, width: 10, height: 10 }} />
              <span style={{ fontSize: 13, color: "#323338" }}>{s.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-figtree",
});

interface ClientOption {
  id: string;
  name: string;
  email: string;
}

interface Props {
  client: Person & { email: string };
  internalUsers: Person[];
  allClients?: ClientOption[];
}

function ClientSwitcher({ current, allClients, onSwitch }: { current: Person; allClients: ClientOption[]; onSwitch: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const filtered = allClients.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div ref={ref} className="relative px-4 sm:px-6 pt-4 pb-2">
      <button
        onClick={() => { setOpen(v => !v); setSearch(""); }}
        className="flex items-center gap-2 group"
      >
        <h1 className="text-xl font-bold" style={{ color: COLOR.primaryText }}>{current.name}</h1>
        <ChevronDown
          className="w-4 h-4 transition-transform"
          style={{ color: COLOR.secondaryText, transform: open ? "rotate(180deg)" : undefined }}
        />
      </button>

      {open && (
        <div
          className="absolute left-4 sm:left-6 top-full mt-1 bg-white rounded-xl border shadow-xl z-50 w-72 overflow-hidden"
          style={{ borderColor: COLOR.border }}
        >
          <div className="p-2 border-b" style={{ borderColor: COLOR.border }}>
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Pesquisar cliente..."
              className="w-full px-3 py-2 text-sm rounded-lg border focus:outline-none focus:ring-2"
              style={{ borderColor: COLOR.border, fontSize: 13 }}
            />
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-sm" style={{ color: COLOR.secondaryText }}>Nenhum cliente encontrado</p>
            ) : (
              filtered.map(c => (
                <button
                  key={c.id}
                  onClick={() => { onSwitch(c.id); setOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-slate-50"
                  style={{ background: c.id === current.id ? COLOR.rowSelected : undefined }}
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-semibold text-white"
                    style={{ background: c.id === current.id ? COLOR.blue : "#94a3b8" }}
                  >
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: COLOR.primaryText }}>{c.name}</p>
                  </div>
                  {c.id === current.id && (
                    <span className="ml-auto text-xs font-medium" style={{ color: COLOR.blue }}>Atual</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY_FILTERS: BoardFilters = {
  search: "",
  assigneeIds: [],
  statusValues: [],
  reviewerIds: [],
  dateFrom: null,
  dateTo: null,
};

export default function OperationalView({ client, internalUsers, allClients = [] }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groups, setGroups] = useState<TaskGroup[]>([]);
  const [statuses, setStatuses] = useState<StatusConfig[]>(FALLBACK_STATUSES);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<BoardViewType>("board");
  const [filters, setFilters] = useState<BoardFilters>(EMPTY_FILTERS);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [mentionUsers, setMentionUsers] = useState<MentionUser[]>([]);
  const [bulkAssigning, setBulkAssigning] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [pendingAssigneeId, setPendingAssigneeId] = useState<string | null | undefined>(undefined);
  const [pendingReviewerIds, setPendingReviewerIds] = useState<string[] | undefined>(undefined);
  const bulkDateRef = useRef<HTMLInputElement>(null);
  const [agentOpen, setAgentOpen] = useState(false);
  // Guard: suppress SSE re-fetches for tasks updated optimistically in-flight
  const recentLocalUpdates = useRef(new Set<string>());

  const loadData = useCallback(async (isBackground = false) => {
    const [tasksRes, groupsRes] = await Promise.all([
      fetch(`/api/tasks?clientId=${client.id}`).then(r => r.json()).catch(() => null),
      fetch(`/api/task-groups?clientId=${client.id}`).then(r => r.json()).catch(() => null),
    ]);
    // Only update state if we got valid data (avoid clearing on network errors)
    if (Array.isArray(tasksRes)) setTasks(tasksRes);
    if (Array.isArray(groupsRes)) setGroups(groupsRes);

    // Load statuses separately so failures don't block tasks/groups
    try {
      const s = await fetch(`/api/task-statuses?clientId=${client.id}`).then(r => r.ok ? r.json() : null);
      if (Array.isArray(s) && s.length > 0) setStatuses(s);
    } catch {}
  }, [client.id]);

  useEffect(() => {
    setLoading(true);
    loadData().finally(() => setLoading(false));

    // Poll every 30s as fallback, pause when tab hidden, instant refresh on focus
    function poll() { if (!document.hidden) loadData(true); }
    function onFocus() { if (!document.hidden) loadData(true); }
    const interval = setInterval(poll, 30000);
    document.addEventListener("visibilitychange", onFocus);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", onFocus); };
  }, [client.id]);

  // Real-time updates via SSE — fetch only the changed task instead of everything
  useSSE({
    "task-updated": (data) => {
      const taskId = data.taskId as string | undefined;
      if (!data.clientId || data.clientId === client.id) {
        // Skip SSE re-fetch for tasks we just updated optimistically (avoids stale overwrite)
        if (taskId && recentLocalUpdates.current.has(taskId)) return;
        if (taskId) {
          fetch(`/api/tasks/${taskId}`).then(r => r.ok ? r.json() : null).then(task => {
            if (task) handleTaskUpdateFromSSE(task);
          }).catch(() => {});
        } else {
          loadData(true);
        }
      }
    },
    "task-deleted": (data) => {
      if (!data.clientId || data.clientId === client.id) {
        setTasks(ts => ts.filter(t => t.id !== data.taskId));
      }
    },
    "content-updated": () => loadData(true),
  });

  useEffect(() => {
    fetch("/api/users/mentionable").then(r => r.json()).then(data => {
      if (Array.isArray(data)) setMentionUsers(data);
    }).catch(() => {});
  }, []);

  // Auto-open task from URL param (e.g., from notification "Ver tarefa")
  useEffect(() => {
    const taskId = searchParams.get("taskId");
    if (taskId && tasks.length > 0 && !selectedTask) {
      const task = tasks.find(t => t.id === taskId);
      if (task) setSelectedTask(task);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, searchParams]);

  // Apply filters
  const filteredTasks = useMemo(() => {
    let result = tasks;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(t => t.title.toLowerCase().includes(q));
    }
    if (filters.statusValues.length > 0) {
      result = result.filter(t => filters.statusValues.includes(t.status));
    }
    if (filters.assigneeIds.length > 0) {
      result = result.filter(t => t.collaboratorId && filters.assigneeIds.includes(t.collaboratorId));
    }
    if (filters.reviewerIds.length > 0) {
      result = result.filter(t => t.reviewers?.some(r => filters.reviewerIds.includes(r.user.id)));
    }
    return result;
  }, [tasks, filters]);

  function handleTaskUpdate(updated: Task) {
    // Mark as locally updated; suppress SSE overwrite for 3s to avoid stale data flickering
    recentLocalUpdates.current.add(updated.id);
    setTimeout(() => recentLocalUpdates.current.delete(updated.id), 3000);
    setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
    if (selectedTask?.id === updated.id) setSelectedTask(updated);
  }

  function handleTaskUpdateFromSSE(updated: Task) {
    setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
    if (selectedTask?.id === updated.id) setSelectedTask(updated);
  }

  function handleTaskDelete(id: string) {
    setTasks(ts => ts.filter(t => t.id !== id));
    if (selectedTask?.id === id) setSelectedTask(null);
  }

  function handleSelect(id: string, checked: boolean) {
    setSelectedTaskIds(prev => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleBulkAssign(personId: string | null) {
    if (selectedTaskIds.size === 0) return;
    setBulkAssigning(true);
    try {
      const assigneeIds = personId ? [personId] : [];
      const results = await Promise.all(
        Array.from(selectedTaskIds).map(id =>
          fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ assigneeIds }),
          }).then(r => r.ok ? r.json() : null)
        )
      );
      // Update local state with server responses
      const updatedMap = new Map(results.filter(Boolean).map((t: any) => [t.id, t]));
      setTasks(ts => ts.map(t => updatedMap.has(t.id) ? { ...t, ...updatedMap.get(t.id) } : t));
      showToast(`${selectedTaskIds.size} elemento(s) atualizados.`, "success");
    } finally {
      setBulkAssigning(false);
      setSelectedTaskIds(new Set());
    }
  }

  async function handleBulkStatus(status: string) {
    if (selectedTaskIds.size === 0) return;
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selectedTaskIds).map(id =>
          fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
          }).then(r => r.ok ? r.json() : null)
        )
      );
      setTasks(ts => ts.map(t => selectedTaskIds.has(t.id) ? { ...t, status } : t));
      showToast(`${selectedTaskIds.size} elemento(s) atualizados.`, "success");
    } finally {
      setBulkLoading(false);
      setSelectedTaskIds(new Set());
    }
  }

  async function handleBulkReviewer(personIds: string[]) {
    if (selectedTaskIds.size === 0) return;
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selectedTaskIds).map(id =>
          fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reviewerIds: personIds }),
          }).then(r => r.ok ? r.json() : null)
        )
      );
      const reviewers = personIds
        .map(id => internalUsers.find(u => u.id === id))
        .filter((u): u is typeof internalUsers[number] => !!u)
        .map(u => ({ id: u.id, user: u }));
      setTasks(ts => ts.map(t => selectedTaskIds.has(t.id) ? { ...t, reviewers } : t));
    } finally {
      setBulkLoading(false);
      setSelectedTaskIds(new Set());
    }
  }

  async function handleBulkDate(date: string | null) {
    if (selectedTaskIds.size === 0) return;
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selectedTaskIds).map(id =>
          fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endDate: date }),
          }).then(r => r.ok ? r.json() : null)
        )
      );
      setTasks(ts => ts.map(t => selectedTaskIds.has(t.id) ? { ...t, endDate: date } : t));
    } finally {
      setBulkLoading(false);
      setSelectedTaskIds(new Set());
    }
  }

  async function handleBulkDelete() {
    if (selectedTaskIds.size === 0) return;
    setBulkLoading(true);
    try {
      await Promise.all(
        Array.from(selectedTaskIds).map(id =>
          fetch(`/api/tasks/${id}`, { method: "DELETE" })
        )
      );
      const count = selectedTaskIds.size;
      const deleted = new Set(selectedTaskIds);
      setTasks(ts => ts.filter(t => !deleted.has(t.id)));
      setSelectedTaskIds(new Set());
      showToast(`${count} elemento(s) eliminados.`, "success");
    } finally {
      setBulkLoading(false);
    }
  }

  if (loading) {
    return (
      <div
        className={figtree.variable}
        style={{
          fontFamily: "var(--font-figtree)",
          minHeight: 300,
          background: COLOR.boardBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LoopSpinner className="w-6 h-6" style={{ color: COLOR.blue }} />
      </div>
    );
  }

  return (
    <div
      className={figtree.variable}
      style={{ fontFamily: "var(--font-figtree)", background: COLOR.boardBg, minHeight: "100%", paddingBottom: 32 }}
    >
      {/* Bulk action bar */}
      {selectedTaskIds.size > 0 && (
        <div className="sticky top-0 z-30 flex items-center gap-1 px-4 py-2 border-b shadow-md overflow-x-auto"
          style={{ background: "#1a0d2c", borderColor: "#2d1a4a" }}>
          {/* Count */}
          <span className="text-sm font-semibold text-white whitespace-nowrap mr-2">
            {selectedTaskIds.size} {selectedTaskIds.size === 1 ? "selecionado" : "selecionados"}
          </span>

          <div className="w-px h-5 bg-white/20 mx-1 flex-shrink-0" />

          {/* Atribuir a */}
          <div className="flex items-center gap-1.5 text-white/70 text-sm flex-shrink-0">
            <UserCheck className="w-4 h-4 flex-shrink-0" />
            <span className="whitespace-nowrap">Atribuir a:</span>
          </div>
          <div style={{ minWidth: 150 }} className="flex-shrink-0">
            <PersonCell
              value={pendingAssigneeId !== undefined ? (internalUsers.find(u => u.id === pendingAssigneeId) ?? null) : null}
              options={internalUsers}
              onChange={id => setPendingAssigneeId(id)}
              size={24}
            />
          </div>
          {pendingAssigneeId !== undefined && (
            <button
              onClick={() => { handleBulkAssign(pendingAssigneeId); setPendingAssigneeId(undefined); }}
              disabled={bulkAssigning}
              className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg transition-all flex-shrink-0"
              style={{ background: "#00C875", color: "#fff" }}
            >
              <Check className="w-3.5 h-3.5" />
              Salvar
            </button>
          )}

          <div className="w-px h-5 bg-white/20 mx-1 flex-shrink-0" />

          {/* Status */}
          <BulkStatusDropdown onSelect={handleBulkStatus} statuses={statuses} />

          <div className="w-px h-5 bg-white/20 mx-1 flex-shrink-0" />

          {/* Revisor */}
          <div className="flex items-center gap-1.5 text-white/70 text-sm flex-shrink-0">
            <span className="whitespace-nowrap">Revisor:</span>
          </div>
          <div style={{ minWidth: 150 }} className="flex-shrink-0">
            <MultiPersonCell
              value={(pendingReviewerIds ?? [])
                .map(id => internalUsers.find(u => u.id === id))
                .filter((u): u is typeof internalUsers[number] => !!u)}
              options={internalUsers}
              onChange={ids => setPendingReviewerIds(ids)}
              size={24}
            />
          </div>
          {pendingReviewerIds !== undefined && (
            <button
              onClick={() => { handleBulkReviewer(pendingReviewerIds); setPendingReviewerIds(undefined); }}
              disabled={bulkLoading}
              className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg transition-all flex-shrink-0"
              style={{ background: "#00C875", color: "#fff" }}
            >
              <Check className="w-3.5 h-3.5" />
              Salvar
            </button>
          )}

          <div className="w-px h-5 bg-white/20 mx-1 flex-shrink-0" />

          {/* Data */}
          <label className="flex items-center gap-1.5 text-white/70 hover:text-white text-sm transition-colors px-2 py-1 rounded hover:bg-white/10 cursor-pointer flex-shrink-0">
            <CalendarDays className="w-4 h-4" />
            <span>Data</span>
            <input
              ref={bulkDateRef}
              type="date"
              className="sr-only"
              onChange={e => { if (e.target.value) { handleBulkDate(e.target.value); e.target.value = ""; } }}
            />
          </label>

          <div className="w-px h-5 bg-white/20 mx-1 flex-shrink-0" />

          {/* Eliminar */}
          <button
            onClick={() => setConfirmBulkDelete(true)}
            disabled={bulkLoading}
            className="flex items-center gap-1.5 text-red-400 hover:text-red-300 text-sm transition-colors px-2 py-1 rounded hover:bg-red-900/30 flex-shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            <span>Eliminar</span>
          </button>

          {/* Loading spinner */}
          {(bulkAssigning || bulkLoading) && (
            <LoopSpinner className="w-4 h-4 text-white/60 flex-shrink-0 ml-1" />
          )}

          {/* Limpar seleção */}
          <button
            onClick={() => setSelectedTaskIds(new Set())}
            className="ml-auto flex items-center gap-1 text-xs text-white/50 hover:text-white transition-colors px-2 py-1 rounded flex-shrink-0"
          >
            <X className="w-3.5 h-3.5" /> Limpar seleção
          </button>
        </div>
      )}

      {/* Client name header with switcher */}
      <ClientSwitcher current={client} allClients={allClients} onSwitch={(id) => router.push(`/dashboard/operational?clientId=${id}`)} />

      {/* Toolbar */}
      <div className="sticky top-0 z-20 bg-white border-b" style={{ borderColor: COLOR.border }}>
        <BoardToolbar
          activeView={activeView}
          onViewChange={setActiveView}
          filters={filters}
          onFiltersChange={setFilters}
          internalUsers={internalUsers}
          statuses={statuses}
          onAgentOpen={() => setAgentOpen(true)}
        />
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6">
        {activeView === "board" && (
          <BoardView
            tasks={tasks}
            groups={groups}
            statuses={statuses}
            internalUsers={internalUsers}
            clientId={client.id}
            clientName={client.name}
            selectedTaskIds={selectedTaskIds}
            onSelect={handleSelect}
            onTaskCreate={t => setTasks(ts => [...ts, t])}
            onTaskUpdate={handleTaskUpdate}
            onTaskDelete={handleTaskDelete}
            onTaskClick={setSelectedTask}
            onGroupsChange={setGroups}
            onTasksChange={setTasks}
            filteredTasks={filteredTasks}
          />
        )}

        {activeView === "kanban" && (
          <KanbanView
            tasks={filteredTasks}
            statuses={statuses}
            internalUsers={internalUsers}
            onTaskUpdate={handleTaskUpdate}
            onTaskClick={setSelectedTask}
          />
        )}

        {activeView === "timeline" && (
          <TimelineView
            tasks={filteredTasks}
            groups={groups}
            statuses={statuses}
            onTaskClick={setSelectedTask}
          />
        )}

        {activeView === "calendar" && (
          <CalendarView
            tasks={filteredTasks}
            statuses={statuses}
            onTaskClick={setSelectedTask}
          />
        )}

        {activeView === "automations" && (
          <div className="space-y-6">
            <StatusManagerView
              clientId={client.id}
              statuses={statuses}
              onStatusesChange={setStatuses}
            />
            <AutomationView
              clientId={client.id}
              groups={groups}
              statuses={statuses}
              internalUsers={internalUsers}
            />
          </div>
        )}
      </div>

      {/* Agent panel */}
      {agentOpen && (
        <AgentPanel
          clientId={client.id}
          onClose={() => setAgentOpen(false)}
          onTasksChanged={loadData}
        />
      )}

      {/* Bulk delete confirm modal */}
      {confirmBulkDelete && (
        <ConfirmModal
          title={`Eliminar ${selectedTaskIds.size} elemento(s)`}
          message={`Tem certeza que deseja eliminar ${selectedTaskIds.size} elemento(s) selecionado(s)? Esta ação não pode ser desfeita.`}
          confirmLabel="Eliminar"
          loading={bulkLoading}
          onConfirm={async () => {
            await handleBulkDelete();
            setConfirmBulkDelete(false);
          }}
          onCancel={() => setConfirmBulkDelete(false)}
        />
      )}

      {/* Task detail slide-over */}
      {selectedTask && (
        <TaskDetailSlideOver
          task={selectedTask}
          internalUsers={internalUsers}
          statuses={statuses}
          clientName={client.name}
          onClose={() => {
            setSelectedTask(null);
            // Clear taskId from URL so the panel doesn't reopen
            const params = new URLSearchParams(searchParams.toString());
            if (params.has("taskId")) {
              params.delete("taskId");
              router.replace(`?${params.toString()}`, { scroll: false });
            }
          }}
          onUpdate={handleTaskUpdate}
          onDelete={handleTaskDelete}
          mentionUsers={mentionUsers}
        />
      )}
    </div>
  );
}
