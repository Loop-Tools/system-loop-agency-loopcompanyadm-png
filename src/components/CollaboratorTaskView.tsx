"use client";
import { useState, useEffect, useRef } from "react";
import { format, differenceInHours } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Check, ChevronDown, ChevronRight, Upload, Loader2, Send,
  CalendarDays, MapPin, Video, FileText, AlertCircle, Clock, ExternalLink,
} from "lucide-react";
import Link from "next/link";

const TASK_TYPES: Record<string, string> = {
  GRAVACAO: "Gravação", EDICAO_VIDEO: "Edição de Vídeo", BLOG: "Blog",
  DESIGN: "Design", COPY: "Copy", SOCIAL_MEDIA: "Social Media", OUTRO: "Outro",
};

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
  // computed
  urgency?: "LOW" | "MEDIUM" | "HIGH" | null;
  deadline?: Date | null;
}

function calcUrgency(scheduledAt: string | null): "LOW" | "MEDIUM" | "HIGH" | null {
  if (!scheduledAt) return null;
  const hours = differenceInHours(new Date(scheduledAt), new Date());
  if (hours <= 24) return "HIGH";
  if (hours <= 48) return "MEDIUM";
  return "LOW";
}

function calcDeadline(scheduledAt: string | null): Date | null {
  if (!scheduledAt) return null;
  const d = new Date(scheduledAt);
  d.setDate(d.getDate() - 1);
  return d;
}

const URGENCY_CONFIG = {
  HIGH: { label: "Urgente", color: "text-red-700", bg: "bg-red-100", border: "border-red-200" },
  MEDIUM: { label: "Médio", color: "text-amber-700", bg: "bg-amber-100", border: "border-amber-200" },
  LOW: { label: "Normal", color: "text-green-700", bg: "bg-green-100", border: "border-green-200" },
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendente", IN_PROGRESS: "Em andamento", DONE: "Concluída",
};

function TaskCard({ task, onUpdate }: { task: Task; onUpdate: (t: Task) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [comments, setComments] = useState<TaskComment[]>(task.taskComments);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const videoRef = useRef<HTMLInputElement>(null);

  const urgency = task.content?.scheduledAt && task.status !== "DONE"
    ? calcUrgency(task.content.scheduledAt)
    : null;
  const deadline = task.content?.scheduledAt ? calcDeadline(task.content.scheduledAt) : null;
  const uConfig = urgency ? URGENCY_CONFIG[urgency] : null;

  async function handleStatusToggle() {
    const next = task.status === "DONE" ? "PENDING" : task.status === "PENDING" ? "IN_PROGRESS" : "DONE";
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) onUpdate(await res.json());
  }

  async function handleVideoUpload(file: File) {
    if (!task.contentId) return;
    setUploading(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error);

      // Get existing mediaFiles, append new video
      const contentRes = await fetch(`/api/content/${task.contentId}`);
      const content = await contentRes.json();
      const existing = JSON.parse(content.mediaFiles || "[]");
      const updated = [...existing, { url: uploadData.url, label: "Vídeo" }];

      await fetch(`/api/content/${task.contentId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaFiles: JSON.stringify(updated), mediaUrl: updated[0]?.url }),
      });
    } finally { setUploading(false); }
  }

  async function handleSubmitForReview() {
    if (!task.contentId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/content/${task.contentId}/submit-for-review`, { method: "POST" });
      if (res.ok) {
        // Update local task status
        const updated = { ...task, status: "IN_PROGRESS" };
        onUpdate(updated as Task);
      }
    } finally { setSubmitting(false); }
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

  const isVideoEdit = task.type === "EDICAO_VIDEO";
  const canSubmit = isVideoEdit && task.contentId &&
    task.content?.status !== "ADMIN_REVIEW" && task.content?.status !== "CLIENT_REVIEW";

  return (
    <div className={`bg-white rounded-xl border mb-3 overflow-hidden ${uConfig ? uConfig.border : "border-slate-100"}`}>
      {/* Urgency banner */}
      {urgency && urgency !== "LOW" && (
        <div className={`px-4 py-1.5 flex items-center gap-2 text-xs font-semibold ${uConfig!.bg} ${uConfig!.color}`}>
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {uConfig!.label} — prazo de entrega:{" "}
          {deadline ? format(deadline, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR }) : "o mais breve possível"}
        </div>
      )}

      <div className="flex items-start gap-3 px-4 py-3">
        {/* Status toggle */}
        <button
          onClick={handleStatusToggle}
          className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
            task.status === "DONE" ? "border-green-500 bg-green-500" : "border-slate-300 hover:border-[#e67efa]"
          }`}
        >
          {task.status === "DONE" && <Check className="w-3 h-3 text-white" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-sm font-semibold ${task.status === "DONE" ? "line-through text-slate-400" : "text-[#1a0d2c]"}`}>
                  {task.title}
                </span>
                <span className="text-xs px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-medium">
                  {TASK_TYPES[task.type] ?? task.type}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  task.status === "DONE" ? "bg-green-100 text-green-700" :
                  task.status === "IN_PROGRESS" ? "bg-blue-100 text-blue-700" :
                  "bg-slate-100 text-slate-600"
                }`}>
                  {STATUS_LABELS[task.status] ?? task.status}
                </span>
                {urgency === "LOW" && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">Normal</span>
                )}
              </div>

              <div className="flex items-center gap-3 mt-1 flex-wrap">
                <span className="text-xs text-slate-500 font-medium">{task.client.name}</span>
                {task.startDate && (
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <CalendarDays className="w-3 h-3" />
                    {format(new Date(task.startDate), "dd/MM", { locale: ptBR })}
                    {task.endDate && ` → ${format(new Date(task.endDate), "dd/MM", { locale: ptBR })}`}
                  </span>
                )}
                {task.content?.scheduledAt && (
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="w-3 h-3" />
                    Publicação: {format(new Date(task.content.scheduledAt), "dd/MM 'às' HH:mm", { locale: ptBR })}
                  </span>
                )}
              </div>

              {task.content && (
                <Link href={`/dashboard/content/${task.content.id}`}
                  className="flex items-center gap-1 text-xs text-[#e67efa] hover:underline mt-1">
                  <FileText className="w-3 h-3" />{task.content.title}
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>

            <button onClick={() => setExpanded(!expanded)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-50 flex-shrink-0">
              {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-50 px-4 py-4 space-y-4" style={{ background: "rgba(26,13,44,0.01)" }}>
          {/* Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 text-sm">
            {task.notes && (
              <div className="sm:col-span-2">
                <span className="text-xs font-semibold text-slate-500">Observações: </span>
                <span className="text-slate-700">{task.notes}</span>
              </div>
            )}
            {task.address && (
              <div className="flex items-center gap-1.5 text-slate-500">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="text-sm">{task.address}</span>
              </div>
            )}
            {task.videoCount != null && (
              <div className="flex items-center gap-1.5 text-slate-500">
                <Video className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="text-sm">{task.videoCount} vídeo{task.videoCount !== 1 ? "s" : ""} a gravar</span>
              </div>
            )}
            {task.briefFile && (
              <div className="sm:col-span-2">
                <a href={task.briefFile} target="_blank" rel="noopener"
                  className="flex items-center gap-1.5 text-[#e67efa] hover:underline text-sm">
                  <FileText className="w-3.5 h-3.5" /> Ver briefing/guião
                </a>
              </div>
            )}
          </div>

          {/* Video upload for editing tasks */}
          {isVideoEdit && task.contentId && (
            <div className="rounded-xl border border-slate-100 p-4 bg-white">
              <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3">Upload do Vídeo</h4>
              <input type="file" accept="video/*" className="hidden" ref={videoRef}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleVideoUpload(f); }} />
              <button onClick={() => videoRef.current?.click()} disabled={uploading}
                className="flex items-center gap-2 w-full border-2 border-dashed border-slate-200 rounded-xl py-6 justify-center text-sm text-slate-500 hover:border-[#e67efa] hover:text-[#e67efa] transition-colors disabled:opacity-50">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? "A carregar..." : "Carregar vídeo"}
              </button>
              {canSubmit && (
                <button onClick={handleSubmitForReview} disabled={submitting}
                  className="mt-3 w-full flex items-center justify-center gap-2 font-semibold py-2.5 rounded-lg text-sm disabled:opacity-50"
                  style={{ background: "#1a0d2c", color: "#e67efa" }}>
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Submeter para revisão do admin
                </button>
              )}
              {task.content?.status === "ADMIN_REVIEW" && (
                <p className="mt-2 text-xs text-blue-600 text-center">✓ Submetido — a aguardar revisão do admin</p>
              )}
              {task.content?.status === "CLIENT_REVIEW" && (
                <p className="mt-2 text-xs text-violet-600 text-center">✓ Aprovado pelo admin — a aguardar aprovação do cliente</p>
              )}
            </div>
          )}

          {/* Admin feedback on rejection */}
          {task.content?.status === "ADMIN_REVIEW_REJECTED" && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
              <p className="text-xs font-semibold text-orange-800 mb-1">Devolvido pelo admin</p>
              <p className="text-sm text-orange-700">Verifica o conteúdo vinculado para ver o feedback e faz as correções necessárias.</p>
              {task.contentId && (
                <Link href={`/dashboard/content/${task.contentId}`}
                  className="mt-2 inline-flex items-center gap-1 text-xs text-orange-700 font-semibold hover:underline">
                  <ExternalLink className="w-3.5 h-3.5" /> Ver conteúdo
                </Link>
              )}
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

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CollaboratorTaskView() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data)) return;
        // Sort by urgency: HIGH → MEDIUM → LOW → null, then by endDate
        const sorted = [...data].sort((a, b) => {
          const urgA = a.content?.scheduledAt ? calcUrgency(a.content.scheduledAt) : null;
          const urgB = b.content?.scheduledAt ? calcUrgency(b.content.scheduledAt) : null;
          const order: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };
          const oa = urgA ? order[urgA] : 3;
          const ob = urgB ? order[urgB] : 3;
          if (a.status === "DONE" && b.status !== "DONE") return 1;
          if (b.status === "DONE" && a.status !== "DONE") return -1;
          return oa - ob;
        });
        setTasks(sorted);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = tasks.filter((t) => {
    if (filter === "pending") return t.status !== "DONE";
    if (filter === "done") return t.status === "DONE";
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-[#e67efa]" />
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-16 text-slate-400">
        <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p>Nenhuma tarefa atribuída a ti de momento.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {(["all", "pending", "done"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`text-sm px-4 py-2 rounded-lg font-medium transition-all ${
              filter === f ? "text-[#1a0d2c]" : "text-slate-500 hover:text-slate-700"
            }`}
            style={filter === f ? { background: "#e67efa" } : { background: "white", border: "1px solid #e2e8f0" }}>
            {f === "all" ? "Todas" : f === "pending" ? "Pendentes" : "Concluídas"}
            <span className="ml-2 text-xs opacity-70">
              {f === "all" ? tasks.length : f === "pending" ? tasks.filter((t) => t.status !== "DONE").length : tasks.filter((t) => t.status === "DONE").length}
            </span>
          </button>
        ))}
      </div>

      {filtered.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onUpdate={(updated) => setTasks((all) => all.map((t) => t.id === updated.id ? updated : t))}
        />
      ))}
    </div>
  );
}
