"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ChevronDown, ChevronRight, Plus, X, Check, Edit3, Trash2,
  Upload, Link2, Send, Loader2, AlertCircle, FileText,
  MessageSquare, ChevronUp, Video as VideoIcon, Palette,
  GripVertical, MoreHorizontal,
} from "lucide-react";
import Link from "next/link";

// ─── Constants ───────────────────────────────────────────────────────────────

const STATUS_CONFIG = [
  { value: "PENDING",    label: "Pendente",     bg: "#C4C4C4" },
  { value: "IN_PROGRESS",label: "Em Progresso", bg: "#FDAB3D" },
  { value: "IN_REVIEW",  label: "Em Revisão",   bg: "#E2445C" },
  { value: "DONE",       label: "Feito",        bg: "#00C875" },
  { value: "FINALIZADO", label: "Finalizado",   bg: "#0086C0" },
  { value: "BLOCKED",    label: "Bloqueado",    bg: "#BB3354" },
];

const GROUP_COLORS = [
  "#E2445C","#FF7575","#FDAB3D","#00C875","#0086C0",
  "#9D99FF","#FF5AC4","#7E3AF2","#037F4C","#CAB641",
];

const DEFAULT_GROUP_NAMES = ["Planejamento","Captação","Edição de Vídeo","Design Gráfico"];

// Grid: checkbox | name | pessoa | data | status | revisor | conteúdo | atualizado
const COLS = "36px minmax(180px,1fr) 130px 88px 148px 130px 120px 108px";
const COL_HEADERS = ["","Elemento","Pessoa","Data","Status","Revisor","Conteúdo","Atualizado"];

// ─── Types ───────────────────────────────────────────────────────────────────

interface Person { id: string; name: string; avatar?: string | null; role?: string; }
interface TaskGroup { id: string; clientId: string; name: string; color: string; sortOrder: number; }
interface TaskComment { id: string; text: string; createdAt: string; user: Person; }
interface Task {
  id: string; groupId: string | null; clientId: string;
  collaboratorId: string | null; reviewerId: string | null; contentId: string | null;
  title: string; type: string; status: string;
  startDate: string | null; endDate: string | null;
  notes: string | null; address: string | null; videoCount: number | null;
  briefFile: string | null; contentFile: string | null; contentUrl: string | null;
  createdAt: string; updatedAt: string;
  client: Person; collaborator: Person | null; reviewer: Person | null;
  content: { id: string; title: string; status: string; scheduledAt: string | null } | null;
  group: TaskGroup | null;
  taskComments: TaskComment[];
}
interface Props {
  clients: (Person & { email: string })[];
  internalUsers: Person[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function Avatar({ name, size = 28, avatar }: { name: string; size?: number; avatar?: string | null }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  if (avatar) return <img src={avatar} alt={name} className="rounded-full object-cover flex-shrink-0" style={{ width: size, height: size }} />;
  return (
    <div className="rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.38, background: "#1a0d2c" }}>
      {initials}
    </div>
  );
}

function relTime(d: string) {
  try { return formatDistanceToNow(new Date(d), { addSuffix: true, locale: ptBR }); } catch { return ""; }
}
function isImageUrl(u: string) { return /\.(jpg|jpeg|png|gif|webp|svg)(\?|$)/i.test(u); }
function isVideoUrl(u: string) { return /\.(mp4|mov|avi|webm)(\?|$)/i.test(u) || u.includes("youtube") || u.includes("youtu.be"); }

// ─── StatusDropdown ───────────────────────────────────────────────────────────

function StatusDropdown({ status, onChange }: { status: string; onChange: (s: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cfg = STATUS_CONFIG.find((s) => s.value === status) ?? STATUS_CONFIG[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative w-full">
      <button onClick={() => setOpen(!open)}
        className="w-full px-2 py-1 rounded text-xs font-bold text-white truncate hover:opacity-90 transition-opacity"
        style={{ background: cfg.bg }}>
        {cfg.label}
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-[60] bg-white rounded-xl shadow-xl border border-slate-100 py-1 min-w-[160px]">
          {STATUS_CONFIG.map((s) => (
            <button key={s.value} onClick={() => { onChange(s.value); setOpen(false); }}
              className="flex items-center gap-2 w-full px-3 py-2 hover:bg-slate-50">
              <span className="w-12 h-5 rounded text-[10px] text-white font-bold flex items-center justify-center flex-shrink-0" style={{ background: s.bg }}>{s.label}</span>
              {s.value === status && <Check className="w-3 h-3 text-[#e67efa] ml-auto" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── PersonCell ──────────────────────────────────────────────────────────────

function PersonCell({ value, people, onChange, placeholder = "—" }: {
  value: Person | null; people: Person[]; onChange: (id: string | null) => void; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-1 py-0.5 rounded hover:bg-slate-100 transition-colors w-full">
        {value ? (
          <>
            <Avatar name={value.name} size={22} avatar={value.avatar} />
            <span className="text-xs text-slate-700 truncate">{value.name.split(" ")[0]}</span>
          </>
        ) : (
          <span className="text-xs text-slate-300 px-1">{placeholder}</span>
        )}
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-[60] bg-white rounded-xl shadow-xl border border-slate-100 py-1 min-w-[170px]">
          <button onClick={() => { onChange(null); setOpen(false); }}
            className="flex items-center gap-2 w-full px-3 py-2 hover:bg-slate-50">
            <span className="text-xs text-slate-400">Nenhum</span>
          </button>
          {people.map((p) => (
            <button key={p.id} onClick={() => { onChange(p.id); setOpen(false); }}
              className="flex items-center gap-2 w-full px-3 py-2 hover:bg-slate-50">
              <Avatar name={p.name} size={24} avatar={p.avatar} />
              <span className="text-xs text-slate-700">{p.name}</span>
              {value?.id === p.id && <Check className="w-3 h-3 text-[#e67efa] ml-auto" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── DateCell ────────────────────────────────────────────────────────────────

function DateCell({ value, onChange }: { value: string | null; onChange: (d: string | null) => void }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <input type="date" defaultValue={value ?? ""} autoFocus
        className="text-xs border border-[#e67efa] rounded px-1 py-0.5 w-full focus:outline-none"
        onBlur={(e) => { onChange(e.target.value || null); setEditing(false); }}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)} />
    );
  }
  return (
    <button onClick={() => setEditing(true)}
      className="text-xs text-slate-600 px-1 py-0.5 rounded hover:bg-slate-100 transition-colors w-full text-left truncate">
      {value ? format(new Date(value), "dd MMM", { locale: ptBR }) : <span className="text-slate-300">—</span>}
    </button>
  );
}

// ─── ContentCell ─────────────────────────────────────────────────────────────

function ContentCell({ taskId, contentFile, contentUrl, onUpdate }: {
  taskId: string; contentFile: string | null; contentUrl: string | null;
  onUpdate: (file: string | null, url: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"file" | "link">("file");
  const [linkVal, setLinkVal] = useState(contentUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  async function handleUpload(file: File) {
    setUploading(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        await fetch(`/api/tasks/${taskId}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentFile: data.url, contentUrl: null }),
        });
        onUpdate(data.url, null); setOpen(false);
      }
    } finally { setUploading(false); }
  }

  async function handleLink() {
    const url = linkVal.trim(); if (!url) return;
    await fetch(`/api/tasks/${taskId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentUrl: url, contentFile: null }),
    });
    onUpdate(null, url); setOpen(false);
  }

  const display = contentFile || contentUrl;

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1 px-1 py-0.5 rounded hover:bg-slate-100 transition-colors w-full">
        {display ? (
          contentFile ? (
            isImageUrl(contentFile) ? (
              <img src={contentFile} alt="" className="w-7 h-7 rounded object-cover flex-shrink-0" />
            ) : (
              <VideoIcon className="w-4 h-4 text-blue-500 flex-shrink-0" />
            )
          ) : (
            <Link2 className="w-4 h-4 text-[#e67efa] flex-shrink-0" />
          )
        ) : (
          <Plus className="w-3.5 h-3.5 text-slate-300" />
        )}
        {contentUrl && (
          <span className="text-xs text-slate-500 truncate">
            {(() => { try { return new URL(contentUrl).hostname; } catch { return contentUrl.slice(0,20); } })()}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-[60] bg-white rounded-xl shadow-xl border border-slate-100 p-3 w-64">
          <div className="flex gap-1 mb-3 bg-slate-100 rounded-lg p-0.5">
            {(["file","link"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={`flex-1 text-xs py-1.5 rounded-md font-medium transition-all ${mode === m ? "bg-white shadow text-[#1a0d2c]" : "text-slate-500"}`}>
                {m === "file" ? "Carregar" : "Link"}
              </button>
            ))}
          </div>
          {mode === "file" ? (
            <div>
              <input type="file" accept="image/*,video/*" className="hidden" ref={fileRef}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }} />
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="w-full border-2 border-dashed border-slate-200 rounded-lg py-5 flex flex-col items-center gap-1.5 hover:border-[#e67efa] transition-colors text-slate-400 hover:text-[#e67efa] disabled:opacity-50">
                {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                <span className="text-xs">{uploading ? "A carregar..." : "Clique para carregar"}</span>
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input value={linkVal} onChange={(e) => setLinkVal(e.target.value)} placeholder="https://..."
                onKeyDown={(e) => e.key === "Enter" && handleLink()}
                className="flex-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              <button onClick={handleLink} disabled={!linkVal.trim()}
                className="px-3 py-1.5 rounded-lg text-xs text-white disabled:opacity-40"
                style={{ background: "#e67efa" }}>OK</button>
            </div>
          )}
          {display && (
            <button onClick={async () => {
              await fetch(`/api/tasks/${taskId}`, {
                method: "PUT", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ contentFile: null, contentUrl: null }),
              });
              onUpdate(null, null); setOpen(false);
            }} className="mt-2 text-xs text-red-400 hover:text-red-600 w-full text-center">
              Remover
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Task Detail Panel ────────────────────────────────────────────────────────

function TaskDetailPanel({ task, internalUsers, onClose, onUpdate }: {
  task: Task; internalUsers: Person[]; onClose: () => void; onUpdate: (t: Task) => void;
}) {
  const [form, setForm] = useState({
    title: task.title,
    status: task.status,
    collaboratorId: task.collaboratorId ?? "",
    reviewerId: task.reviewerId ?? "",
    startDate: task.startDate ? task.startDate.slice(0, 10) : "",
    endDate: task.endDate ? task.endDate.slice(0, 10) : "",
    notes: task.notes ?? "",
    videoCount: task.videoCount?.toString() ?? "",
    briefFile: task.briefFile ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [comments, setComments] = useState<TaskComment[]>(task.taskComments);
  const [briefUploading, setBriefUploading] = useState(false);
  const briefRef = useRef<HTMLInputElement>(null);
  const [contentFile, setContentFile] = useState(task.contentFile);
  const [contentUrl, setContentUrl] = useState(task.contentUrl);
  const [contentMode, setContentMode] = useState<"file" | "link">("file");
  const [contentLinkVal, setContentLinkVal] = useState(task.contentUrl ?? "");
  const [contentUploading, setContentUploading] = useState(false);
  const contentFileRef = useRef<HTMLInputElement>(null);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          collaboratorId: form.collaboratorId || null,
          reviewerId: form.reviewerId || null,
          videoCount: form.videoCount ? parseInt(form.videoCount) : null,
          startDate: form.startDate || null,
          endDate: form.endDate || null,
          notes: form.notes || null,
          briefFile: form.briefFile || null,
        }),
      });
      if (res.ok) { onUpdate(await res.json()); onClose(); }
    } finally { setSaving(false); }
  }

  async function handleComment() {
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
      if (res.ok) setForm((p) => ({ ...p, briefFile: data.url }));
    } finally { setBriefUploading(false); }
  }

  async function handleContentUpload(file: File) {
    setContentUploading(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        await fetch(`/api/tasks/${task.id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentFile: data.url, contentUrl: null }),
        });
        setContentFile(data.url); setContentUrl(null);
      }
    } finally { setContentUploading(false); }
  }

  async function handleContentLink() {
    const url = contentLinkVal.trim(); if (!url) return;
    await fetch(`/api/tasks/${task.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentUrl: url, contentFile: null }),
    });
    setContentUrl(url); setContentFile(null);
  }

  const collaborator = internalUsers.find((u) => u.id === form.collaboratorId);
  const reviewer = internalUsers.find((u) => u.id === form.reviewerId);
  const statusCfg = STATUS_CONFIG.find((s) => s.value === form.status) ?? STATUS_CONFIG[0];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-black/20 absolute inset-0" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white shadow-2xl flex flex-col" style={{ height: "100dvh" }}>
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <div className="flex-1 min-w-0">
            <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full text-base font-bold text-[#1a0d2c] focus:outline-none border-b-2 border-transparent focus:border-[#e67efa] transition-colors py-0.5 bg-transparent"
              placeholder="Nome da tarefa" />
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Status + dates row */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Status</label>
              <StatusDropdown status={form.status} onChange={(s) => setForm((p) => ({ ...p, status: s }))} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Início</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Fim</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
            </div>
          </div>

          {/* Person + Reviewer */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Pessoa</label>
              <select value={form.collaboratorId} onChange={(e) => setForm((p) => ({ ...p, collaboratorId: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
                <option value="">Nenhum</option>
                {internalUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Revisor</label>
              <select value={form.reviewerId} onChange={(e) => setForm((p) => ({ ...p, reviewerId: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]">
                <option value="">Nenhum</option>
                {internalUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Observações</label>
            <textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} rows={3}
              placeholder="Instruções, contexto, detalhes..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" />
          </div>

          {/* Video count + brief */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Nº de vídeos</label>
              <input type="number" min="0" value={form.videoCount} onChange={(e) => setForm((p) => ({ ...p, videoCount: e.target.value }))}
                placeholder="0" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Briefing/Guião</label>
              <input type="file" className="hidden" ref={briefRef} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleBriefUpload(f); }} />
              {form.briefFile ? (
                <div className="flex items-center gap-2">
                  <a href={form.briefFile} target="_blank" rel="noopener"
                    className="flex items-center gap-1 text-xs text-[#e67efa] hover:underline truncate">
                    <FileText className="w-3.5 h-3.5 flex-shrink-0" /> Ver ficheiro
                  </a>
                  <button onClick={() => setForm((p) => ({ ...p, briefFile: "" }))} className="text-red-400 hover:text-red-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button onClick={() => briefRef.current?.click()} disabled={briefUploading}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#e67efa] transition-colors border border-dashed border-slate-200 rounded-lg px-3 py-2 w-full hover:border-[#e67efa] disabled:opacity-50">
                  {briefUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                  Anexar
                </button>
              )}
            </div>
          </div>

          {/* Content section */}
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-2 block uppercase tracking-wide">Conteúdo / Entrega</label>
            {contentFile || contentUrl ? (
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                {contentFile && isImageUrl(contentFile) && (
                  <img src={contentFile} alt="" className="w-full max-h-56 object-cover" />
                )}
                {contentFile && isVideoUrl(contentFile) && (
                  <video src={contentFile} controls className="w-full max-h-56" />
                )}
                {contentUrl && (
                  <div className="p-3 flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-[#e67efa] flex-shrink-0" />
                    <a href={contentUrl} target="_blank" rel="noopener" className="text-sm text-[#e67efa] hover:underline truncate">{contentUrl}</a>
                  </div>
                )}
                <div className="px-3 pb-3 flex gap-2">
                  <button onClick={() => contentFileRef.current?.click()} disabled={contentUploading}
                    className="text-xs text-slate-500 hover:text-[#e67efa] transition-colors">
                    Substituir
                  </button>
                  <button onClick={async () => {
                    await fetch(`/api/tasks/${task.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contentFile: null, contentUrl: null }) });
                    setContentFile(null); setContentUrl(null);
                  }} className="text-xs text-red-400 hover:text-red-600">Remover</button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex gap-1 mb-2 bg-slate-100 rounded-lg p-0.5 w-fit">
                  {(["file","link"] as const).map((m) => (
                    <button key={m} onClick={() => setContentMode(m)}
                      className={`text-xs px-3 py-1.5 rounded-md font-medium transition-all ${contentMode === m ? "bg-white shadow text-[#1a0d2c]" : "text-slate-500"}`}>
                      {m === "file" ? "Carregar" : "Link"}
                    </button>
                  ))}
                </div>
                {contentMode === "file" ? (
                  <div>
                    <input type="file" accept="image/*,video/*" className="hidden" ref={contentFileRef}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleContentUpload(f); }} />
                    <button onClick={() => contentFileRef.current?.click()} disabled={contentUploading}
                      className="w-full border-2 border-dashed border-slate-200 rounded-xl py-8 flex flex-col items-center gap-2 hover:border-[#e67efa] transition-colors text-slate-400 hover:text-[#e67efa] disabled:opacity-50">
                      {contentUploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
                      <span className="text-sm">{contentUploading ? "A carregar..." : "Clique para adicionar ficheiro"}</span>
                      <span className="text-xs opacity-70">Imagem ou vídeo</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input value={contentLinkVal} onChange={(e) => setContentLinkVal(e.target.value)}
                      placeholder="https://..." onKeyDown={(e) => e.key === "Enter" && handleContentLink()}
                      className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                    <button onClick={handleContentLink} disabled={!contentLinkVal.trim()}
                      className="px-4 py-2 rounded-lg text-sm text-white font-semibold disabled:opacity-40"
                      style={{ background: "#e67efa" }}>Guardar</button>
                  </div>
                )}
              </div>
            )}
            <input type="file" accept="image/*,video/*" className="hidden" ref={contentFileRef}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleContentUpload(f); }} />
          </div>

          {/* Linked content */}
          {task.content && (
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase tracking-wide">Conteúdo Vinculado</label>
              <Link href={`/dashboard/content/${task.content.id}`}
                className="flex items-center gap-2 text-sm text-[#e67efa] hover:underline">
                <FileText className="w-4 h-4" />{task.content.title}
              </Link>
            </div>
          )}

          {/* Comments */}
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-3 block uppercase tracking-wide flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5" /> Comentários ({comments.length})
            </label>
            <div className="space-y-2 mb-3">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2">
                  <Avatar name={c.user.name} size={26} avatar={(c.user as any).avatar} />
                  <div className="flex-1 bg-slate-50 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-slate-700">{c.user.name}</span>
                      <span className="text-xs text-slate-400">{relTime(c.createdAt)}</span>
                    </div>
                    <p className="text-xs text-slate-600">{c.text}</p>
                  </div>
                </div>
              ))}
              {comments.length === 0 && <p className="text-xs text-slate-400 text-center py-2">Sem comentários ainda.</p>}
            </div>
            <div className="flex gap-2">
              <input value={commentText} onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleComment()}
                placeholder="Adicionar comentário..."
                className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              <button onClick={handleComment} disabled={sendingComment || !commentText.trim()}
                className="px-3 py-2 rounded-lg text-sm text-white disabled:opacity-40"
                style={{ background: "#1a0d2c" }}>
                {sendingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 px-5 py-4 border-t border-slate-100 flex-shrink-0">
          <button onClick={handleSave} disabled={saving || !form.title.trim()}
            className="flex-1 flex items-center justify-center gap-2 font-bold py-2.5 rounded-xl disabled:opacity-50"
            style={{ background: "#e67efa", color: "#1a0d2c" }}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Guardar
          </button>
          <button onClick={onClose}
            className="px-6 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── TaskRow ─────────────────────────────────────────────────────────────────

function TaskRow({ task, internalUsers, onUpdate, onDelete, onClick }: {
  task: Task; internalUsers: Person[];
  onUpdate: (t: Task) => void; onDelete: (id: string) => void; onClick: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function patch(data: object) {
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
    });
    if (res.ok) onUpdate(await res.json());
  }

  async function handleDelete() {
    setDeleting(true);
    await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    onDelete(task.id);
  }

  return (
    <div className="grid items-center border-b border-slate-50 hover:bg-slate-50/60 transition-colors group"
      style={{ gridTemplateColumns: COLS, minWidth: 950 }}>

      {/* Checkbox */}
      <div className="flex items-center justify-center pl-2">
        <button onClick={() => patch({ status: task.status === "DONE" ? "PENDING" : "DONE" })}
          className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${task.status === "DONE" ? "border-green-500 bg-green-500" : "border-slate-300 hover:border-[#e67efa]"}`}>
          {task.status === "DONE" && <Check className="w-2.5 h-2.5 text-white" />}
        </button>
      </div>

      {/* Elemento */}
      <div className="px-2 py-2 flex items-center gap-2 min-w-0">
        <button onClick={onClick}
          className={`text-sm font-medium text-left truncate hover:text-[#e67efa] transition-colors flex-1 min-w-0 ${task.status === "DONE" ? "line-through text-slate-400" : "text-[#1a0d2c]"}`}>
          {task.title}
        </button>
        {task.taskComments.length > 0 && (
          <span className="flex items-center gap-0.5 text-[10px] text-slate-400 flex-shrink-0">
            <MessageSquare className="w-3 h-3" />{task.taskComments.length}
          </span>
        )}
        {confirmDelete ? (
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={handleDelete} disabled={deleting}
              className="text-[10px] text-red-600 font-semibold px-1.5 py-0.5 rounded bg-red-50 hover:bg-red-100">
              {deleting ? "..." : "Apagar"}
            </button>
            <button onClick={() => setConfirmDelete(false)} className="text-[10px] text-slate-400 px-1">×</button>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)}
            className="opacity-0 group-hover:opacity-100 flex-shrink-0 p-0.5 text-slate-300 hover:text-red-400 transition-all">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Pessoa */}
      <div className="px-1 py-2">
        <PersonCell
          value={task.collaborator}
          people={internalUsers}
          onChange={(id) => patch({ collaboratorId: id })}
        />
      </div>

      {/* Data */}
      <div className="px-1 py-2">
        <DateCell
          value={task.endDate ? task.endDate.slice(0, 10) : task.startDate ? task.startDate.slice(0, 10) : null}
          onChange={(d) => patch({ endDate: d, startDate: d })}
        />
      </div>

      {/* Status */}
      <div className="px-2 py-2">
        <StatusDropdown status={task.status} onChange={(s) => patch({ status: s })} />
      </div>

      {/* Revisor */}
      <div className="px-1 py-2">
        <PersonCell
          value={task.reviewer}
          people={internalUsers}
          onChange={(id) => patch({ reviewerId: id })}
          placeholder="—"
        />
      </div>

      {/* Conteúdo */}
      <div className="px-1 py-2">
        <ContentCell
          taskId={task.id}
          contentFile={task.contentFile}
          contentUrl={task.contentUrl}
          onUpdate={(file, url) => onUpdate({ ...task, contentFile: file, contentUrl: url })}
        />
      </div>

      {/* Última atualização */}
      <div className="px-2 py-2">
        <span className="text-[10px] text-slate-400 leading-tight">{relTime(task.updatedAt)}</span>
      </div>
    </div>
  );
}

// ─── Add Element Row ─────────────────────────────────────────────────────────

function AddElementRow({ groupId, clientId, internalUsers, onCreated }: {
  groupId: string; clientId: string; internalUsers: Person[];
  onCreated: (t: Task) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [collaboratorId, setCollaboratorId] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("PENDING");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  async function handleCreate() {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId, groupId, title, status,
          collaboratorId: collaboratorId || null,
          endDate: date || null, startDate: date || null,
        }),
      });
      if (res.ok) {
        onCreated(await res.json());
        setTitle(""); setCollaboratorId(""); setDate(""); setStatus("PENDING"); setOpen(false);
      }
    } finally { setSaving(false); }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-sm text-slate-400 hover:text-[#e67efa] transition-colors px-4 py-2.5 w-full hover:bg-slate-50"
        style={{ minWidth: 950 }}>
        <Plus className="w-4 h-4" /> Adicionar elemento
      </button>
    );
  }

  return (
    <div className="grid items-center bg-blue-50/30 border-b border-slate-100 gap-0"
      style={{ gridTemplateColumns: COLS, minWidth: 950 }}>
      <div className="pl-3"><div className="w-4 h-4 rounded border-2 border-slate-300" /></div>
      <div className="px-2 py-1.5">
        <input ref={inputRef} value={title} onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); if (e.key === "Escape") setOpen(false); }}
          placeholder="Nome do elemento..."
          className="w-full text-sm border-b border-[#e67efa] focus:outline-none bg-transparent py-0.5 text-[#1a0d2c] placeholder-slate-400" />
      </div>
      <div className="px-1">
        <select value={collaboratorId} onChange={(e) => setCollaboratorId(e.target.value)}
          className="w-full text-xs border border-slate-200 rounded px-1 py-1 focus:outline-none focus:ring-1 focus:ring-[#e67efa]">
          <option value="">—</option>
          {internalUsers.map((u) => <option key={u.id} value={u.id}>{u.name.split(" ")[0]}</option>)}
        </select>
      </div>
      <div className="px-1">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="w-full text-xs border border-slate-200 rounded px-1 py-1 focus:outline-none focus:ring-1 focus:ring-[#e67efa]" />
      </div>
      <div className="px-2">
        <StatusDropdown status={status} onChange={setStatus} />
      </div>
      <div className="col-span-3 px-2 flex items-center gap-2">
        <button onClick={handleCreate} disabled={saving || !title.trim()}
          className="text-xs font-semibold px-3 py-1 rounded-lg disabled:opacity-40"
          style={{ background: "#e67efa", color: "#1a0d2c" }}>
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin inline" /> : "Criar"}
        </button>
        <button onClick={() => setOpen(false)} className="text-xs text-slate-400 hover:text-slate-600">Cancelar</button>
      </div>
    </div>
  );
}

// ─── Group Section ────────────────────────────────────────────────────────────

function GroupSection({ group, tasks, internalUsers, onTaskCreate, onTaskUpdate, onTaskDelete,
  onGroupUpdate, onGroupDelete, onMoveUp, onMoveDown, isFirst, isLast }: {
  group: TaskGroup; tasks: Task[]; internalUsers: Person[];
  onTaskCreate: (t: Task) => void; onTaskUpdate: (t: Task) => void; onTaskDelete: (id: string) => void;
  onGroupUpdate: (g: TaskGroup) => void; onGroupDelete: (id: string) => void;
  onMoveUp: () => void; onMoveDown: () => void; isFirst: boolean; isLast: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const [editing, setEditing] = useState(false);
  const [nameVal, setNameVal] = useState(group.name);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const colorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showColorPicker) return;
    const close = (e: MouseEvent) => { if (colorRef.current && !colorRef.current.contains(e.target as Node)) setShowColorPicker(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [showColorPicker]);

  async function handleRename() {
    if (!nameVal.trim() || nameVal === group.name) { setEditing(false); setNameVal(group.name); return; }
    const res = await fetch(`/api/task-groups/${group.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nameVal }),
    });
    if (res.ok) { onGroupUpdate(await res.json()); setEditing(false); }
  }

  async function handleColorChange(color: string) {
    const res = await fetch(`/api/task-groups/${group.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ color }),
    });
    if (res.ok) { onGroupUpdate(await res.json()); setShowColorPicker(false); }
  }

  async function handleDelete() {
    if (tasks.length > 0) { setConfirmDelete(false); return; }
    await fetch(`/api/task-groups/${group.id}`, { method: "DELETE" });
    onGroupDelete(group.id);
  }

  const doneCount = tasks.filter((t) => t.status === "DONE" || t.status === "FINALIZADO").length;

  return (
    <div className="mb-1">
      {/* Group header */}
      <div className="flex items-center gap-2 px-2 py-2 group/group rounded-lg hover:bg-slate-50 transition-colors"
        style={{ borderLeft: `4px solid ${group.color}` }}>
        <button onClick={() => setExpanded(!expanded)} className="text-slate-400 hover:text-slate-600 flex-shrink-0">
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {editing ? (
          <input autoFocus value={nameVal} onChange={(e) => setNameVal(e.target.value)}
            onBlur={handleRename} onKeyDown={(e) => { if (e.key === "Enter") handleRename(); if (e.key === "Escape") { setEditing(false); setNameVal(group.name); } }}
            className="flex-1 font-bold text-sm text-[#1a0d2c] border-b border-[#e67efa] focus:outline-none bg-transparent" />
        ) : (
          <button onDoubleClick={() => setEditing(true)}
            className="flex-1 font-bold text-sm text-[#1a0d2c] text-left">
            {group.name}
          </button>
        )}

        <span className="text-xs text-slate-400 flex-shrink-0">
          {tasks.length > 0 && `${doneCount}/${tasks.length}`}
        </span>

        {/* Group actions (show on hover) */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover/group:opacity-100 transition-opacity flex-shrink-0">
          <button onClick={() => setEditing(true)} title="Renomear"
            className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600">
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          {/* Color picker */}
          <div ref={colorRef} className="relative">
            <button onClick={() => setShowColorPicker(!showColorPicker)} title="Cor"
              className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600">
              <Palette className="w-3.5 h-3.5" />
            </button>
            {showColorPicker && (
              <div className="absolute top-full left-0 mt-1 z-50 bg-white rounded-xl shadow-xl border border-slate-100 p-2 flex gap-1.5 flex-wrap w-32">
                {GROUP_COLORS.map((c) => (
                  <button key={c} onClick={() => handleColorChange(c)}
                    className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${c === group.color ? "ring-2 ring-offset-1 ring-slate-600" : ""}`}
                    style={{ background: c }} />
                ))}
              </div>
            )}
          </div>

          <button onClick={onMoveUp} disabled={isFirst} title="Mover acima"
            className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600 disabled:opacity-30">
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button onClick={onMoveDown} disabled={isLast} title="Mover abaixo"
            className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600 disabled:opacity-30">
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <button onClick={handleDelete}
                className="text-[10px] text-red-600 font-semibold px-1.5 py-0.5 rounded bg-red-50 hover:bg-red-100">
                {tasks.length > 0 ? "Tem tarefas" : "Confirmar"}
              </button>
              <button onClick={() => setConfirmDelete(false)} className="text-[10px] text-slate-400 px-1">×</button>
            </div>
          ) : (
            <button onClick={() => setConfirmDelete(true)} title="Apagar grupo"
              className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-red-500">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {expanded && (
        <div className="overflow-x-auto ml-1">
          {/* Column headers */}
          {tasks.length > 0 && (
            <div className="grid text-[10px] font-semibold text-slate-400 uppercase tracking-wide border-b border-slate-100 bg-slate-50/50"
              style={{ gridTemplateColumns: COLS, minWidth: 950 }}>
              {COL_HEADERS.map((h, i) => (
                <div key={i} className={`py-1.5 ${i === 0 ? "pl-2" : i === 1 ? "px-2" : "px-2"}`}>{h}</div>
              ))}
            </div>
          )}

          {/* Task rows */}
          {tasks.map((t) => (
            <TaskRow key={t.id} task={t} internalUsers={internalUsers}
              onUpdate={onTaskUpdate} onDelete={onTaskDelete} onClick={() => setSelectedTask(t)} />
          ))}

          {/* Add element */}
          <AddElementRow
            groupId={group.id} clientId={group.clientId}
            internalUsers={internalUsers} onCreated={onTaskCreate} />
        </div>
      )}

      {/* Task detail panel */}
      {selectedTask && (
        <TaskDetailPanel
          task={selectedTask} internalUsers={internalUsers}
          onClose={() => setSelectedTask(null)}
          onUpdate={(updated) => { onTaskUpdate(updated); setSelectedTask(updated); }} />
      )}
    </div>
  );
}

// ─── Client Section ───────────────────────────────────────────────────────────

function ClientSection({ client, groups, tasks, internalUsers, onGroupsChange, onTasksChange }: {
  client: Person & { email: string };
  groups: TaskGroup[]; tasks: Task[]; internalUsers: Person[];
  onGroupsChange: (gs: TaskGroup[]) => void;
  onTasksChange: (ts: Task[]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [savingGroup, setSavingGroup] = useState(false);

  const sortedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder);
  const pendingCount = tasks.filter((t) => t.status !== "DONE" && t.status !== "FINALIZADO").length;

  async function handleAddGroup() {
    if (!newGroupName.trim()) return;
    setSavingGroup(true);
    try {
      const nextColor = GROUP_COLORS[groups.length % GROUP_COLORS.length];
      const res = await fetch("/api/task-groups", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: client.id, name: newGroupName, color: nextColor }),
      });
      if (res.ok) {
        onGroupsChange([...groups, await res.json()]);
        setNewGroupName(""); setAddingGroup(false);
      }
    } finally { setSavingGroup(false); }
  }

  async function handleAddDefaultGroups() {
    setSavingGroup(true);
    try {
      const created: TaskGroup[] = [];
      for (let i = 0; i < DEFAULT_GROUP_NAMES.length; i++) {
        const res = await fetch("/api/task-groups", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientId: client.id, name: DEFAULT_GROUP_NAMES[i], color: GROUP_COLORS[i] }),
        });
        if (res.ok) created.push(await res.json());
      }
      onGroupsChange([...groups, ...created]);
    } finally { setSavingGroup(false); }
  }

  async function handleMoveGroup(idx: number, dir: -1 | 1) {
    const sorted = [...sortedGroups];
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    const updated = await Promise.all(
      sorted.map((g, i) => fetch(`/api/task-groups/${g.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: i }),
      }).then((r) => r.json()))
    );
    onGroupsChange(updated);
  }

  function clientTasks(groupId: string) {
    return tasks.filter((t) => t.groupId === groupId);
  }

  return (
    <div className="mb-3 rounded-xl border border-slate-200 overflow-hidden">
      {/* Client header */}
      <button onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-slate-50 transition-colors text-left"
        style={{ background: expanded ? "rgba(26,13,44,0.02)" : "white" }}>
        {expanded ? <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />}
        <span className="font-bold text-[#1a0d2c] flex-1">{client.name}</span>
        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
              {pendingCount} pendente{pendingCount !== 1 ? "s" : ""}
            </span>
          )}
          <span className="text-xs text-slate-400">{groups.length} grupo{groups.length !== 1 ? "s" : ""}</span>
        </div>
      </button>

      {/* Groups */}
      {expanded && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-100">
          {sortedGroups.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm text-slate-400 mb-3">Nenhum grupo ainda.</p>
              <button onClick={handleAddDefaultGroups} disabled={savingGroup}
                className="text-sm font-semibold px-4 py-2 rounded-xl disabled:opacity-50"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {savingGroup ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Criar grupos padrão"}
              </button>
            </div>
          ) : (
            <div className="space-y-0.5">
              {sortedGroups.map((group, idx) => (
                <GroupSection
                  key={group.id}
                  group={group}
                  tasks={clientTasks(group.id)}
                  internalUsers={internalUsers}
                  isFirst={idx === 0}
                  isLast={idx === sortedGroups.length - 1}
                  onMoveUp={() => handleMoveGroup(idx, -1)}
                  onMoveDown={() => handleMoveGroup(idx, 1)}
                  onTaskCreate={(t) => onTasksChange([t, ...tasks])}
                  onTaskUpdate={(updated) => onTasksChange(tasks.map((t) => t.id === updated.id ? updated : t))}
                  onTaskDelete={(id) => onTasksChange(tasks.filter((t) => t.id !== id))}
                  onGroupUpdate={(updated) => onGroupsChange(groups.map((g) => g.id === updated.id ? updated : g))}
                  onGroupDelete={(id) => onGroupsChange(groups.filter((g) => g.id !== id))}
                />
              ))}
            </div>
          )}

          {/* Add group */}
          {addingGroup ? (
            <div className="flex items-center gap-2 mt-3 border-t border-slate-100 pt-3">
              <input autoFocus value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleAddGroup(); if (e.key === "Escape") { setAddingGroup(false); setNewGroupName(""); } }}
                placeholder="Nome do grupo..."
                className="flex-1 border border-[#e67efa] rounded-lg px-3 py-2 text-sm focus:outline-none" />
              <button onClick={handleAddGroup} disabled={savingGroup || !newGroupName.trim()}
                className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-40"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {savingGroup ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Criar"}
              </button>
              <button onClick={() => { setAddingGroup(false); setNewGroupName(""); }}
                className="text-slate-400 hover:text-slate-600 px-2">×</button>
            </div>
          ) : (
            <button onClick={() => setAddingGroup(true)}
              className="flex items-center gap-2 text-sm text-slate-400 hover:text-[#e67efa] transition-colors mt-3 border-t border-slate-100 pt-3 w-full">
              <Plus className="w-4 h-4" /> Adicionar grupo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function OperationalView({ clients, internalUsers }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groups, setGroups] = useState<TaskGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/tasks").then((r) => r.json()),
      fetch("/api/task-groups").then((r) => r.json()),
    ]).then(([t, g]) => {
      setTasks(Array.isArray(t) ? t : []);
      setGroups(Array.isArray(g) ? g : []);
    }).finally(() => setLoading(false));
  }, []);

  const filteredClients = clients.filter(
    (c) => !filter || c.name.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-[#e67efa]" />
      </div>
    );
  }

  return (
    <div>
      {/* Search */}
      <div className="mb-5">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder="Filtrar por cliente..."
          className="w-full max-w-sm border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white" />
      </div>

      {filteredClients.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p>Nenhum cliente encontrado.</p>
        </div>
      ) : (
        filteredClients.map((client) => (
          <ClientSection
            key={client.id}
            client={client}
            groups={groups.filter((g) => g.clientId === client.id)}
            tasks={tasks.filter((t) => t.clientId === client.id)}
            internalUsers={internalUsers}
            onGroupsChange={(updated) => setGroups((all) => [...all.filter((g) => g.clientId !== client.id), ...updated])}
            onTasksChange={(updated) => setTasks((all) => [...all.filter((t) => t.clientId !== client.id), ...updated])}
          />
        ))
      )}
    </div>
  );
}
