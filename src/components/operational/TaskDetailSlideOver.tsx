"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { X, Trash2, Plus, Paperclip, Link2, ExternalLink, Calendar as CalendarIcon, ChevronDown, ChevronRight, HardDrive, Folder } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { StatusPill } from "./ui/StatusPill";
import { PersonCell } from "./ui/PersonCell";
import { MultiPersonCell } from "./ui/MultiPersonCell";
import { DateBadge } from "./ui/DateBadge";
import { ContentCell } from "./ui/ContentCell";
import { AnexoCell } from "./ui/AnexoCell";
import { LinkedContentCell } from "./ui/LinkedContentCell";
import { Avatar } from "./ui/Avatar";
import { COLOR } from "./constants";
import type { Task, Person, SubItem, TaskComment, ActivityLogEntry, StatusConfig } from "./types";
import CommentInput, { CommentAttachment, Attachment, MentionUser, MentionText } from "@/components/CommentInput";
import ConfirmModal from "@/components/ConfirmModal";
import { showToast } from "@/lib/toast";
import LoopSpinner from "@/components/LoopSpinner";
import DrivePickerModal from "@/components/drive/DrivePickerModal";
import { parseDriveUrl, driveInternalHref } from "@/lib/driveUrl";

type Tab = "details" | "subitems" | "comments" | "activity";

/** Renders text with clickable links. Google Drive URLs (files and folders
 *  in the tenant's connected Drive) are rewritten to internal deep links so
 *  clicking them opens the in-app Drive browser instead of drive.google.com.
 *  Google Docs/Sheets/Slides fall through as external links. */
function Linkify({ text }: { text: string }) {
  const urlRegex = /(https?:\/\/[^\s<]+)/g;
  const parts = text.split(urlRegex);
  return (
    <>
      {parts.map((part, i) => {
        if (!urlRegex.test(part)) return <span key={i}>{part}</span>;
        const parsed = parseDriveUrl(part);
        if (parsed) {
          return (
            <Link
              key={i}
              href={driveInternalHref(parsed)}
              className="text-violet-600 hover:text-violet-700 hover:underline break-all font-medium"
              onClick={e => e.stopPropagation()}
            >
              {part}
            </Link>
          );
        }
        return (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer"
            className="text-[#0073EA] hover:underline break-all"
            onClick={e => e.stopPropagation()}>
            {part}
          </a>
        );
      })}
    </>
  );
}

interface TaskDetailSlideOverProps {
  task: Task;
  internalUsers: Person[];
  statuses?: StatusConfig[];
  clientName: string;
  onClose: () => void;
  onUpdate: (task: Task) => void;
  onDelete: (id: string) => void;
  mentionUsers?: MentionUser[];
  readOnly?: boolean;
}

function activityLabel(entry: ActivityLogEntry): string {
  try {
    const d = JSON.parse(entry.details);
    if (entry.action === "status_changed") return `Status alterado de "${d.from}" para "${d.to}"`;
    if (entry.action === "assigned") return `Atribuído a colaborador`;
    if (entry.action === "comment_added") return `Comentário adicionado`;
  } catch {}
  return entry.action.replace(/_/g, " ");
}

export function TaskDetailSlideOver({ task, internalUsers, statuses, clientName, onClose, onUpdate, onDelete, mentionUsers = [], readOnly = false }: TaskDetailSlideOverProps) {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id ?? null;
  const canDeleteAnyComment = session?.user?.role === "ADMIN" || session?.user?.role === "DIRECTOR";
  const [tab, setTab] = useState<Tab>("details");
  const [draft, setDraft] = useState(task);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [comment, setComment] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [subitems, setSubitems] = useState<SubItem[]>(task.subItems || []);
  const [newSubitemName, setNewSubitemName] = useState("");
  const [addingSubitem, setAddingSubitem] = useState(false);
  const [visible, setVisible] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [showDrivePicker, setShowDrivePicker] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  useEffect(() => { requestAnimationFrame(() => setVisible(true)); }, []);

  useEffect(() => {
    setDraft(task);
    setSubitems(task.subItems || []);
    // If the task came from the light list (no comments/activity), fetch full data
    if (!task.taskComments) {
      fetch(`/api/tasks/${task.id}`).then(r => r.ok ? r.json() : null).then(full => {
        if (full) {
          setDraft(full);
          setSubitems(full.subItems || []);
          onUpdate(full);
        }
      }).catch(() => {});
    }
  }, [task.id]);

  function handleClose() {
    setVisible(false);
    setTimeout(onClose, 250);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/tasks/${draft.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          status: draft.status,
          collaboratorId: draft.collaboratorId,
          reviewerIds: (draft.reviewers ?? []).map(r => r.user.id),
          endDate: draft.endDate,
          startDate: draft.startDate,
          notes: draft.notes,
          videoCount: draft.videoCount,
          contentFile: draft.contentFile,
          contentUrl: draft.contentUrl,
          briefFile: draft.briefFile,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        // Start the close animation first, then push the update to the parent
        // AFTER the slide-over has unmounted. This prevents a race where the
        // parent's state update could re-render the sidebar mid-close.
        handleClose();
        setTimeout(() => onUpdate(updated), 300);
      }
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    if (!res.ok) return;
    onDelete(task.id);
    showToast("Tarefa eliminada.", "success");
    handleClose();
  }

  async function handleSendComment() {
    if (!comment.trim() || sendingComment) return;
    setSendingComment(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: comment.trim() }),
      });
      if (res.ok) {
        const newComment = await res.json();
        const updated = { ...draft, taskComments: [...(draft.taskComments || []), newComment] };
        setDraft(updated);
        onUpdate(updated);
        setComment("");
      }
    } finally { setSendingComment(false); }
  }

  async function handleDeleteComment(commentId: string) {
    const previous = draft.taskComments || [];
    const next = previous.filter(c => c.id !== commentId);
    const optimistic = { ...draft, taskComments: next };
    setDraft(optimistic);
    onUpdate(optimistic);
    const res = await fetch(`/api/tasks/${task.id}/comment/${commentId}`, { method: "DELETE" });
    if (!res.ok) {
      // Roll back on failure
      const rolledBack = { ...draft, taskComments: previous };
      setDraft(rolledBack);
      onUpdate(rolledBack);
      showToast("Não foi possível eliminar o comentário.", "error");
    }
  }

  async function handleSendCommentWithAttachment(text: string, attachment: Attachment | null) {
    try {
      const res = await fetch(`/api/tasks/${task.id}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, attachmentUrl: attachment?.url || null, attachmentType: attachment?.type || null }),
      });
      if (res.ok) {
        const newComment = await res.json();
        const updated = { ...draft, taskComments: [...(draft.taskComments || []), newComment] };
        setDraft(updated);
        onUpdate(updated);
      }
    } catch (err) {
      console.error("[handleSendCommentWithAttachment] Erro ao enviar comentário:", err);
    }
  }

  async function handleAddSubitem() {
    if (!newSubitemName.trim()) return;
    const res = await fetch(`/api/tasks/${task.id}/subitems`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newSubitemName.trim() }),
    });
    if (res.ok) {
      const si = await res.json();
      const newSubitems = [...subitems, si];
      setSubitems(newSubitems);
      onUpdate({ ...draft, subItems: newSubitems });
      setNewSubitemName("");
      setAddingSubitem(false);
    }
  }

  async function handleUpdateSubitem(id: string, data: Partial<SubItem>) {
    const res = await fetch(`/api/subitems/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      const newSubs = subitems.map(s => s.id === id ? updated : s);
      setSubitems(newSubs);
      onUpdate({ ...draft, subItems: newSubs });
    }
  }

  async function handleDeleteSubitem(id: string) {
    await fetch(`/api/subitems/${id}`, { method: "DELETE" });
    const newSubs = subitems.filter(s => s.id !== id);
    setSubitems(newSubs);
    onUpdate({ ...draft, subItems: newSubs });
  }

  const comments = draft.taskComments || [];
  const activityLog = draft.activityLog || [];

  const tabs: { id: Tab; label: string }[] = [
    { id: "details", label: "Detalhes" },
    { id: "subitems", label: `Subitens${subitems.length > 0 ? ` (${subitems.length})` : ""}` },
    { id: "comments", label: `Comentários${comments.length > 0 ? ` (${comments.length})` : ""}` },
    { id: "activity", label: "Actividade" },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[9998] transition-all"
        style={{
          opacity: visible ? 1 : 0,
          background: "rgba(0,0,0,0.25)",
          backdropFilter: visible ? "blur(4px)" : "blur(0px)",
          WebkitBackdropFilter: visible ? "blur(4px)" : "blur(0px)",
          transitionDuration: "280ms",
          transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
        }}
        onClick={handleClose}
      />

      {/* Panel */}
      <div
        className="fixed right-0 top-0 bottom-0 z-[9999] flex flex-col bg-white transition-transform"
        style={{
          width: "min(580px, 100vw)",
          transform: visible ? "translateX(0)" : "translateX(100%)",
          transitionDuration: "320ms",
          transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
          boxShadow: "-8px 0 32px rgba(0,0,0,0.10), -2px 0 8px rgba(0,0,0,0.06)",
        }}
      >
        {/* Header */}
        <div className="flex items-start gap-3 px-6 py-4 border-b" style={{ borderColor: COLOR.border }}>
          <div className="flex-1 min-w-0">
            <input
              value={draft.title}
              onChange={e => setDraft(d => ({ ...d, title: e.target.value }))}
              className="w-full font-semibold bg-transparent focus:outline-none focus:border-b-2 border-b border-transparent"
              style={{ fontSize: 18, color: COLOR.primaryText }}
            />
            {draft.group && (
              <span
                className="text-xs px-2 py-0.5 rounded mt-1 inline-block"
                style={{ background: draft.group.color + "22", color: draft.group.color, fontWeight: 600 }}
              >
                {draft.group.name}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={() => setConfirmDelete(true)} className="p-1.5 rounded hover:bg-red-50 transition-colors" title="Eliminar tarefa">
              <Trash2 className="w-4 h-4" style={{ color: COLOR.danger }} />
            </button>
            <button onClick={handleClose} className="p-1.5 rounded hover:bg-slate-100 transition-colors">
              <X className="w-4 h-4" style={{ color: COLOR.secondaryText }} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b" style={{ borderColor: COLOR.border }}>
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="px-4 py-2.5 text-sm transition-colors relative"
              style={{ color: tab === t.id ? COLOR.blue : COLOR.secondaryText, fontWeight: tab === t.id ? 600 : 400 }}
            >
              {t.label}
              {tab === t.id && <div className="absolute bottom-0 left-0 right-0 h-0.5" style={{ background: COLOR.blue }} />}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">

          {/* DETAILS */}
          {tab === "details" && (
            <div className="p-6 space-y-4">
              {/* Status + Pessoa/Revisor side by side */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: COLOR.secondaryText }}>Status</label>
                  <StatusPill status={draft.status} onChange={s => setDraft(d => ({ ...d, status: s }))} statuses={statuses} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: COLOR.secondaryText }}>Pessoa / Revisor</label>
                  <div className="border rounded-lg divide-y divide-slate-200" style={{ borderColor: COLOR.border }}>
                    <div className="flex items-center gap-2 px-3 py-2">
                      <PersonCell
                        value={draft.collaborator}
                        options={internalUsers}
                        onChange={id => setDraft(d => ({
                          ...d,
                          collaboratorId: id as string | null,
                          collaborator: id ? (internalUsers.find(u => u.id === id) ?? null) : null,
                        }))}
                        size={22}
                      />
                      <span className="text-[13px] truncate" style={{ color: draft.collaborator ? COLOR.primaryText : COLOR.placeholder }}>
                        {draft.collaborator?.name ?? "Pessoa"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2">
                      <MultiPersonCell
                        value={(draft.reviewers ?? []).map(r => r.user)}
                        options={internalUsers}
                        onChange={ids => setDraft(d => ({
                          ...d,
                          reviewers: ids
                            .map(id => internalUsers.find(u => u.id === id))
                            .filter((u): u is Person => !!u)
                            .map(u => ({ id: u.id, user: u })),
                        }))}
                        size={22}
                      />
                      <span className="text-[13px] truncate" style={{ color: (draft.reviewers?.length ?? 0) > 0 ? COLOR.primaryText : COLOR.placeholder }}>
                        {(draft.reviewers?.length ?? 0) === 0
                          ? "Revisor"
                          : draft.reviewers!.length === 1
                            ? draft.reviewers![0].user.name
                            : `${draft.reviewers!.length} revisores`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: COLOR.secondaryText }}>Data início</label>
                  <DateBadge value={draft.startDate} onChange={v => setDraft(d => ({ ...d, startDate: v }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: COLOR.secondaryText }}>Data fim</label>
                  <DateBadge value={draft.endDate} taskStatus={draft.status} onChange={v => setDraft(d => ({ ...d, endDate: v }))} />
                </div>
              </div>

              {/* Observações */}
              <div>
                <button
                  type="button"
                  onClick={() => setNotesOpen(v => !v)}
                  className="flex items-center gap-1.5 w-full text-left"
                >
                  {notesOpen
                    ? <ChevronDown className="w-3.5 h-3.5 flex-shrink-0" style={{ color: COLOR.secondaryText }} />
                    : <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" style={{ color: COLOR.secondaryText }} />}
                  <span className="text-xs font-medium" style={{ color: COLOR.secondaryText }}>Observações</span>
                </button>
                {!notesOpen && draft.notes ? (
                  <div
                    onClick={() => setNotesOpen(true)}
                    className="mt-1.5 border rounded-lg px-3 py-2 cursor-pointer hover:border-slate-300 transition-colors"
                    style={{ borderColor: COLOR.border, maxHeight: 72, overflow: "hidden", position: "relative" }}
                  >
                    <p className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: COLOR.primaryText }}>
                      <Linkify text={draft.notes} />
                    </p>
                    <div className="absolute bottom-0 left-0 right-0 h-6 pointer-events-none"
                      style={{ background: "linear-gradient(transparent, white)" }} />
                  </div>
                ) : !notesOpen && !draft.notes ? (
                  <button
                    onClick={() => setNotesOpen(true)}
                    className="mt-1.5 w-full text-left border border-dashed rounded-lg px-3 py-2 text-sm transition-colors hover:border-slate-300"
                    style={{ borderColor: COLOR.border, color: COLOR.placeholder }}
                  >
                    Adicionar observações...
                  </button>
                ) : (
                  <textarea
                    value={draft.notes ?? ""}
                    onChange={e => {
                      setDraft(d => ({ ...d, notes: e.target.value || null }));
                      const el = e.target;
                      el.style.height = "auto";
                      el.style.height = Math.max(80, el.scrollHeight) + "px";
                    }}
                    ref={el => {
                      if (el) {
                        el.style.height = "auto";
                        el.style.height = Math.max(80, el.scrollHeight) + "px";
                        el.focus();
                      }
                    }}
                    placeholder="Adicionar observações..."
                    rows={3}
                    className="mt-1.5 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 resize-vertical"
                    style={{ borderColor: COLOR.border, color: COLOR.primaryText, fontSize: 14, minHeight: 80 }}
                  />
                )}
              </div>

              {/* Conteúdo */}
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: COLOR.secondaryText }}>Conteúdo</label>
                <LinkedContentCell
                  task={draft}
                  clientName={clientName}
                  onTaskUpdate={updatedTask => { setDraft(updatedTask); onUpdate(updatedTask); }}
                  variant="panel" />
              </div>

              {/* Anexo + Link side by side */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: COLOR.secondaryText }}>Anexo</label>
                  <label className="flex items-center gap-2 border rounded-lg px-3 py-2.5 cursor-pointer hover:bg-slate-50 transition-colors"
                    style={{ borderColor: draft.briefFile ? COLOR.blue : COLOR.border }}>
                    {draft.briefFile ? (
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <Paperclip className="w-3.5 h-3.5 flex-shrink-0" style={{ color: COLOR.blue }} />
                        <a href={draft.briefFile} target="_blank" rel="noopener noreferrer"
                          className="text-xs truncate hover:underline flex-1" style={{ color: COLOR.blue }}
                          onClick={e => e.stopPropagation()}>
                          {draft.briefFile.split("/").pop()}
                        </a>
                        <button
                          type="button"
                          onClick={e => { e.preventDefault(); setDraft(d => ({ ...d, briefFile: null })); }}
                          className="p-0.5 rounded hover:bg-red-50 flex-shrink-0"
                          style={{ color: COLOR.danger }}>
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5" style={{ color: COLOR.secondaryText, fontSize: 13 }}>
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>Anexar arquivo</span>
                      </div>
                    )}
                    <input type="file" className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
                      onChange={async e => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const form = new FormData();
                        form.append("file", file);
                        const res = await fetch("/api/upload", { method: "POST", body: form });
                        if (res.ok) {
                          const { url } = await res.json();
                          setDraft(d => ({ ...d, briefFile: url }));
                        }
                      }} />
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: COLOR.secondaryText }}>Link</label>
                  {draft.contentUrl ? (() => {
                    const parsedDrive = parseDriveUrl(draft.contentUrl);
                    const internalHref = parsedDrive ? driveInternalHref(parsedDrive) : null;
                    const Icon = parsedDrive
                      ? (parsedDrive.kind === "folder" ? Folder : HardDrive)
                      : ExternalLink;
                    const borderColor = parsedDrive ? "#8B5CF6" : COLOR.blue;
                    const textColor = parsedDrive ? "#7c3aed" : COLOR.blue;
                    return (
                      <div className="flex items-center gap-1.5 border rounded-lg px-3 py-2.5" style={{ borderColor }}>
                        <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: textColor }} />
                        {internalHref ? (
                          <Link href={internalHref}
                            className="text-xs truncate hover:underline flex-1"
                            style={{ color: textColor }}>
                            {parsedDrive?.kind === "folder" ? "Abrir pasta no Drive" : "Abrir arquivo no Drive"} — {draft.contentUrl}
                          </Link>
                        ) : (
                          <a href={draft.contentUrl} target="_blank" rel="noopener noreferrer"
                            className="text-xs truncate hover:underline flex-1" style={{ color: textColor }}>
                            {draft.contentUrl}
                          </a>
                        )}
                        <button type="button" onClick={() => setDraft(d => ({ ...d, contentUrl: null }))}
                          className="p-0.5 rounded hover:bg-red-50 flex-shrink-0" style={{ color: COLOR.danger }}>
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })() : !showLinkInput ? (
                    <div className="flex gap-1.5">
                      <button onClick={() => setShowLinkInput(true)}
                        className="flex items-center gap-1.5 border rounded-lg px-3 py-2.5 flex-1 hover:bg-slate-50 transition-colors"
                        style={{ borderColor: COLOR.border, color: COLOR.secondaryText, fontSize: 13 }}>
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Anexar link</span>
                      </button>
                      <button onClick={() => setShowDrivePicker(true)}
                        className="flex items-center gap-1.5 border rounded-lg px-3 py-2.5 hover:bg-violet-50 transition-colors"
                        style={{ borderColor: "#ddd6fe", color: "#7c3aed", fontSize: 13 }}>
                        <HardDrive className="w-3.5 h-3.5" />
                        <span>Escolher do Drive</span>
                      </button>
                    </div>
                  ) : (
                    <div className="border rounded-lg px-3 py-2 space-y-1.5" style={{ borderColor: COLOR.border }}>
                      <input type="url" value={linkUrl} onChange={e => setLinkUrl(e.target.value)}
                        placeholder="https://..." autoFocus
                        className="w-full border rounded px-2 py-1 text-xs focus:outline-none focus:ring-1"
                        style={{ borderColor: COLOR.border }}
                        onKeyDown={e => { if (e.key === "Enter" && linkUrl.trim()) { setDraft(d => ({ ...d, contentUrl: linkUrl.trim() })); setLinkUrl(""); setShowLinkInput(false); } if (e.key === "Escape") { setShowLinkInput(false); setLinkUrl(""); } }} />
                      <div className="flex gap-1.5">
                        <button onClick={() => { if (linkUrl.trim()) { setDraft(d => ({ ...d, contentUrl: linkUrl.trim() })); setLinkUrl(""); setShowLinkInput(false); } }}
                          disabled={!linkUrl.trim()}
                          className="px-2 py-0.5 text-[11px] font-semibold rounded text-white disabled:opacity-50"
                          style={{ background: COLOR.blue }}>
                          OK
                        </button>
                        <button onClick={() => { setShowLinkInput(false); setLinkUrl(""); }}
                          className="px-2 py-0.5 text-[11px] rounded border"
                          style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}>
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Google Calendar */}
              {draft.endDate && (
                <div>
                  <a
                    href={(() => {
                      const start = draft.startDate ? new Date(draft.startDate) : new Date(draft.endDate!);
                      const end = new Date(draft.endDate!);
                      const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
                      return `https://calendar.google.com/calendar/event?action=TEMPLATE&text=${encodeURIComponent(draft.title)}&dates=${fmt(start)}/${fmt(end)}&details=${encodeURIComponent(draft.notes || "Tarefa do Loop Tools")}&location=Loop Tools`;
                    })()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 border rounded-lg p-3 hover:bg-slate-50 transition-colors w-full"
                    style={{ borderColor: COLOR.border, color: COLOR.secondaryText, fontSize: 14 }}>
                    <CalendarIcon className="w-4 h-4" />
                    <span>Adicionar ao Google Agenda</span>
                  </a>
                </div>
              )}
            </div>
          )}

          {/* SUBITEMS */}
          {tab === "subitems" && (
            <div className="p-4">
              {subitems.length === 0 && !addingSubitem && (
                <p className="text-center py-8" style={{ color: COLOR.placeholder, fontSize: 14 }}>
                  Sem subitens ainda.
                </p>
              )}

              <div className="space-y-2">
                {subitems.map(si => {
                  const isDone = si.status === "DONE" || si.status === "FINALIZADO";
                  return (
                    <div
                      key={si.id}
                      className="border rounded-xl p-3 group hover:shadow-sm transition-shadow"
                      style={{ borderColor: COLOR.border, opacity: isDone ? 0.7 : 1 }}
                    >
                      {/* Row 1: checkbox + name + delete */}
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={e => handleUpdateSubitem(si.id, { status: e.target.checked ? "DONE" : "PENDING" } as any)}
                          className="rounded flex-shrink-0"
                          style={{ accentColor: COLOR.blue }}
                        />
                        <input
                          value={si.name}
                          onChange={e => handleUpdateSubitem(si.id, { name: e.target.value } as any)}
                          className="flex-1 bg-transparent focus:outline-none text-sm font-medium"
                          style={{
                            color: isDone ? COLOR.secondaryText : COLOR.primaryText,
                            textDecoration: isDone ? "line-through" : "none",
                          }}
                        />
                        <button
                          onClick={() => handleDeleteSubitem(si.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 transition-all flex-shrink-0"
                          style={{ color: COLOR.danger }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {/* Row 2: status + assignee + reviewer + date */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="w-24 flex-shrink-0">
                          <StatusPill
                            status={si.status}
                            size="sm"
                            onChange={s => handleUpdateSubitem(si.id, { status: s } as any)}
                            statuses={statuses}
                          />
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0" title="Responsável">
                          <PersonCell
                            value={si.assignee}
                            options={internalUsers}
                            onChange={id => handleUpdateSubitem(si.id, { assigneeId: id } as any)}
                            size={20}
                            placeholder="Pessoa"
                          />
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0" title="Revisor">
                          <PersonCell
                            value={si.reviewer}
                            options={internalUsers}
                            onChange={id => handleUpdateSubitem(si.id, { reviewerId: id } as any)}
                            size={20}
                            placeholder="Revisor"
                          />
                        </div>
                        <div className="flex-shrink-0 ml-auto">
                          <DateBadge
                            value={si.dueDate}
                            onChange={v => handleUpdateSubitem(si.id, { dueDate: v } as any)}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {addingSubitem ? (
                <div className="border rounded-xl p-3 mt-2 space-y-2" style={{ borderColor: COLOR.blue }}>
                  <input
                    autoFocus
                    value={newSubitemName}
                    onChange={e => setNewSubitemName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") handleAddSubitem();
                      if (e.key === "Escape") { setAddingSubitem(false); setNewSubitemName(""); }
                    }}
                    placeholder="Nome do subitem..."
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1"
                    style={{ borderColor: COLOR.border, fontSize: 14 }}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleAddSubitem}
                      disabled={!newSubitemName.trim()}
                      className="px-3 py-1.5 rounded-lg text-white text-sm font-medium disabled:opacity-50"
                      style={{ background: COLOR.blue }}
                    >
                      Criar subitem
                    </button>
                    <button
                      onClick={() => { setAddingSubitem(false); setNewSubitemName(""); }}
                      className="px-3 py-1.5 rounded-lg text-sm border"
                      style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setAddingSubitem(true)}
                  className="flex items-center gap-2 mt-3 px-3 py-2.5 rounded-xl border border-dashed w-full transition-colors hover:bg-slate-50"
                  style={{ borderColor: COLOR.border, fontSize: 13, color: COLOR.secondaryText }}
                >
                  <Plus className="w-4 h-4" /> Adicionar subitem
                </button>
              )}
            </div>
          )}

          {/* COMMENTS */}
          {tab === "comments" && (
            <div className="flex flex-col h-full">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {comments.length === 0 && (
                  <p className="text-center py-8" style={{ color: COLOR.placeholder, fontSize: 14 }}>
                    Sem comentários ainda.
                  </p>
                )}
                {comments.map((c: TaskComment) => {
                  const canDelete = canDeleteAnyComment || (currentUserId !== null && c.user.id === currentUserId);
                  return (
                    <div key={c.id} className="flex gap-3 group">
                      <Avatar name={c.user.name} avatar={c.user.avatar} size={32} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2 mb-1">
                          <span className="font-semibold" style={{ fontSize: 13, color: COLOR.primaryText }}>{c.user.name}</span>
                          <span style={{ fontSize: 12, color: COLOR.secondaryText }}>
                            {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true, locale: ptBR })}
                          </span>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(c.id)}
                              className="ml-auto opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 transition-all"
                              style={{ color: COLOR.danger }}
                              title="Eliminar comentário"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        {c.text && <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: COLOR.primaryText }}><MentionText text={c.text} /></p>}
                        {c.attachmentUrl && c.attachmentType && (
                          <CommentAttachment url={c.attachmentUrl} type={c.attachmentType} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="p-4 border-t" style={{ borderColor: COLOR.border }}>
                <CommentInput onSend={handleSendCommentWithAttachment} placeholder="Escrever uma atualização..." mentionUsers={mentionUsers} />
              </div>
            </div>
          )}

          {/* ACTIVITY */}
          {tab === "activity" && (
            <div className="p-4 space-y-3">
              {activityLog.length === 0 && (
                <p className="text-center py-8" style={{ color: COLOR.placeholder, fontSize: 14 }}>
                  Sem actividade registada.
                </p>
              )}
              {activityLog.map((entry: ActivityLogEntry) => (
                <div key={entry.id} className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: COLOR.blue }} />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm" style={{ color: COLOR.primaryText }}>{activityLabel(entry)}</span>
                    <span className="text-xs ml-2" style={{ color: COLOR.secondaryText }}>
                      — {entry.user.name}, {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true, locale: ptBR })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t" style={{ borderColor: COLOR.border }}>
          <span style={{ fontSize: 12, color: COLOR.secondaryText }}>
            Criado {format(new Date(task.createdAt), "d MMM yyyy", { locale: ptBR })}
          </span>
          <div className="flex gap-2">
            <button
              onClick={handleClose}
              className="px-4 py-2 rounded border text-sm"
              style={{ borderColor: COLOR.border, color: COLOR.primaryText }}
            >
              Fechar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded text-white text-sm font-medium disabled:opacity-60"
              style={{ background: COLOR.blue }}
            >
              {saving ? <LoopSpinner className="w-4 h-4 inline" /> :"Salvar"}
            </button>
          </div>
        </div>
      </div>

      {confirmDelete && (
        <ConfirmModal
          title="Eliminar tarefa"
          message={`Tem certeza que deseja eliminar "${task.title}"?`}
          confirmLabel="Eliminar"
          onConfirm={async () => { await handleDelete(); setConfirmDelete(false); }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      <DrivePickerModal
        open={showDrivePicker}
        onClose={() => setShowDrivePicker(false)}
        onSelect={(picked) => {
          setDraft(d => ({ ...d, contentUrl: picked.url }));
          setShowDrivePicker(false);
        }}
      />
    </>
  );
}
