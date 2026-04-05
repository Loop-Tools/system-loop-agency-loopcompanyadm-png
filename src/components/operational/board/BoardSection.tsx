"use client";
import { useState } from "react";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GroupHeader } from "./GroupHeader";
import { ColumnHeaders } from "./ColumnHeaders";
import { TaskRow } from "./TaskRow";
import { InlineTaskCreate } from "./InlineTaskCreate";
import { GroupFooter } from "./GroupFooter";
import { COLOR } from "../constants";
import type { Task, TaskGroup, Person, StatusConfig } from "../types";
import ConfirmModal from "@/components/ConfirmModal";
import { showToast } from "@/lib/toast";

interface BoardSectionProps {
  group: TaskGroup;
  tasks: Task[];
  allTasks: Task[];
  internalUsers: Person[];
  clientId: string;
  clientName: string;
  selectedTaskIds: Set<string>;
  sortBy: string | null;
  sortDir: "asc" | "desc";
  onSort: (col: string) => void;
  onSelect: (id: string, checked: boolean) => void;
  onTaskCreate: (task: Task) => void;
  onTaskUpdate: (task: Task) => void;
  onTaskDelete: (id: string) => void;
  onTaskClick: (task: Task) => void;
  onGroupUpdate: (group: TaskGroup) => void;
  onGroupDelete: (id: string) => void;
  onUpload?: (taskId: string, file: File) => Promise<string>;
  hiddenCols?: Set<string>;
  statuses?: StatusConfig[];
}

export function BoardSection({
  group, tasks, allTasks, internalUsers, clientId, clientName,
  selectedTaskIds, sortBy, sortDir, onSort,
  onSelect, onTaskCreate, onTaskUpdate, onTaskDelete, onTaskClick,
  onGroupUpdate, onGroupDelete, onUpload, hiddenCols = new Set(), statuses,
}: BoardSectionProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);

  // DnD for the group itself (so groups can be reordered)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `group-${group.id}`,
    data: { type: "group", group },
  });

  const pendingCount = tasks.filter(t => t.status !== "DONE" && t.status !== "FINALIZADO").length;

  const selectedInGroup = tasks.filter(t => selectedTaskIds.has(t.id)).length;
  const selectState: "none" | "some" | "all" =
    tasks.length === 0 ? "none" : selectedInGroup === 0 ? "none" : selectedInGroup === tasks.length ? "all" : "some";

  function handleSelectAll(checked: boolean) {
    tasks.forEach(t => onSelect(t.id, checked));
  }

  async function handleRename(name: string) {
    const res = await fetch(`/api/task-groups/${group.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) onGroupUpdate(await res.json());
  }

  async function handleColorChange(color: string) {
    const res = await fetch(`/api/task-groups/${group.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ color }),
    });
    if (res.ok) onGroupUpdate(await res.json());
  }

  async function doDeleteGroup() {
    const res = await fetch(`/api/task-groups/${group.id}`, { method: "DELETE" });
    if (res.ok) onGroupDelete(group.id);
  }

  function handleDelete() {
    if (tasks.length > 0) {
      showToast(`Este grupo tem ${tasks.length} tarefa(s). Mova-as antes de eliminar.`, "error");
      return;
    }
    setConfirmDeleteGroup(true);
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.7 : 1,
        marginBottom: 24,
        borderRadius: 12,
        overflow: "hidden",
        border: `1px solid ${COLOR.border}`,
      }}>
      <GroupHeader
        group={group}
        taskCount={tasks.length}
        pendingCount={pendingCount}
        collapsed={collapsed}
        selectState={selectState}
        onToggle={() => setCollapsed(v => !v)}
        onSelectAll={handleSelectAll}
        onRename={handleRename}
        onDelete={handleDelete}
        onColorChange={handleColorChange}
        dragHandleProps={{ ...attributes, ...listeners }}
      />

      {!collapsed && (
        <>
          <div style={{ overflowX: "auto", background: COLOR.surface }}>
            <div style={{ minWidth: 950 }}>
              <ColumnHeaders sortBy={sortBy} sortDir={sortDir} onSort={onSort} hiddenCols={hiddenCols} />

              <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                {tasks.map(task => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    internalUsers={internalUsers}
                    clientName={clientName}
                    isSelected={selectedTaskIds.has(task.id)}
                    onSelect={onSelect}
                    onUpdate={onTaskUpdate}
                    onDelete={onTaskDelete}
                    onClick={() => onTaskClick(task)}
                    onUpload={onUpload}
                    hiddenCols={hiddenCols}
                    statuses={statuses}
                  />
                ))}
              </SortableContext>

              <InlineTaskCreate
                groupId={group.id}
                clientId={clientId}
                internalUsers={internalUsers}
                onCreate={onTaskCreate}
                hiddenCols={hiddenCols}
              />
            </div>
          </div>
          <GroupFooter tasks={tasks} statuses={statuses} />
        </>
      )}

      {confirmDeleteGroup && (
        <ConfirmModal
          title="Eliminar grupo"
          message={`Tem certeza que deseja eliminar o grupo "${group.name}"?`}
          confirmLabel="Eliminar"
          onConfirm={async () => { await doDeleteGroup(); setConfirmDeleteGroup(false); }}
          onCancel={() => setConfirmDeleteGroup(false)}
        />
      )}
    </div>
  );
}
