"use client";
import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ChevronDown, ChevronRight, Plus, Check, X, Edit3, Trash2,
  MessageSquare, Upload, Loader2, Send, CalendarDays, Clock,
  MapPin, Video, FileText, User, AlertCircle,
} from "lucide-react";
import Link from "next/link";

const TASK_TYPES = [
  { value: "GRAVACAO", label: "Gravação" },
  { value: "EDICAO_VIDEO", label: "Edição de Vídeo" },
  { value: "BLOG", label: "Blog" },
  { value: "DESIGN", label: "Design" },
  { value: "COPY", label: "Copy" },
  { value: "SOCIAL_MEDIA", label: "Social Media" },
  { value: "OUTRO", label: "Outro" },
];

const TASK_STATUSES = [
  { value: "PENDING", label: "Pendente", color: "bg-slate-100 text-slate-600" },
  { value: "IN_PROGRESS", label: "Em andamento", color: "bg-blue-100 text-blue-700" },
  { value: "DONE", label: "Concluída", color: "bg-green-100 text-green-700" },
];

interface Client { id: string; name: string; email: string; }
interface Collaborator { id: string; name: string; }
interface ContentRef { id: string; title: string; userId: string; status: string; scheduledAt: string | null; }
interface TaskComment { id: string; text: string; createdAt: string; user: { id: string; name: string }; }
interface Task {
  id: string; clientId: string; collaboratorId: string | null; contentId: string | null;
  title: string; type: string; status: string;
  startDate: string | null; endDate: string | null;
  notes: string | null; address: string | null; videoCount: number | null; briefFile: string | null;
  createdAt: string;
  client: { id: string; name: string };
  collaborator: { id: string; name: string } | null;
  content: { id: string; title: string; status: string; scheduledAt: string | null } | null;
  taskComments: TaskComment[];
}

interface Props {
  clients: Client[];
  collaborators: Collaborator[];
  contents: ContentRef[];
}

function statusBadge(status: string) {
  const s = TASK_STATUSES.find((x) => x.value === status);
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s?.color ?? "bg-slate-100 text-slate-500"}`}>{s?.label ?? status}</span>;
}

function taskTypeLabel(type: string) {
  return TASK_TYPES.find((t) => t.value === type)?.label ?? type;
}

// ─── Task Row ─────────────────────────────────────────────────────────────────
function TaskRow({
  task, collaborators, contents, onUpdate, onDelete,
}: {
  task: Task;
  collaborators: Collaborator[];
  contents: ContentRef[];
  onUpdate: (t: Task) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [comments, setComments] = useState<TaskComment[]>(task.taskComments);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [briefUploading, setBriefUploading] = useState(false);
  const briefRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: task.title,
    type: task.type,
    status: task.status,
    collaboratorId: task.collaboratorId ?? "",
    contentId: task.contentId ?? "",
    startDate: task.startDate ? task.startDate.slice(0, 10) : "",
    endDate: task.endDate ? task.endDate.slice(0, 10) : "",
    notes: task.notes ?? "",
    address: task.address ?? "",
    videoCount: task.videoCount?.toString() ?? "",
    briefFile: task.briefFile ?? "",
  });

  async function handleStatusToggle() {
    const next = task.status === "DONE" ? "PENDING" : task.status === "PENDING" ? "IN_PROGRESS" : "DONE";
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) onUpdate(await res.json());
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          collaboratorId: form.collaboratorId || null,
          contentId: form.contentId || null,
          videoCount: form.videoCount ? parseInt(form.videoCount) : null,
          startDate: form.startDate || null,
          endDate: form.endDate || null,
          notes: form.notes || null,
          address: form.address || null,
          briefFile: form.briefFile || null,
        }),
      });
      if (res.ok) { onUpdate(await res.json()); setEditing(false); }
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    setDeleting(true);
    await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    onDelete(task.id);
  }

  async function handleAddComment() {
    if (!commentText.trim()) return;
    setSendingComment(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}/comment`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: commentText }),
      });
      if (res.ok) { const c = await res.json(); setComments((p) => [...p, c]); setCommentText(""); }
    } finally { setSendingComment(false); }
  }

  async function handleBriefUpload(file: File) {
    setBriefUploading(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setForm((p) => ({ ...p, briefFile: data.url }));
        const updateRes = await fetch(`/api/tasks/${task.id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ briefFile: data.url }),
        });
        if (updateRes.ok) onUpdate(await updateRes.json());
      }
    } finally { setBriefUploading(false); }
  }

  return (
    <div className="border border-slate-100 rounded-xl bg-white mb-2 overflow-hidden">
      {/* Row header */}
      <div className="flex items-center gap-3 px-4 py-3">
        {/* Status toggle */}
        <button
          onClick={handleStatusToggle}
          className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
            task.status === "DONE" ? "border-green-500 bg-green-500" : "border-slate-300 hover:border-[#e67efa]"
          }`}
        >
          {task.status === "DONE" && <Check className="w-3 h-3 text-white" />}
        </button>

        {/* Title + meta */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-sm font-medium ${task.status === "DONE" ? "line-through text-slate-400" : "text-[#1a0d2c]"}`}>
              {task.title}
            </span>
            <span className="text-xs px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-medium">
              {taskTypeLabel(task.type)}
            </span>
            {statusBadge(task.status)}
          </div>
          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
            {task.collaborator && (
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <User className="w-3 h-3" />{task.collaborator.name}
              </span>
            )}
            {task.startDate && (
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <CalendarDays className="w-3 h-3" />
                {format(new Date(task.startDate), "dd/MM", { locale: ptBR })}
                {task.endDate && ` → ${format(new Date(task.endDate), "dd/MM", { locale: ptBR })}`}
              </span>
            )}
            {task.content && (
              <Link href={`/dashboard/content/${task.content.id}`}
                className="text-xs text-[#e67efa] hover:underline flex items-center gap-1">
                <FileText className="w-3 h-3" />{task.content.title}
              </Link>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={() => setExpanded(!expanded)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors text-xs flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5" />
            {comments.length > 0 && <span>{comments.length}</span>}
          </button>
          <button onClick={() => { setEditing(true); setExpanded(true); }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1a0d2c] hover:bg-slate-50 transition-colors">
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <button onClick={handleDelete} disabled={deleting}
                className="text-xs text-red-600 font-semibold px-2 py-1 rounded bg-red-50 hover:bg-red-100">
                {deleting ? "..." : "Confirmar"}
              </button>
              <button onClick={() => setConfirmDelete(false)} className="text-xs text-slate-400 px-2 py-1">
                Cancelar
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmDelete(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button onClick={() => setExpanded(!expanded)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 transition-colors">
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-slate-50 px-4 py-4 space-y-4" style={{ background: "rgba(26,13,44,0.01)" }}>
          {editing ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Título *</label>
                  <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Tipo *</label>
                  <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
                    {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Colaborador</label>
                  <select value={form.collaboratorId} onChange={(e) => setForm((p) => ({ ...p, collaboratorId: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
                    <option value="">Nenhum</option>
                    {collaborators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Status</label>
                  <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
                    {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Data início</label>
                  <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Data fim</label>
                  <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Nº de vídeos</label>
                  <input type="number" min="0" value={form.videoCount} onChange={(e) => setForm((p) => ({ ...p, videoCount: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Conteúdo vinculado</label>
                  <select value={form.contentId} onChange={(e) => setForm((p) => ({ ...p, contentId: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
                    <option value="">Nenhum</option>
                    {contents.filter((c) => c.userId === task.clientId).map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Morada</label>
                <input value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Opcional"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Observações</label>
                <textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  rows={3} placeholder="Instruções, detalhes da tarefa..."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" />
              </div>
              <div className="flex gap-2">
                <button onClick={handleSave} disabled={saving || !form.title || !form.type}
                  className="flex items-center gap-1 font-semibold text-sm px-4 py-2 rounded-lg disabled:opacity-40"
                  style={{ background: "#e67efa", color: "#1a0d2c" }}>
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Guardar
                </button>
                <button onClick={() => setEditing(false)}
                  className="text-slate-500 hover:text-slate-700 text-sm px-4 py-2 rounded-lg border border-slate-200">
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-sm">
              {task.notes && (
                <div className="col-span-2 sm:col-span-3">
                  <span className="text-xs font-medium text-slate-500">Observações: </span>
                  <span className="text-slate-700">{task.notes}</span>
                </div>
              )}
              {task.address && (
                <div className="flex items-center gap-1 text-slate-500">
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{task.address}</span>
                </div>
              )}
              {task.videoCount != null && (
                <div className="flex items-center gap-1 text-slate-500">
                  <Video className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{task.videoCount} vídeo{task.videoCount !== 1 ? "s" : ""}</span>
                </div>
              )}
              {task.briefFile && (
                <div className="col-span-2 sm:col-span-3">
                  <a href={task.briefFile} target="_blank" rel="noopener"
                    className="flex items-center gap-1 text-[#e67efa] hover:underline text-xs">
                    <FileText className="w-3.5 h-3.5" /> Ver briefing/guião
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Brief file upload */}
          {!editing && (
            <div>
              <input type="file" className="hidden" ref={briefRef} onChange={(e) => {
                const f = e.target.files?.[0]; if (f) handleBriefUpload(f);
              }} />
              <button onClick={() => briefRef.current?.click()} disabled={briefUploading}
                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#e67efa] transition-colors">
                {briefUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                {task.briefFile ? "Substituir briefing" : "Anexar briefing/guião"}
              </button>
            </div>
          )}

          {/* Comments */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Comentários</h4>
            <div className="space-y-2 mb-2">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{ background: "#1a0d2c", color: "#e67efa" }}>
                    {c.user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 bg-white rounded-lg px-3 py-2 border border-slate-100">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-slate-700">{c.user.name}</span>
                      <span className="text-xs text-slate-400">{format(new Date(c.createdAt), "dd/MM 'às' HH:mm")}</span>
                    </div>
                    <p className="text-xs text-slate-600">{c.text}</p>
                  </div>
                </div>
              ))}
              {comments.length === 0 && <p className="text-xs text-slate-400">Sem comentários.</p>}
            </div>
            <div className="flex gap-2">
              <input value={commentText} onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                placeholder="Adicionar comentário..."
                className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              <button onClick={handleAddComment} disabled={sendingComment || !commentText.trim()}
                className="px-3 py-1.5 rounded-lg text-xs text-white disabled:opacity-40"
                style={{ background: "#1a0d2c" }}>
                {sendingComment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Create Task Form ─────────────────────────────────────────────────────────
function CreateTaskForm({
  clientId, collaborators, contents, onCreated, onCancel,
}: {
  clientId: string;
  collaborators: Collaborator[];
  contents: ContentRef[];
  onCreated: (t: Task) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    title: "", type: "GRAVACAO", collaboratorId: "", contentId: "",
    startDate: "", endDate: "", notes: "", address: "", videoCount: "", briefFile: "",
  });
  const [saving, setSaving] = useState(false);
  const [briefUploading, setBriefUploading] = useState(false);
  const briefRef = useRef<HTMLInputElement>(null);

  async function handleSubmit() {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId, ...form,
          collaboratorId: form.collaboratorId || null,
          contentId: form.contentId || null,
          videoCount: form.videoCount ? parseInt(form.videoCount) : null,
          startDate: form.startDate || null,
          endDate: form.endDate || null,
          notes: form.notes || null,
          address: form.address || null,
          briefFile: form.briefFile || null,
        }),
      });
      if (res.ok) { onCreated(await res.json()); }
    } finally { setSaving(false); }
  }

  async function handleBriefUpload(file: File) {
    setBriefUploading(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) setForm((p) => ({ ...p, briefFile: data.url }));
    } finally { setBriefUploading(false); }
  }

  return (
    <div className="border border-[rgba(230,127,250,0.3)] rounded-xl p-4 mb-3" style={{ background: "rgba(230,127,250,0.03)" }}>
      <h4 className="text-sm font-semibold text-[#1a0d2c] mb-3">Nova Tarefa</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-slate-600 mb-1 block">Título *</label>
          <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Ex: Gravação de reels para Outubro"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Tipo *</label>
          <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
            {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Colaborador</label>
          <select value={form.collaboratorId} onChange={(e) => setForm((p) => ({ ...p, collaboratorId: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
            <option value="">Nenhum</option>
            {collaborators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Data início</label>
          <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Data fim</label>
          <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Nº de vídeos</label>
          <input type="number" min="0" value={form.videoCount} onChange={(e) => setForm((p) => ({ ...p, videoCount: e.target.value }))}
            placeholder="0"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600 mb-1 block">Conteúdo vinculado</label>
          <select value={form.contentId} onChange={(e) => setForm((p) => ({ ...p, contentId: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
            <option value="">Nenhum</option>
            {contents.filter((c) => c.userId === clientId).map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-slate-600 mb-1 block">Morada (opcional)</label>
          <input value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            placeholder="Para gravações"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-slate-600 mb-1 block">Observações</label>
          <textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            rows={2} placeholder="Instruções, contexto..."
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" />
        </div>
      </div>
      <div className="flex items-center gap-3 mb-3">
        <input type="file" className="hidden" ref={briefRef} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleBriefUpload(f); }} />
        <button type="button" onClick={() => briefRef.current?.click()} disabled={briefUploading}
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#e67efa] transition-colors">
          {briefUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {form.briefFile ? "Briefing anexado ✓" : "Anexar briefing/guião"}
        </button>
      </div>
      <div className="flex gap-2">
        <button onClick={handleSubmit} disabled={saving || !form.title.trim()}
          className="flex items-center gap-1 font-semibold text-sm px-4 py-2 rounded-lg disabled:opacity-40"
          style={{ background: "#e67efa", color: "#1a0d2c" }}>
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          Criar Tarefa
        </button>
        <button onClick={onCancel} className="text-slate-500 text-sm px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50">
          Cancelar
        </button>
      </div>
    </div>
  );
}

// ─── Client Accordion ─────────────────────────────────────────────────────────
function ClientAccordion({
  client, collaborators, contents, tasks, onTasksChange,
}: {
  client: Client;
  collaborators: Collaborator[];
  contents: ContentRef[];
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const pending = tasks.filter((t) => t.status !== "DONE").length;
  const done = tasks.filter((t) => t.status === "DONE").length;

  return (
    <div className="mb-3 rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-slate-50 transition-colors"
        style={{ background: open ? "rgba(26,13,44,0.02)" : "white" }}
      >
        {open ? <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />}
        <span className="font-semibold text-[#1a0d2c] flex-1 text-left">{client.name}</span>
        <div className="flex items-center gap-2">
          {tasks.length > 0 && (
            <>
              {pending > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
                  {pending} pendente{pending !== 1 ? "s" : ""}
                </span>
              )}
              {done > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-700 font-medium">
                  {done} concluída{done !== 1 ? "s" : ""}
                </span>
              )}
            </>
          )}
          {tasks.length === 0 && (
            <span className="text-xs text-slate-400">Sem tarefas</span>
          )}
        </div>
      </button>

      {/* Tasks */}
      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-100">
          {/* Table header */}
          {tasks.length > 0 && (
            <div className="grid grid-cols-12 gap-2 px-4 py-2 mb-1 text-xs font-semibold text-slate-400 uppercase tracking-wide">
              <div className="col-span-1"></div>
              <div className="col-span-5">Tarefa</div>
              <div className="col-span-3 hidden sm:block">Colaborador</div>
              <div className="col-span-2 hidden sm:block">Data</div>
              <div className="col-span-1"></div>
            </div>
          )}

          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              collaborators={collaborators}
              contents={contents}
              onUpdate={(updated) => onTasksChange(tasks.map((t) => t.id === updated.id ? updated : t))}
              onDelete={(id) => onTasksChange(tasks.filter((t) => t.id !== id))}
            />
          ))}

          {tasks.length === 0 && !showCreate && (
            <p className="text-sm text-slate-400 text-center py-4">Nenhuma tarefa ainda para este cliente.</p>
          )}

          {showCreate ? (
            <CreateTaskForm
              clientId={client.id}
              collaborators={collaborators}
              contents={contents}
              onCreated={(t) => { onTasksChange([t, ...tasks]); setShowCreate(false); }}
              onCancel={() => setShowCreate(false)}
            />
          ) : (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 text-sm text-slate-400 hover:text-[#e67efa] transition-colors mt-2 px-4"
            >
              <Plus className="w-4 h-4" /> Adicionar tarefa
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function OperationalView({ clients, collaborators, contents }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => r.json())
      .then((data) => setTasks(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, []);

  const filteredClients = clients.filter(
    (c) => !filter || c.name.toLowerCase().includes(filter.toLowerCase())
  );

  function tasksByClient(clientId: string) {
    return tasks.filter((t) => t.clientId === clientId);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-[#e67efa]" />
      </div>
    );
  }

  return (
    <div>
      {/* Search / filter */}
      <div className="mb-6">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filtrar por cliente..."
          className="w-full max-w-sm border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
        />
      </div>

      {filteredClients.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p>Nenhum cliente encontrado.</p>
        </div>
      ) : (
        filteredClients.map((client) => (
          <ClientAccordion
            key={client.id}
            client={client}
            collaborators={collaborators}
            contents={contents}
            tasks={tasksByClient(client.id)}
            onTasksChange={(updated) => {
              setTasks((all) => [
                ...all.filter((t) => t.clientId !== client.id),
                ...updated,
              ]);
            }}
          />
        ))
      )}
    </div>
  );
}
