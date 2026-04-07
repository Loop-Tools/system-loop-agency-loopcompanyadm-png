"use client";
import { useState } from "react";
import {
  DndContext, DragOverlay, pointerWithin,
  PointerSensor, useSensor, useSensors,
  useDroppable, useDraggable,
} from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Avatar } from "./ui/Avatar";
import { FALLBACK_STATUSES, COLOR } from "./constants";
import type { Task, Person, StatusConfig } from "./types";

interface KanbanViewProps {
  tasks: Task[];
  statuses?: StatusConfig[];
  internalUsers: Person[];
  onTaskUpdate: (task: Task) => void;
  onTaskClick: (task: Task) => void;
}

function KanbanCard({ task, onClick, isDragActive }: { task: Task; onClick: () => void; isDragActive: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={isDragActive ? undefined : onClick}
      style={{
        opacity: isDragging ? 0.35 : 1,
        borderColor: COLOR.border,
        boxShadow: isDragging ? "none" : "0 1px 4px rgba(0,0,0,0.06)",
        touchAction: "none",
        cursor: isDragging ? "grabbing" : "grab",
      }}
      className="bg-white rounded-xl border p-3 group hover:shadow-md transition-shadow select-none"
    >
      <p className="text-sm font-medium leading-snug mb-2 pointer-events-none" style={{ color: COLOR.primaryText }}>
        {task.title}
      </p>
      <div className="flex items-center justify-between mt-1 pointer-events-none">
        {task.collaborator ? (
          <div className="flex items-center gap-1.5">
            <Avatar name={task.collaborator.name} avatar={task.collaborator.avatar} size={20} />
            <span style={{ fontSize: 12, color: COLOR.secondaryText }}>{task.collaborator.name}</span>
          </div>
        ) : <div />}
        {task.endDate && (
          <span style={{ fontSize: 11, color: COLOR.secondaryText }}>
            {format(new Date(task.endDate), "d MMM", { locale: ptBR })}
          </span>
        )}
      </div>
      {task.taskComments?.length > 0 && (
        <div className="mt-2 flex items-center gap-1 pointer-events-none" style={{ fontSize: 11, color: COLOR.secondaryText }}>
          <span>💬</span>
          <span>{task.taskComments.length}</span>
        </div>
      )}
    </div>
  );
}

function KanbanColumn({
  status, tasks, onTaskClick, isDragActive,
}: {
  status: StatusConfig;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  isDragActive: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status.value });

  return (
    <div
      className="flex-shrink-0 rounded-xl flex flex-col transition-colors"
      style={{ width: 240, background: isOver ? "#EEF2FF" : "#F4F5F7" }}
    >
      {/* Column header */}
      <div className="flex items-center gap-2 px-3 py-2.5 rounded-t-xl" style={{ background: status.bg }}>
        <span className="text-sm font-semibold text-white">{status.label}</span>
        <span className="ml-auto text-xs font-bold text-white bg-white/20 rounded-full px-2 py-0.5">
          {tasks.length}
        </span>
      </div>

      {/* Cards */}
      <div
        ref={setNodeRef}
        className="flex-1 p-2 space-y-2 overflow-y-auto"
        style={{
          minHeight: 100,
          border: isOver ? `2px dashed ${status.bg}` : "2px solid transparent",
          borderTop: "none",
          borderRadius: "0 0 12px 12px",
          transition: "border-color 0.15s",
        }}
      >
        {tasks.map(task => (
          <KanbanCard
            key={task.id}
            task={task}
            onClick={() => onTaskClick(task)}
            isDragActive={isDragActive}
          />
        ))}
        {tasks.length === 0 && (
          <div
            className="h-16 rounded-lg border-2 border-dashed flex items-center justify-center"
            style={{ borderColor: isOver ? status.bg : COLOR.border }}
          >
            <span style={{ fontSize: 12, color: isOver ? status.bg : COLOR.placeholder }}>
              {isOver ? "Soltar aqui" : "Sem itens"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanView({ tasks, statuses, internalUsers, onTaskUpdate, onTaskClick }: KanbanViewProps) {
  const list = statuses && statuses.length > 0 ? statuses : FALLBACK_STATUSES;
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  function handleDragStart({ active }: DragStartEvent) {
    const task = tasks.find(t => t.id === String(active.id));
    if (task) setActiveTask(task);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveTask(null);
    if (!over) return;

    const task = tasks.find(t => t.id === String(active.id));
    if (!task) return;

    const targetStatus = list.find(s => s.value === String(over.id));
    if (targetStatus && task.status !== targetStatus.value) {
      // Optimistic update: move card immediately
      onTaskUpdate({ ...task, status: targetStatus.value } as Task);
      fetch(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: targetStatus.value }),
      }).then(r => {
        if (r.ok) return r.json().then(onTaskUpdate);
        // Revert on failure
        onTaskUpdate(task);
      });
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-3 overflow-x-auto pb-4" style={{ minHeight: 400 }}>
        {list.map(status => (
          <KanbanColumn
            key={status.value}
            status={status}
            tasks={tasks.filter(t => t.status === status.value)}
            onTaskClick={onTaskClick}
            isDragActive={activeTask !== null}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask && (
          <div
            className="bg-white rounded-xl border p-3 shadow-2xl rotate-2"
            style={{ borderColor: COLOR.border, width: 240, opacity: 0.95 }}
          >
            <p className="text-sm font-medium" style={{ color: COLOR.primaryText }}>{activeTask.title}</p>
            {activeTask.collaborator && (
              <div className="flex items-center gap-1.5 mt-2">
                <Avatar name={activeTask.collaborator.name} avatar={activeTask.collaborator.avatar} size={18} />
                <span style={{ fontSize: 11, color: COLOR.secondaryText }}>{activeTask.collaborator.name}</span>
              </div>
            )}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
