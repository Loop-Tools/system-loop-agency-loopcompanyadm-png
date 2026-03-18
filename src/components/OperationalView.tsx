"use client";
import { useState, useEffect, useMemo } from "react";
import { Figtree } from "next/font/google";
import { Loader2, X, UserCheck } from "lucide-react";
import { PersonCell } from "./operational/ui/PersonCell";
import { BoardToolbar } from "./operational/ui/BoardToolbar";
import { BoardView } from "./operational/board/BoardView";
import { KanbanView } from "./operational/KanbanView";
import { TimelineView } from "./operational/TimelineView";
import { CalendarView } from "./operational/CalendarView";
import { AutomationView } from "./operational/AutomationView";
import { TaskDetailSlideOver } from "./operational/TaskDetailSlideOver";
import { COLOR } from "./operational/constants";
import type { Task, TaskGroup, Person, BoardView as BoardViewType, BoardFilters } from "./operational/types";
import type { MentionUser } from "./CommentInput";

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-figtree",
});

interface Props {
  client: Person & { email: string };
  internalUsers: Person[];
}

const EMPTY_FILTERS: BoardFilters = {
  search: "",
  assigneeIds: [],
  statusValues: [],
  reviewerIds: [],
  dateFrom: null,
  dateTo: null,
};

export default function OperationalView({ client, internalUsers }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groups, setGroups] = useState<TaskGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<BoardViewType>("board");
  const [filters, setFilters] = useState<BoardFilters>(EMPTY_FILTERS);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [mentionUsers, setMentionUsers] = useState<MentionUser[]>([]);
  const [bulkAssigning, setBulkAssigning] = useState(false);

  async function loadData() {
    return Promise.all([
      fetch(`/api/tasks?clientId=${client.id}`).then(r => r.json()),
      fetch(`/api/task-groups?clientId=${client.id}`).then(r => r.json()),
    ]).then(([t, g]) => {
      setTasks(Array.isArray(t) ? t : []);
      setGroups(Array.isArray(g) ? g : []);
    }).catch(() => {});
  }

  useEffect(() => {
    setLoading(true);
    setTasks([]);
    setGroups([]);
    loadData().finally(() => setLoading(false));

    // Real-time polling every 15s
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, [client.id]);

  useEffect(() => {
    fetch("/api/users/mentionable").then(r => r.json()).then(data => {
      if (Array.isArray(data)) setMentionUsers(data);
    }).catch(() => {});
  }, []);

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
      result = result.filter(t => t.reviewerId && filters.reviewerIds.includes(t.reviewerId));
    }
    return result;
  }, [tasks, filters]);

  function handleTaskUpdate(updated: Task) {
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
      await Promise.all(
        Array.from(selectedTaskIds).map(id =>
          fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ collaboratorId: personId }),
          }).then(r => r.ok ? r.json() : null)
        )
      );
      const person = personId ? internalUsers.find(u => u.id === personId) ?? null : null;
      setTasks(ts => ts.map(t => selectedTaskIds.has(t.id) ? { ...t, collaboratorId: personId, collaborator: person } : t));
    } finally {
      setBulkAssigning(false);
      setSelectedTaskIds(new Set());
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
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: COLOR.blue }} />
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
        <div className="sticky top-0 z-30 flex items-center gap-3 px-4 py-2 border-b shadow-md"
          style={{ background: "#1a0d2c", borderColor: "#2d1a4a" }}>
          <span className="text-sm font-semibold text-white">
            {selectedTaskIds.size} {selectedTaskIds.size === 1 ? "selecionado" : "selecionados"}
          </span>
          <div className="flex items-center gap-1.5 ml-2 text-white/70 text-sm">
            <UserCheck className="w-4 h-4 flex-shrink-0" />
            <span className="whitespace-nowrap">Atribuir a:</span>
          </div>
          <div style={{ minWidth: 180 }}>
            <PersonCell
              value={null}
              options={internalUsers}
              onChange={handleBulkAssign}
              size={24}
            />
          </div>
          {bulkAssigning && <Loader2 className="w-4 h-4 animate-spin text-white/60" />}
          <button
            onClick={() => setSelectedTaskIds(new Set())}
            className="ml-auto flex items-center gap-1 text-xs text-white/50 hover:text-white transition-colors px-2 py-1 rounded"
          >
            <X className="w-3.5 h-3.5" /> Limpar seleção
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="sticky top-0 z-20 bg-white border-b" style={{ borderColor: COLOR.border }}>
        <BoardToolbar
          activeView={activeView}
          onViewChange={setActiveView}
          filters={filters}
          onFiltersChange={setFilters}
          internalUsers={internalUsers}
        />
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6">
        {activeView === "board" && (
          <BoardView
            tasks={tasks}
            groups={groups}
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
            internalUsers={internalUsers}
            onTaskUpdate={handleTaskUpdate}
            onTaskClick={setSelectedTask}
          />
        )}

        {activeView === "timeline" && (
          <TimelineView
            tasks={filteredTasks}
            groups={groups}
            onTaskClick={setSelectedTask}
          />
        )}

        {activeView === "calendar" && (
          <CalendarView
            tasks={filteredTasks}
            onTaskClick={setSelectedTask}
          />
        )}

        {activeView === "automations" && (
          <AutomationView
            clientId={client.id}
            groups={groups}
            internalUsers={internalUsers}
          />
        )}
      </div>

      {/* Task detail slide-over */}
      {selectedTask && (
        <TaskDetailSlideOver
          task={selectedTask}
          internalUsers={internalUsers}
          clientName={client.name}
          onClose={() => setSelectedTask(null)}
          onUpdate={handleTaskUpdate}
          onDelete={handleTaskDelete}
          mentionUsers={mentionUsers}
        />
      )}
    </div>
  );
}
