"use client";
import { useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ChevronRight, ChevronDown, Trash2, MessageSquare } from "lucide-react";
import { StatusPill } from "../ui/StatusPill";
import { PersonCell } from "../ui/PersonCell";
import { MultiPersonCell } from "../ui/MultiPersonCell";
import { DateBadge } from "../ui/DateBadge";
import { AnexoCell } from "../ui/AnexoCell";
import { LinkedContentCell } from "../ui/LinkedContentCell";
import { LinkCell } from "../ui/LinkCell";
import { BOARD_COLS, buildBoardCols, COLOR } from "../constants";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Task, Person, SubItem, StatusConfig } from "../types";
import ConfirmModal from "@/components/ConfirmModal";
import { showToast } from "@/lib/toast";

interface TaskRowProps {
  task: Task;
  internalUsers: Person[];
  clientName: string;
  isSelected: boolean;
  onSelect: (id: string, checked: boolean) => void;
  onUpdate: (updated: Task) => void;
  onDelete: (id: string) => void;
  onClick: () => void;
  onUpload?: (taskId: string, file: File) => Promise<string>;
  hiddenCols?: Set<string>;
  statuses?: StatusConfig[];
}

function relTime(d: string) {
  try { return formatDistanceToNow(new Date(d), { addSuffix: true, locale: ptBR }); } catch { return ""; }
}

export function TaskRow({ task, internalUsers, clientName, isSelected, onSelect, onUpdate, onDelete, onClick, onUpload, hiddenCols = new Set(), statuses }: TaskRowProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const hasSubItems = task.subItems && task.subItems.length > 0;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const patchVersion = useRef(0);
  const latestOptimistic = useRef(task);
  latestOptimistic.current = task;

  async function doDelete() {
    const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    if (!res.ok) return;
    onDelete(task.id);
    showToast("Elemento eliminado.", "success");
  }

  async function patch(data: Partial<Task>) {
    const version = ++patchVersion.current;
    const optimistic = { ...latestOptimistic.current, ...data } as Task;
    latestOptimistic.current = optimistic;
    onUpdate(optimistic);
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    // Ignore stale responses — only the last patch in a burst applies server data
    if (version !== patchVersion.current) return;
    if (res.ok) {
      const server = await res.json();
      onUpdate(server);
    } else {
      // Revert to the latest optimistic value (not stale closure task)
      onUpdate(latestOptimistic.current);
    }
  }

  async function handleUpload(file: File) {
    if (!onUpload) return "";
    return onUpload(task.id, file);
  }

  return (
    <>
      <div
        ref={setNodeRef}
        style={{
          transform: CSS.Transform.toString(transform),
          transition,
          opacity: isDragging ? 0.5 : 1,
          zIndex: isDragging ? 100 : undefined,
          display: "grid",
          gridTemplateColumns: buildBoardCols(hiddenCols),
          height: 36,
          alignItems: "center",
          borderBottom: `1px solid ${COLOR.border}`,
          background: isSelected ? COLOR.rowSelected : undefined,
        }}
        className={`group/row transition-colors cursor-default ${!isSelected ? "hover:bg-slate-50" : ""}`}>

        {/* Checkbox + drag handle */}
        <div className="flex items-center justify-center gap-0.5 px-1">
          <div {...attributes} {...listeners} className="opacity-20 group-hover/row:opacity-70 cursor-grab active:cursor-grabbing flex-shrink-0" style={{ touchAction: "none" }}>
            <GripVertical className="w-3 h-3" style={{ color: COLOR.secondaryText }} />
          </div>
          <input type="checkbox" checked={isSelected} onChange={e => onSelect(task.id, e.target.checked)}
            className="rounded cursor-pointer" style={{ accentColor: COLOR.blue, width: 14, height: 14 }} />
        </div>

        {/* Elemento (name) */}
        <div className="flex items-center gap-1 px-2 min-w-0">
          {hasSubItems && (
            <button onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}
              className="flex-shrink-0 p-0.5 rounded hover:bg-slate-200 transition-colors">
              {expanded
                ? <ChevronDown className="w-3 h-3" style={{ color: COLOR.secondaryText }} />
                : <ChevronRight className="w-3 h-3" style={{ color: COLOR.secondaryText }} />
              }
            </button>
          )}
          <button onClick={onClick}
            className="flex-1 text-left truncate transition-colors hover:underline"
            style={{ fontSize: 14, color: isSelected ? COLOR.blue : COLOR.primaryText, fontWeight: 400 }}>
            {task.title}
          </button>
        </div>

        {/* Comentários */}
        {!hiddenCols.has("comments") && <div className="flex items-center justify-center px-1">
          {(task.taskComments?.length ?? 0) > 0 ? (
            <button onClick={onClick} className="flex items-center gap-0.5 hover:opacity-70 transition-opacity" title={`${task.taskComments.length} comentário(s)`}>
              <MessageSquare className="w-3.5 h-3.5" style={{ color: COLOR.blue }} />
              <span style={{ fontSize: 11, color: COLOR.blue, fontWeight: 600 }}>{task.taskComments.length}</span>
            </button>
          ) : (
            <button onClick={onClick} className="flex items-center hover:opacity-70 transition-opacity" title="Comentários">
              <MessageSquare className="w-3.5 h-3.5 opacity-30" style={{ color: COLOR.secondaryText }} />
            </button>
          )}
        </div>}

        {/* Pessoa */}
        {!hiddenCols.has("person") && <div className="flex items-center justify-center px-1">
          <MultiPersonCell
            value={task.assignees?.map(a => a.user) ?? (task.collaborator ? [task.collaborator] : [])}
            options={internalUsers}
            onChange={ids => patch({ assigneeIds: ids } as any)}
            size={26} />
        </div>}

        {/* Data */}
        {!hiddenCols.has("date") && <div className="flex items-center justify-center px-1">
          <DateBadge value={task.endDate} taskStatus={task.status}
            onChange={v => patch({ endDate: v } as any)} />
        </div>}

        {/* Status */}
        {!hiddenCols.has("status") && <div className="flex items-center justify-center px-1">
          <StatusPill status={task.status} onChange={s => patch({ status: s })} statuses={statuses} />
        </div>}

        {/* Revisor */}
        {!hiddenCols.has("reviewer") && <div className="flex items-center justify-center px-1">
          <MultiPersonCell
            value={task.reviewers?.map(r => r.user) ?? []}
            options={internalUsers}
            onChange={ids => patch({ reviewerIds: ids } as any)}
            size={26} />
        </div>}

        {/* Conteúdo */}
        {!hiddenCols.has("content") && <div className="flex items-center justify-center px-1 overflow-hidden">
          <LinkedContentCell
            task={task}
            clientName={clientName}
            onTaskUpdate={onUpdate}
            variant="inline" />
        </div>}

        {/* Anexo */}
        {!hiddenCols.has("attachment") && <div className="flex items-center justify-center px-1">
          <AnexoCell
            value={task.briefFile}
            onChange={url => patch({ briefFile: url } as any)} />
        </div>}

        {/* Link */}
        {!hiddenCols.has("link") && <div className="flex items-center justify-center px-1">
          <LinkCell
            value={task.contentUrl}
            onChange={url => patch({ contentUrl: url } as any)} />
        </div>}

        {/* Atualizado / Eliminar */}
        {!hiddenCols.has("updated") && <div className="px-1 flex items-center justify-center overflow-hidden">
          <span className="truncate flex-1 group-hover/row:hidden" style={{ fontSize: 12, color: COLOR.secondaryText }}>
            {relTime(task.updatedAt)}
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); setConfirmDelete(true); }}
            className="hidden group-hover/row:flex items-center gap-1 rounded px-2 py-1 hover:bg-red-50 transition-colors"
            style={{ fontSize: 12, color: COLOR.danger }}
            title="Eliminar elemento"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Eliminar
          </button>
        </div>}
      </div>

      {/* Subitems */}
      {expanded && hasSubItems && task.subItems.map((si: SubItem) => (
        <SubItemRowInline key={si.id} subItem={si} internalUsers={internalUsers} taskId={task.id}
          statuses={statuses}
          onUpdate={(updated) => {
            onUpdate({ ...task, subItems: task.subItems.map(s => s.id === updated.id ? updated : s) });
          }} />
      ))}

      {confirmDelete && (
        <ConfirmModal
          title="Eliminar elemento"
          message={`Tem certeza que deseja eliminar "${task.title}"?`}
          confirmLabel="Eliminar"
          onConfirm={async () => { await doDelete(); setConfirmDelete(false); }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}

function SubItemRowInline({ subItem, internalUsers, taskId, onUpdate, statuses }: {
  subItem: SubItem;
  internalUsers: Person[];
  taskId: string;
  onUpdate: (s: SubItem) => void;
  statuses?: StatusConfig[];
}) {
  async function patch(data: Partial<SubItem>) {
    const res = await fetch(`/api/subitems/${subItem.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) onUpdate(await res.json());
  }

  return (
    <div
      style={{
        height: 34,
        borderBottom: `1px solid ${COLOR.border}`,
        background: "#FAFBFC",
        display: "grid",
        gridTemplateColumns: BOARD_COLS,
        alignItems: "center",
      }}>
      {/* Checkbox + indent */}
      <div className="flex items-center justify-center px-1 pl-8">
        <input
          type="checkbox"
          checked={subItem.status === "DONE" || subItem.status === "FINALIZADO"}
          onChange={e => patch({ status: e.target.checked ? "DONE" : "PENDING" } as any)}
          className="rounded"
          style={{ accentColor: COLOR.blue, width: 12, height: 12 }}
        />
      </div>

      {/* Name */}
      <div className="flex items-center pl-8 pr-2 min-w-0 relative">
        {/* L-shape connector */}
        <div className="absolute left-3 top-0 bottom-1/2 w-px" style={{ background: "#D0D4E4" }} />
        <div className="absolute left-3 top-1/2 w-4 h-px" style={{ background: "#D0D4E4" }} />
        <span className="truncate" style={{ fontSize: 13, color: COLOR.primaryText }}>{subItem.name}</span>
      </div>

      {/* Comentários (vazio em subitems) */}
      <div />

      {/* Pessoa */}
      <div className="flex items-center justify-center px-1">
        <PersonCell value={subItem.assignee} options={internalUsers}
          onChange={id => patch({ assigneeId: id } as any)} size={22} />
      </div>

      {/* Data */}
      <div className="flex items-center justify-center px-1">
        <DateBadge value={subItem.dueDate} taskStatus={subItem.status}
          onChange={v => patch({ dueDate: v } as any)} />
      </div>

      {/* Status */}
      <div className="px-2">
        <StatusPill status={subItem.status} onChange={s => patch({ status: s })} size="sm" statuses={statuses} />
      </div>

      {/* Reviewer (empty for subitems) */}
      <div />
      {/* Content (empty for subitems) */}
      <div />
      {/* Updated */}
      <div className="px-2 truncate" style={{ fontSize: 11, color: COLOR.secondaryText }}>
        {subItem.updatedAt ? formatDistanceToNow(new Date(subItem.updatedAt), { addSuffix: true, locale: ptBR }) : ""}
      </div>
    </div>
  );
}
