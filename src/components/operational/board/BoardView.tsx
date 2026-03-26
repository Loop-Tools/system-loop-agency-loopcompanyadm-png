"use client";
import { useState } from "react";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
  DragStartEvent, DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { Plus, Loader2, Settings2 } from "lucide-react";
import { BoardSection } from "./BoardSection";
import { BoardFooter } from "./BoardFooter";
import { GROUP_COLORS, COLOR, DEFAULT_GROUP_NAMES, COLUMN_DEFS } from "../constants";
import type { Task, TaskGroup, Person } from "../types";

interface BoardViewProps {
  tasks: Task[];
  groups: TaskGroup[];
  internalUsers: Person[];
  clientId: string;
  clientName: string;
  selectedTaskIds: Set<string>;
  onSelect: (id: string, checked: boolean) => void;
  onTaskCreate: (task: Task) => void;
  onTaskUpdate: (task: Task) => void;
  onTaskDelete: (id: string) => void;
  onTaskClick: (task: Task) => void;
  onGroupsChange: (groups: TaskGroup[]) => void;
  onTasksChange: (tasks: Task[]) => void;
  onUpload?: (taskId: string, file: File) => Promise<string>;
  filteredTasks: Task[];
}

export function BoardView({
  tasks, groups, internalUsers, clientId, clientName,
  selectedTaskIds, onSelect, onTaskCreate, onTaskUpdate, onTaskDelete, onTaskClick,
  onGroupsChange, onTasksChange, onUpload, filteredTasks,
}: BoardViewProps) {
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [savingGroup, setSavingGroup] = useState(false);
  const [showColConfig, setShowColConfig] = useState(false);

  // Column visibility (persisted in localStorage)
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const saved = localStorage.getItem("loop-hidden-cols");
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch { return new Set(); }
  });

  function toggleColumn(key: string) {
    setHiddenCols(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem("loop-hidden-cols", JSON.stringify(Array.from(next)));
      return next;
    });
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const sortedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder);

  function handleSort(col: string) {
    if (sortBy === col) {
      if (sortDir === "asc") setSortDir("desc");
      else { setSortBy(null); setSortDir("asc"); }
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
  }

  function getSortedTasks(groupTasks: Task[]): Task[] {
    if (!sortBy) return groupTasks;
    return [...groupTasks].sort((a, b) => {
      let va: string, vb: string;
      if (sortBy === "Elemento") { va = a.title; vb = b.title; }
      else if (sortBy === "Data") { va = a.endDate ?? ""; vb = b.endDate ?? ""; }
      else if (sortBy === "Status") { va = a.status; vb = b.status; }
      else if (sortBy === "Pessoa") { va = a.collaborator?.name ?? ""; vb = b.collaborator?.name ?? ""; }
      else if (sortBy === "Revisor") { va = a.reviewer?.name ?? ""; vb = b.reviewer?.name ?? ""; }
      else if (sortBy === "Atualizado") { va = a.updatedAt; vb = b.updatedAt; }
      else return 0;
      const cmp = va < vb ? -1 : va > vb ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over || active.id === over.id) return;

    const activeIdStr = String(active.id);
    const overIdStr = String(over.id);

    // Group reorder
    if (activeIdStr.startsWith("group-") && overIdStr.startsWith("group-")) {
      const activeGroupId = activeIdStr.replace("group-", "");
      const overGroupId = overIdStr.replace("group-", "");
      const oldIdx = sortedGroups.findIndex(g => g.id === activeGroupId);
      const newIdx = sortedGroups.findIndex(g => g.id === overGroupId);
      if (oldIdx !== -1 && newIdx !== -1) {
        const reordered = arrayMove(sortedGroups, oldIdx, newIdx).map((g, i) => ({ ...g, sortOrder: i }));
        onGroupsChange(reordered);
        fetch("/api/task-groups/reorder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ groups: reordered.map(g => ({ id: g.id, sortOrder: g.sortOrder })) }),
        });
      }
      return;
    }

    // Task reorder within or between groups
    const activeTask = tasks.find(t => t.id === activeIdStr);
    if (!activeTask) return;

    const overTask = tasks.find(t => t.id === overIdStr);
    const targetGroupId = overTask ? overTask.groupId : overIdStr.replace("group-", "");

    if (activeTask.groupId === targetGroupId || overTask) {
      const groupTasks = tasks.filter(t => t.groupId === activeTask.groupId).sort((a, b) => a.sortOrder - b.sortOrder);
      const overGroupTasks = targetGroupId !== activeTask.groupId
        ? tasks.filter(t => t.groupId === targetGroupId).sort((a, b) => a.sortOrder - b.sortOrder)
        : groupTasks;

      const oldIdx = groupTasks.findIndex(t => t.id === activeIdStr);
      const newIdx = overTask ? overGroupTasks.findIndex(t => t.id === overIdStr) : overGroupTasks.length;

      let updatedItems: { id: string; sortOrder: number; groupId?: string | null }[] = [];

      if (activeTask.groupId === targetGroupId) {
        const reordered = arrayMove(groupTasks, oldIdx, newIdx);
        updatedItems = reordered.map((t, i) => ({ id: t.id, sortOrder: i }));
        const reorderedTasks = reordered.map((t, i) => ({ ...t, sortOrder: i }));
        // Replace the group's tasks in the array in the new order so SortableContext positions update
        onTasksChange([
          ...tasks.filter(t => t.groupId !== activeTask.groupId),
          ...reorderedTasks,
        ]);
      } else {
        // Cross-group move
        const movedTask = { ...activeTask, groupId: targetGroupId ?? null };
        const newGroupTasks = [...overGroupTasks.slice(0, newIdx), movedTask, ...overGroupTasks.slice(newIdx)];
        const oldGroupRemaining = groupTasks.filter(t => t.id !== activeIdStr);
        updatedItems = [
          ...oldGroupRemaining.map((t, i) => ({ id: t.id, sortOrder: i })),
          ...newGroupTasks.map((t, i) => ({ id: t.id, sortOrder: i, groupId: targetGroupId ?? null })),
        ];
        const oldGroupUpdated = oldGroupRemaining.map((t, i) => ({ ...t, sortOrder: i }));
        const newGroupUpdated = newGroupTasks.map((t, i) => ({ ...t, sortOrder: i, groupId: targetGroupId ?? null }));
        onTasksChange([
          ...tasks.filter(t => t.groupId !== activeTask.groupId && t.groupId !== targetGroupId),
          ...oldGroupUpdated,
          ...newGroupUpdated,
        ]);
      }

      fetch("/api/tasks/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: updatedItems }),
      });
    }
  }

  async function handleAddGroup() {
    if (!newGroupName.trim()) return;
    setSavingGroup(true);
    try {
      const nextColor = GROUP_COLORS[groups.length % GROUP_COLORS.length];
      const res = await fetch("/api/task-groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, name: newGroupName.trim(), color: nextColor }),
      });
      if (res.ok) {
        onGroupsChange([...groups, await res.json()]);
        setNewGroupName("");
        setAddingGroup(false);
      }
    } finally { setSavingGroup(false); }
  }

  async function handleAddDefaultGroups() {
    setSavingGroup(true);
    try {
      const created: TaskGroup[] = [];
      for (let i = 0; i < DEFAULT_GROUP_NAMES.length; i++) {
        const res = await fetch("/api/task-groups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientId, name: DEFAULT_GROUP_NAMES[i], color: GROUP_COLORS[i] }),
        });
        if (res.ok) created.push(await res.json());
      }
      onGroupsChange([...groups, ...created]);
    } finally { setSavingGroup(false); }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <SortableContext items={sortedGroups.map(g => `group-${g.id}`)} strategy={verticalListSortingStrategy}>
        <div>
          {/* Column config */}
          <div className="flex justify-end mb-2 relative">
            <button
              onClick={() => setShowColConfig(v => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-100 transition-colors"
              style={{ color: COLOR.secondaryText, border: `1px solid ${COLOR.border}` }}>
              <Settings2 className="w-3.5 h-3.5" />
              Configurar colunas
            </button>
            {showColConfig && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setShowColConfig(false)} />
                <div className="absolute right-0 top-full mt-1 z-30 bg-white rounded-xl border shadow-lg p-3 min-w-[200px]"
                  style={{ borderColor: COLOR.border }}>
                  <p className="text-xs font-semibold mb-2" style={{ color: COLOR.primaryText }}>Colunas visíveis</p>
                  <div className="space-y-1.5">
                    {COLUMN_DEFS.filter(c => c.hideable).map(col => (
                      <label key={col.key} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 px-2 py-1 rounded">
                        <input
                          type="checkbox"
                          checked={!hiddenCols.has(col.key)}
                          onChange={() => toggleColumn(col.key)}
                          className="rounded border-slate-300 text-[#e67efa] focus:ring-[#e67efa]"
                        />
                        <span className="text-sm" style={{ color: COLOR.primaryText }}>
                          {col.header === "💬" ? "Comentários" : col.header}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
          {sortedGroups.length === 0 ? (
            <div className="text-center py-12">
              <p className="mb-4" style={{ fontSize: 14, color: COLOR.secondaryText }}>Nenhum grupo ainda.</p>
              <button onClick={handleAddDefaultGroups} disabled={savingGroup}
                className="px-4 py-2 rounded text-white font-medium disabled:opacity-50"
                style={{ background: COLOR.blue, fontSize: 14 }}>
                {savingGroup ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Criar grupos padrão"}
              </button>
            </div>
          ) : (
            sortedGroups.map(group => (
              <BoardSection
                key={group.id}
                group={group}
                tasks={getSortedTasks(filteredTasks.filter(t => t.groupId === group.id))}
                allTasks={tasks.filter(t => t.groupId === group.id)}
                internalUsers={internalUsers}
                clientId={clientId}
                clientName={clientName}
                selectedTaskIds={selectedTaskIds}
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={handleSort}
                onSelect={onSelect}
                onTaskCreate={onTaskCreate}
                onTaskUpdate={onTaskUpdate}
                onTaskDelete={onTaskDelete}
                onTaskClick={onTaskClick}
                onGroupUpdate={g => onGroupsChange(groups.map(x => x.id === g.id ? g : x))}
                onGroupDelete={id => onGroupsChange(groups.filter(g => g.id !== id))}
                onUpload={onUpload}
                hiddenCols={hiddenCols}
              />
            ))
          )}

          {/* Add group */}
          {groups.length > 0 && (
            addingGroup ? (
              <div className="flex items-center gap-2 mt-2">
                <input autoFocus value={newGroupName} onChange={e => setNewGroupName(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") handleAddGroup(); if (e.key === "Escape") { setAddingGroup(false); setNewGroupName(""); } }}
                  placeholder="Nome do grupo..."
                  className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
                  style={{ borderColor: COLOR.border, fontSize: 14 }} />
                <button onClick={handleAddGroup} disabled={savingGroup || !newGroupName.trim()}
                  className="px-4 py-2 rounded text-white font-medium disabled:opacity-40"
                  style={{ background: COLOR.blue, fontSize: 14 }}>
                  {savingGroup ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Criar"}
                </button>
                <button onClick={() => { setAddingGroup(false); setNewGroupName(""); }}
                  className="px-3 py-2 rounded border text-sm"
                  style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}>
                  Cancelar
                </button>
              </div>
            ) : (
              <button onClick={() => setAddingGroup(true)}
                className="flex items-center gap-2 px-3 py-2 rounded transition-colors mt-2"
                style={{ fontSize: 14, color: COLOR.secondaryText }}
                onMouseEnter={e => (e.currentTarget.style.background = COLOR.rowHover)}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                <Plus className="w-4 h-4" /> Adicionar grupo
              </button>
            )
          )}

          <BoardFooter tasks={filteredTasks} />
        </div>
      </SortableContext>
    </DndContext>
  );
}
