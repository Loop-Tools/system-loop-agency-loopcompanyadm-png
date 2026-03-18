"use client";
import { useState, useEffect, useMemo } from "react";
import { Figtree } from "next/font/google";
import { Loader2 } from "lucide-react";
import { BoardToolbar } from "./operational/ui/BoardToolbar";
import { BoardView } from "./operational/board/BoardView";
import { KanbanView } from "./operational/KanbanView";
import { TimelineView } from "./operational/TimelineView";
import { CalendarView } from "./operational/CalendarView";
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
