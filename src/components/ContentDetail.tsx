"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { STATUS_LABELS, STATUS_COLORS } from "@/lib/utils";
import {
  Calendar, Clock, CheckCircle2, XCircle, MessageSquare,
  ChevronLeft, ChevronUp, ChevronDown, Edit3, Save, X, RefreshCw, AlertCircle, Trash2, CalendarClock,
  ImagePlus, Link2, Upload, Plus, Loader2, Send, HardDrive,
} from "lucide-react";
import Link from "next/link";
import MediaPreview, { MediaFile } from "@/components/MediaPreview";
import { detectMediaSource } from "@/lib/media";
import CommentInput, { CommentAttachment, Attachment, MentionUser, MentionText } from "@/components/CommentInput";
import ContentStepper from "@/components/ContentStepper";
import ConfirmModal from "@/components/ConfirmModal";
import AdminRejectModal from "@/components/AdminRejectModal";
import { showToast } from "@/lib/toast";
import LoopSpinner from "@/components/LoopSpinner";
import DrivePickerModal from "@/components/drive/DrivePickerModal";
import ConnectDrivePrompt from "@/components/drive/ConnectDrivePrompt";
import { useSSE } from "@/hooks/useSSE";

interface Comment { id: string; text: string; createdAt: string; user: { id: string; name: string }; attachmentUrl?: string | null; attachmentType?: string | null; }
interface Content {
  id: string; lc: string | null; date: string | null; title: string; pillar: string | null;
  type: string | null; networks: string; brief: string | null; notes: string | null;
  mediaUrl: string | null; mediaFiles: string; caption: string | null;
  captionEditedById: string | null; captionEditedAt: string | null; captionEditedRole: string | null;
  status: string; scheduledAt: string | null; bufferId: string | null;
  adminFeedback: string | null;
  user: { id: string; name: string; email: string };
  collaborator: { id: string; name: string } | null;
  comments: Comment[];
}
interface Props { content: Content; currentUser: { id: string; role: string; name: string }; isAdmin: boolean; }

export default function ContentDetail({ content, currentUser, isAdmin }: Props) {
  const router = useRouter();
  const isCollaborator = currentUser.role === "COLLABORATOR";
  const canSeeInternal = isAdmin || isCollaborator;

  const [status, setStatus] = useState(content.status);
  const [caption, setCaption] = useState(content.caption || "");
  const [captionMeta, setCaptionMeta] = useState({ editedAt: content.captionEditedAt, editedRole: content.captionEditedRole });
  const [editingCaption, setEditingCaption] = useState(false);
  const [commentText, setCommentText] = useState(""); // kept for reject flow
  const [comments, setComments] = useState<Comment[]>(content.comments);
  const [loading, setLoading] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectComment, setRejectComment] = useState("");
  const [bufferId, setBufferId] = useState(content.bufferId);
  const [markingRevised, setMarkingRevised] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(content.title);
  const [mentionUsers, setMentionUsers] = useState<MentionUser[]>([]);
  const [confirmRemoveMedia, setConfirmRemoveMedia] = useState(false);

  // Drive picker state
  const [driveConnected, setDriveConnected] = useState<boolean | null>(null);
  const [driveCanManage, setDriveCanManage] = useState(false);
  const [drivePickerForIndex, setDrivePickerForIndex] = useState<number | null>(null);
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);

  useEffect(() => {
    fetch("/api/users/mentionable").then(r => r.json()).then(data => {
      if (Array.isArray(data)) setMentionUsers(data);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/drive/status")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => { if (!cancelled) { setDriveConnected(!!data.connected); setDriveCanManage(!!data.canManage); } })
      .catch(() => { if (!cancelled) setDriveConnected(false); });
    return () => { cancelled = true; };
  }, []);

  // Fallback poll for comments every 30s
  useEffect(() => {
    function pollComments() {
      if (document.hidden) return;
      fetch(`/api/content/${content.id}/comment`).then(r => r.ok ? r.json() : null).then(data => {
        if (Array.isArray(data) && data.length !== comments.length) setComments(data);
      }).catch(() => {});
    }
    const interval = setInterval(pollComments, 30000);
    document.addEventListener("visibilitychange", pollComments);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", pollComments); };
  }, [content.id, comments.length]);

  // Real-time: reload comments & status instantly via SSE
  useSSE({
    "content-comment": (data) => {
      if (data.contentId === content.id) {
        fetch(`/api/content/${content.id}/comment`).then(r => r.ok ? r.json() : null).then(data => {
          if (Array.isArray(data)) setComments(data);
        }).catch(() => {});
      }
    },
    "content-updated": (data) => {
      if (data.contentId === content.id && data.status) {
        setStatus(data.status as string);
      }
    },
  });

  // Delete
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit media
  const [editMediaMode, setEditMediaMode] = useState(false);
  type MediaEntry = { url: string; label: string; inputType: "link" | "upload"; uploading?: boolean };
  const [editedMedia, setEditedMedia] = useState<MediaEntry[]>(() => {
    try {
      const p = JSON.parse(content.mediaFiles || "[]");
      if (Array.isArray(p) && p.length > 0) return p.map((f: any) => ({ ...f, inputType: "link" as const }));
    } catch {}
    return [{ url: "", label: "", inputType: "link" as const }];
  });
  const [savingMedia, setSavingMedia] = useState(false);
  const [mediaFilesState, setMediaFilesState] = useState<MediaFile[]>(() => {
    try { const p = JSON.parse(content.mediaFiles || "[]"); if (Array.isArray(p) && p.length > 0) return p; } catch {} return [];
  });
  const [mediaUrlState, setMediaUrlState] = useState<string | null>(content.mediaUrl);
  const fileRefs = useRef<(HTMLInputElement | null)[]>([]);

  function setMediaEntry(i: number, patch: Partial<MediaEntry>) {
    setEditedMedia((p) => p.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
  }
  function moveMedia(i: number, dir: -1 | 1) {
    setEditedMedia((p) => {
      const arr = [...p];
      const j = i + dir;
      if (j < 0 || j >= arr.length) return arr;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return arr;
    });
  }
  async function handleMediaFileUpload(i: number, file: File) {
    setMediaEntry(i, { uploading: true });
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao enviar ficheiro");
      setMediaEntry(i, { url: data.url, uploading: false });
    } catch (err: any) {
      setMediaEntry(i, { uploading: false });
      showToast(err.message || "Erro ao enviar ficheiro. Tente novamente.", "error");
    }
  }
  async function handleSaveMedia() {
    setSavingMedia(true);
    try {
      const valid = editedMedia.filter((f) => f.url.trim()).map(({ url, label }) => ({ url, label }));
      const res = await fetch(`/api/content/${content.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaFiles: JSON.stringify(valid), mediaUrl: valid[0]?.url || null }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "Erro ao salvar mídia"); }
      setMediaFilesState(valid);
      setMediaUrlState(valid[0]?.url || null);
      setEditMediaMode(false);
      router.refresh();
    } catch (err: any) {
      showToast(err.message || "Erro ao salvar mídia. Tente novamente.", "error");
    } finally { setSavingMedia(false); }
  }

  // Reschedule
  const [rescheduleMode, setRescheduleMode] = useState(false);
  const [newDate, setNewDate] = useState(content.date ? new Date(content.date).toISOString().slice(0, 10) : "");
  const [newTime, setNewTime] = useState(content.scheduledAt ? new Date(content.scheduledAt).toISOString().slice(11, 16) : "");
  const [rescheduling, setRescheduling] = useState(false);

  const canEdit = !["PUBLISHED", "SCHEDULED"].includes(status);

  // Removed 5s polling — router.refresh() is called after each user action instead

  const mediaFiles = mediaFilesState;

  async function handleApprove() {
    setLoading(true);
    try {
      const res = await fetch(`/api/content/${content.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "APPROVED", caption }) });
      const data = await res.json(); setStatus(data.status); setBufferId(data.bufferId);
      showToast("Conteúdo aprovado!", "success"); router.refresh();
    } finally { setLoading(false); }
  }

  async function handleReject() {
    if (!rejectComment.trim()) return;
    setLoading(true);
    try {
      const [cr, res] = await Promise.all([
        fetch(`/api/content/${content.id}/comment`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: rejectComment }) }),
        fetch(`/api/content/${content.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "REJECTED", rejectReason: rejectComment }) }),
      ]);
      const [newComment, data] = await Promise.all([cr.json(), res.json()]);
      setComments((p) => [...p, newComment]);
      setStatus(data.status);
      setRejectMode(false);
      setRejectComment("");
      showToast("Conteúdo devolvido ao editor.", "info");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveTitle() {
    if (!titleValue.trim() || titleValue === content.title) { setEditingTitle(false); return; }
    setLoading(true);
    try {
      await fetch(`/api/content/${content.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: titleValue.trim() }) });
      setEditingTitle(false);
      router.refresh();
    } finally { setLoading(false); }
  }

  async function handleSaveCaption() {
    setLoading(true);
    try {
      const res = await fetch(`/api/content/${content.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caption }) });
      const data = await res.json(); setCaptionMeta({ editedAt: data.captionEditedAt, editedRole: data.captionEditedRole }); setEditingCaption(false);
    } finally { setLoading(false); }
  }

  async function handleAddComment() {
    if (!commentText.trim()) return; setLoading(true);
    try {
      const res = await fetch(`/api/content/${content.id}/comment`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: commentText }) });
      const addedComment = await res.json();
      setComments((p) => [...p, addedComment]); setCommentText("");
    } finally { setLoading(false); }
  }

  async function handleAddCommentWithAttachment(text: string, attachment: Attachment | null) {
    // Optimistic: show comment immediately
    const optimisticId = `temp-${Date.now()}`;
    const optimistic: Comment = {
      id: optimisticId,
      text,
      createdAt: new Date().toISOString(),
      user: { id: currentUser.id, name: currentUser.name },
      attachmentUrl: attachment?.url || null,
      attachmentType: attachment?.type || null,
    };
    setComments((p) => [...p, optimistic]);

    try {
      const res = await fetch(`/api/content/${content.id}/comment`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, attachmentUrl: attachment?.url || null, attachmentType: attachment?.type || null }),
      });
      const addedComment = await res.json();
      // Replace optimistic with real
      setComments((p) => p.map(c => c.id === optimisticId ? addedComment : c));
    } catch {
      // Remove optimistic on error
      setComments((p) => p.filter(c => c.id !== optimisticId));
      showToast("Erro ao enviar comentário.", "error");
    }
  }

  async function handleMarkRevised() {
    setMarkingRevised(true);
    try { const res = await fetch(`/api/content/${content.id}/mark-revised`, { method: "POST" }); if (res.ok) { setStatus("PENDING"); router.refresh(); } }
    finally { setMarkingRevised(false); }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await fetch(`/api/content/${content.id}`, { method: "DELETE" });
      showToast("Conteúdo eliminado.", "success");
      router.push("/dashboard/content"); router.refresh();
    } finally { setDeleting(false); }
  }

  async function handleReschedule() {
    if (!newDate) return; setRescheduling(true);
    try {
      const scheduledAt = newDate && newTime ? new Date(`${newDate}T${newTime}:00`).toISOString() : undefined;
      const date = new Date(`${newDate}T00:00:00`).toISOString();
      await fetch(`/api/content/${content.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, scheduledAt }) });
      setRescheduleMode(false); showToast("Conteúdo reagendado.", "success"); router.refresh();
    } finally { setRescheduling(false); }
  }

  // ─── New workflow handlers ────────────────────────────────────────────────
  const [adminRejectOpen, setAdminRejectOpen] = useState(false);
  const [clientRejectMode, setClientRejectMode] = useState(false);
  const [clientRejectReason, setClientRejectReason] = useState("");

  // AWAITING_DATE flow
  const [awaitingDateDate, setAwaitingDateDate] = useState("");
  const [awaitingDateTime, setAwaitingDateTime] = useState("");
  const [settingDate, setSettingDate] = useState(false);
  const [showNoDateModal, setShowNoDateModal] = useState(false);
  const [inlineSetDate, setInlineSetDate] = useState(false);
  const [inlineDateVal, setInlineDateVal] = useState("");
  const [inlineTimeVal, setInlineTimeVal] = useState("");

  async function handleAdminApproveForClient() {
    setLoading(true);
    try {
      const res = await fetch(`/api/content/${content.id}/admin-review`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve" }),
      });
      if (res.ok) {
        const data = await res.json();
        setStatus(data.status);
        if (data.status === "AWAITING_DATE") {
          showToast("Conteúdo aprovado internamente. Defina a data para enviar ao cliente.", "info");
        } else {
          showToast("Conteúdo enviado para revisão do cliente.", "success");
        }
        router.refresh();
      }
    } finally { setLoading(false); }
  }

  function handleAdminApproveWithCheck() {
    if (!content.date) {
      setShowNoDateModal(true);
    } else {
      handleAdminApproveForClient();
    }
  }

  async function handleSetDateAndSend() {
    if (!awaitingDateDate) return;
    setSettingDate(true);
    try {
      const scheduledAt = awaitingDateDate && awaitingDateTime
        ? new Date(`${awaitingDateDate}T${awaitingDateTime}:00`).toISOString() : undefined;
      const res = await fetch(`/api/content/${content.id}/set-date`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: new Date(`${awaitingDateDate}T00:00:00`).toISOString(), scheduledAt }),
      });
      if (res.ok) { const data = await res.json(); setStatus(data.status); showToast("Data definida e conteúdo enviado ao cliente.", "success"); router.refresh(); }
      else { const data = await res.json(); showToast(data.error || "Erro ao definir data.", "error"); }
    } finally { setSettingDate(false); }
  }

  async function handleInlineSetDateAndApprove() {
    if (!inlineDateVal) return;
    setLoading(true);
    try {
      const scheduledAt = inlineDateVal && inlineTimeVal
        ? new Date(`${inlineDateVal}T${inlineTimeVal}:00`).toISOString() : undefined;
      await fetch(`/api/content/${content.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: new Date(`${inlineDateVal}T00:00:00`).toISOString(), scheduledAt }),
      });
      const res = await fetch(`/api/content/${content.id}/admin-review`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve" }),
      });
      if (res.ok) { const data = await res.json(); setStatus(data.status); setShowNoDateModal(false); setInlineSetDate(false); showToast("Data definida e conteúdo enviado ao cliente.", "success"); router.refresh(); }
    } finally { setLoading(false); }
  }

  // Admin rejection is handled entirely by AdminRejectModal (see below)
  // which creates the feedback comment + image comments + flips the status
  // in one flow, then calls the onSuccess callback below.
  async function handleAdminRejectSuccess() {
    setStatus("ADMIN_REVIEW_REJECTED");
    showToast("Conteúdo devolvido ao colaborador.", "info");
    // Refresh comments list so the new feedback/image comments appear
    try {
      const res = await fetch(`/api/content/${content.id}/comment`);
      if (res.ok) setComments(await res.json());
    } catch {
      // Non-fatal — the router.refresh below will also update things.
    }
    router.refresh();
  }

  async function handleClientApprove() {
    setLoading(true);
    try {
      const res = await fetch(`/api/content/${content.id}/client-review`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve" }),
      });
      if (res.ok) { const data = await res.json(); setStatus(data.status); showToast("Conteúdo aprovado!", "success"); router.refresh(); }
    } finally { setLoading(false); }
  }

  async function handleClientReject() {
    if (!clientRejectReason.trim()) return;
    setLoading(true);
    try {
      const [cr, res] = await Promise.all([
        fetch(`/api/content/${content.id}/comment`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: clientRejectReason }) }),
        fetch(`/api/content/${content.id}/client-review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reject", reason: clientRejectReason }) }),
      ]);
      const [newComment, data] = await Promise.all([cr.json(), res.json()]);
      setComments((p) => [...p, newComment]);
      setStatus(data.status);
      setClientRejectMode(false);
      setClientRejectReason("");
      showToast("Revisão enviada ao editor.", "info");
      router.refresh();
    } finally { setLoading(false); }
  }

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard/content" className="flex items-center gap-2 text-slate-400 hover:text-[#1a0d2c] text-sm transition-colors">
          <ChevronLeft className="w-4 h-4" /> Voltar para conteúdos
        </Link>
        <span className="inline-flex items-center gap-2 text-sm font-semibold px-3 py-1.5 rounded-full"
          style={{ background: "rgba(230,127,250,0.1)", color: "#1a0d2c", border: "1px solid rgba(230,127,250,0.25)" }}>
          <span className="w-2 h-2 rounded-full" style={{ background: "#e67efa" }} />
          {content.user.name}
        </span>
      </div>

      <div className="mb-6">
        <ContentStepper status={status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6 lg:order-1 order-2">

          {/* Header */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-start justify-between mb-4">
              <span className={`text-sm font-medium px-3 py-1 rounded-full border ${STATUS_COLORS[status]}`}>{STATUS_LABELS[status]}</span>
              <div className="flex items-center gap-2">
                {bufferId && <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Agendado no Buffer</span>}
                {canSeeInternal && (
                  <>
                    <button onClick={() => setRescheduleMode(true)} title="Reagendar"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#1a0d2c] hover:bg-slate-100 transition-colors">
                      <CalendarClock className="w-4 h-4" />
                    </button>
                    <button onClick={() => setConfirmDelete(true)} title="Excluir"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
            {editingTitle && canSeeInternal ? (
              <input
                autoFocus
                value={titleValue}
                onChange={e => setTitleValue(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={e => { if (e.key === "Enter") handleSaveTitle(); if (e.key === "Escape") { setTitleValue(content.title); setEditingTitle(false); } }}
                className="text-xl font-bold text-[#1a0d2c] mb-2 w-full border-b-2 border-[#e67efa] focus:outline-none bg-transparent"
              />
            ) : (
              <h1
                className={`text-xl font-bold text-[#1a0d2c] mb-2 ${canSeeInternal ? "cursor-pointer hover:text-[#c44de0] transition-colors" : ""}`}
                onClick={() => canSeeInternal && setEditingTitle(true)}
                title={canSeeInternal ? "Clica para editar o título" : undefined}
              >
                {titleValue}
              </h1>
            )}
            {content.pillar && <span className="text-sm text-[#e67efa] bg-purple-50 px-2 py-0.5 rounded-full font-medium">{content.pillar}</span>}
            <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <Calendar className="w-4 h-4" />
                <span>{content.date ? format(new Date(content.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : "Data não definida"}</span>
              </div>
              {content.scheduledAt && (
                <div className="flex items-center gap-2 text-slate-500">
                  <Clock className="w-4 h-4" />
                  <span>Publicar às {format(new Date(content.scheduledAt), "HH:mm", { locale: ptBR })}</span>
                </div>
              )}
              <div className="flex items-start gap-2 text-slate-500 col-span-2 flex-wrap">
                {content.networks.split(",").map((n) => (
                  <span key={n} className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{n.trim()}</span>
                ))}
              </div>
              {content.type && <div className="text-slate-500"><span className="font-medium">Tipo:</span> {content.type}</div>}
            </div>
          </div>

          {/* Media */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-[#1a0d2c]">Prévia do Conteúdo</h2>
              {canSeeInternal && (mediaFiles.length > 0 || mediaUrlState) && (
                <div className="flex items-center gap-3">
                  <button onClick={() => setEditMediaMode(true)}
                    className="flex items-center gap-1 text-[#e67efa] hover:opacity-75 text-sm">
                    <ImagePlus className="w-3.5 h-3.5" /> Alterar mídia
                  </button>
                  <button onClick={() => setConfirmRemoveMedia(true)} className="flex items-center gap-1 text-red-400 hover:text-red-600 hover:opacity-75 text-sm">
                    <Trash2 className="w-3.5 h-3.5" /> Remover
                  </button>
                </div>
              )}
            </div>
            {mediaFiles.length > 0 || mediaUrlState ? (
              <MediaPreview url={mediaUrlState || undefined} mediaFiles={mediaFiles.length > 0 ? mediaFiles : undefined} title={content.title} />
            ) : canSeeInternal ? (
              <div>
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  ref={(el) => { fileRefs.current[99] = el; }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setSavingMedia(true);
                    const fd = new FormData(); fd.append("file", file);
                    try {
                      const res = await fetch("/api/upload", { method: "POST", body: fd });
                      const uploadData = await res.json();
                      if (!res.ok) throw new Error(uploadData.error || "Erro no upload");
                      const newEntry = [{ url: uploadData.url, label: "" }];
                      const putRes = await fetch(`/api/content/${content.id}`, {
                        method: "PUT", headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ mediaFiles: JSON.stringify(newEntry), mediaUrl: uploadData.url }),
                      });
                      if (!putRes.ok) { const d = await putRes.json(); throw new Error(d.error || "Erro ao salvar mídia"); }
                      setMediaFilesState(newEntry);
                      setMediaUrlState(uploadData.url);
                      setEditedMedia(newEntry.map(e => ({ ...e, inputType: "link" as const })));
                      router.refresh();
                    } catch (err: any) {
                      showToast(err.message || "Erro ao enviar mídia. Tente novamente.", "error");
                    } finally { setSavingMedia(false); }
                  }}
                />
                <button
                  onClick={() => fileRefs.current[99]?.click()}
                  disabled={savingMedia}
                  className="w-full border-2 border-dashed border-slate-200 rounded-xl py-10 flex flex-col items-center gap-3 hover:border-[#e67efa] hover:bg-[rgba(230,127,250,0.03)] transition-colors group disabled:opacity-50">
                  {savingMedia ? (
                    <span className="text-sm text-slate-400">A carregar...</span>
                  ) : (
                    <>
                      <ImagePlus className="w-8 h-8 text-slate-300 group-hover:text-[#e67efa] transition-colors" />
                      <div className="text-center">
                        <p className="text-sm font-medium text-slate-500 group-hover:text-[#1a0d2c] transition-colors">Clique para adicionar ficheiro</p>
                        <p className="text-xs text-slate-400 mt-0.5">Imagem ou vídeo</p>
                      </div>
                    </>
                  )}
                </button>
                <button onClick={() => setEditMediaMode(true)}
                  className="mt-2 w-full text-center text-xs text-slate-400 hover:text-[#e67efa] transition-colors py-1">
                  Ou adicionar via link (Drive, YouTube...)
                </button>
              </div>
            ) : (
              <p className="text-slate-400 text-sm text-center py-8">Nenhuma mídia adicionada</p>
            )}
          </div>

          {/* Caption */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-semibold text-[#1a0d2c]">Legenda / Descrição</h2>
              {canEdit && !editingCaption && (
                <button onClick={() => setEditingCaption(true)} className="flex items-center gap-1 text-[#e67efa] hover:opacity-75 text-sm">
                  <Edit3 className="w-3.5 h-3.5" /> Editar
                </button>
              )}
            </div>
            {captionMeta.editedAt && captionMeta.editedRole && (
              <div className={`flex items-center gap-1.5 text-xs mb-3 px-2 py-1 rounded-md w-fit ${captionMeta.editedRole === "CLIENT" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-slate-50 text-slate-500"}`}>
                <AlertCircle className="w-3 h-3" />
                {captionMeta.editedRole === "CLIENT" ? `Editado pelo cliente em ${format(new Date(captionMeta.editedAt!), "dd/MM 'às' HH:mm")}` : `Editado pela equipe em ${format(new Date(captionMeta.editedAt!), "dd/MM 'às' HH:mm")}`}
              </div>
            )}
            {editingCaption ? (
              <div>
                <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={6}
                  className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" placeholder="Legenda do post..." />
                <div className="flex gap-2 mt-2">
                  <button onClick={handleSaveCaption} disabled={loading}
                    className="flex items-center gap-1 font-semibold text-sm px-4 py-2 rounded-lg transition-opacity"
                    style={{ background: "#e67efa", color: "#1a0d2c" }}>
                    <Save className="w-3.5 h-3.5" /> Salvar
                  </button>
                  <button onClick={() => { setEditingCaption(false); setCaption(content.caption || ""); }}
                    className="flex items-center gap-1 text-slate-500 hover:text-slate-700 text-sm px-4 py-2 rounded-lg border border-slate-200">
                    <X className="w-3.5 h-3.5" /> Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-slate-600 text-sm whitespace-pre-wrap break-words overflow-hidden">{caption || <span className="text-slate-400 italic">Sem legenda</span>}</p>
            )}
          </div>

          {/* Brief/Notes — internal */}
          {canSeeInternal && (content.brief || content.notes) && (
            <div className="rounded-xl p-6 space-y-4" style={{ background: "rgba(26,13,44,0.04)", border: "1px solid rgba(26,13,44,0.1)" }}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold px-2 py-0.5 rounded uppercase tracking-wide" style={{ background: "#1a0d2c", color: "#e67efa" }}>Interno</span>
                <span className="text-xs text-slate-400">Visível apenas para a equipe</span>
              </div>
              {content.brief && <div><h2 className="font-semibold text-[#1a0d2c] mb-2">Briefing Criativo</h2><p className="text-slate-600 text-sm whitespace-pre-wrap">{content.brief}</p></div>}
              {content.notes && <div><h2 className="font-semibold text-[#1a0d2c] mb-2">Notas</h2><p className="text-slate-600 text-sm whitespace-pre-wrap">{content.notes}</p></div>}
            </div>
          )}

          {/* Comments */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <h2 className="font-semibold text-[#1a0d2c] mb-4 flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Comentários ({comments.length})</h2>
            <div className="space-y-3 mb-4">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: "#1a0d2c", color: "#e67efa" }}>
                    {c.user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold text-slate-700">{c.user.name}</span>
                      <span className="text-xs text-slate-400">{format(new Date(c.createdAt), "dd/MM 'às' HH:mm")}</span>
                    </div>
                    {c.text && <p className="text-sm text-slate-600 whitespace-pre-wrap"><MentionText text={c.text} /></p>}
                    {c.attachmentUrl && c.attachmentType && (
                      <CommentAttachment url={c.attachmentUrl} type={c.attachmentType} />
                    )}
                  </div>
                </div>
              ))}
              {comments.length === 0 && <p className="text-slate-400 text-sm text-center py-2">Nenhum comentário ainda</p>}
            </div>
            <CommentInput onSend={handleAddCommentWithAttachment} placeholder="Adicionar comentário..." rows={1} mentionUsers={mentionUsers} />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4 lg:order-2 order-2">
          {/* Approval — admin only */}
          {canEdit && (status === "PENDING" || status === "REJECTED") && isAdmin && (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-semibold text-[#1a0d2c] mb-4">Ação de Aprovação</h3>
              {!rejectMode ? (
                <div className="space-y-3">
                  <button onClick={handleApprove} disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50">
                    <CheckCircle2 className="w-5 h-5" /> Aprovar Conteúdo
                  </button>
                  <button onClick={() => setRejectMode(true)} disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-3 rounded-lg border border-red-200">
                    <XCircle className="w-5 h-5" /> Reprovar Conteúdo
                  </button>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-slate-600 mb-2">Motivo da reprovação:</p>
                  <textarea value={rejectComment} onChange={(e) => setRejectComment(e.target.value)} rows={4}
                    placeholder="Ex: A legenda precisa ser ajustada..."
                    className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 resize-none mb-3" />
                  <div className="space-y-2">
                    <button onClick={handleReject} disabled={loading || !rejectComment.trim()}
                      className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 rounded-lg disabled:opacity-50">
                      Confirmar Reprovação
                    </button>
                    <button onClick={() => { setRejectMode(false); setRejectComment(""); }}
                      className="w-full text-slate-500 text-sm py-2 rounded-lg border border-slate-200 hover:bg-slate-50">
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Send for approval — collaborator only */}
          {isCollaborator && canEdit && (status === "PENDING" || status === "REJECTED") && (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-semibold text-[#1a0d2c] mb-2">Submeter Conteúdo</h3>
              <p className="text-xs text-slate-500 mb-4">Envia este conteúdo para revisão interna e notifica o revisor da tarefa.</p>
              <button onClick={async () => {
                setLoading(true);
                try {
                  const res = await fetch(`/api/content/${content.id}/submit-for-review`, { method: "POST" });
                  const data = await res.json();
                  if (res.ok) {
                    setStatus(data.status);
                    showToast("Conteúdo enviado para revisão interna.", "success");
                    router.refresh();
                  } else {
                    showToast(data.error || "Erro ao enviar para aprovação.", "error");
                  }
                } catch {
                  showToast("Erro de conexão. Tente novamente.", "error");
                } finally { setLoading(false); }
              }} disabled={loading}
                className="w-full flex items-center justify-center gap-2 font-semibold py-3 rounded-lg text-sm disabled:opacity-50 transition-colors"
                style={{ background: "#1a0d2c", color: "#e67efa" }}>
                {loading ? <LoopSpinner className="w-4 h-4" /> : <RefreshCw className="w-4 h-4" />}
                Enviar para Aprovação
              </button>
            </div>
          )}

          {/* ADMIN_REVIEW: admin approves for client or rejects back to collaborator */}
          {isAdmin && status === "ADMIN_REVIEW" && (
            <div className="bg-white rounded-xl border border-violet-200 shadow-sm p-5">
              <h3 className="font-semibold text-[#1a0d2c] mb-1">Revisão Interna</h3>
              <p className="text-xs text-slate-500 mb-4">O colaborador submeteu este conteúdo. Aprova para enviar ao cliente ou devolve com feedback.</p>
              <div className="space-y-3">
                <button onClick={handleAdminApproveWithCheck} disabled={loading}
                  className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-xl text-sm disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #e67efa 0%, #b870fc 100%)", color: "#1a0d2c", boxShadow: "0 4px 14px rgba(230,127,250,0.35)" }}>
                  <CheckCircle2 className="w-5 h-5" /> Aprovar para o cliente
                </button>
                <button onClick={() => setAdminRejectOpen(true)} disabled={loading}
                  className="w-full flex items-center justify-center gap-2 font-semibold py-3 rounded-xl text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50">
                  <XCircle className="w-5 h-5" /> Devolver ao colaborador
                </button>
              </div>
            </div>
          )}

          {/* ADMIN_REVIEW_REJECTED: collaborator sees the rejection state.
              The feedback text + reference images live in the comments thread now,
              so we don't duplicate them here. */}
          {canSeeInternal && status === "ADMIN_REVIEW_REJECTED" && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
              <div className="flex items-center gap-2 mb-3">
                <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <h3 className="font-semibold text-red-800 text-sm">Devolvido ao editor</h3>
              </div>
              <p className="text-xs text-red-700/80 mb-3">
                Vê o feedback do admin e as imagens de referência nos comentários abaixo.
              </p>

              {isCollaborator && (
                <button onClick={async () => {
                  setLoading(true);
                  try {
                    const res = await fetch(`/api/content/${content.id}/submit-for-review`, { method: "POST" });
                    if (res.ok) { const data = await res.json(); setStatus(data.status); router.refresh(); }
                  } finally { setLoading(false); }
                }} disabled={loading}
                  className="w-full flex items-center justify-center gap-2 font-semibold py-2.5 rounded-lg text-sm disabled:opacity-50 mt-1"
                  style={{ background: "#1a0d2c", color: "#e67efa" }}>
                  <RefreshCw className="w-4 h-4" /> Resubmeter após correção
                </button>
              )}
            </div>
          )}

          {/* AWAITING_DATE: approved internally but no date */}
          {isAdmin && status === "AWAITING_DATE" && (
            <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(230,127,250,0.3)" }}>
              <div className="px-5 py-4" style={{ background: "linear-gradient(135deg, #1a0d2c 0%, #2d1650 100%)" }}>
                <div className="flex items-center gap-2.5 mb-1.5">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(230,127,250,0.2)" }}>
                    <CalendarClock className="w-4 h-4" style={{ color: "#e67efa" }} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Agendar publicação</h3>
                    <p className="text-[11px]" style={{ color: "rgba(255,255,255,0.5)" }}>Aprovado internamente</p>
                  </div>
                </div>
                <p className="text-xs mt-2 leading-relaxed" style={{ color: "rgba(255,255,255,0.65)" }}>
                  Este conteúdo precisa de uma data de publicação antes de ser enviado ao cliente para aprovação.
                </p>
              </div>
              <div className="p-5 bg-white space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1a0d2c] mb-1.5">Data *</label>
                    <input type="date" value={awaitingDateDate} onChange={(e) => setAwaitingDateDate(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#e67efa] transition-shadow" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1a0d2c] mb-1.5">Horário</label>
                    <input type="time" value={awaitingDateTime} onChange={(e) => setAwaitingDateTime(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#e67efa] transition-shadow" />
                  </div>
                </div>
                <button onClick={handleSetDateAndSend} disabled={settingDate || !awaitingDateDate}
                  className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-xl text-sm disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #e67efa 0%, #b870fc 100%)", color: "#1a0d2c", boxShadow: "0 4px 14px rgba(230,127,250,0.35)" }}>
                  <Calendar className="w-4 h-4" />
                  {settingDate ? "Enviando ao cliente..." : "Definir data e enviar ao cliente"}
                </button>
              </div>
            </div>
          )}

          {/* CLIENT_REVIEW: notify client button for internal team */}
          {status === "CLIENT_REVIEW" && canSeeInternal && (
            <div className="bg-white rounded-xl border border-violet-200 shadow-sm p-5">
              <h3 className="font-semibold text-[#1a0d2c] mb-1">Notificar Cliente</h3>
              <p className="text-xs text-slate-500 mb-4">Este conteúdo está aguardando aprovação do cliente. Envie uma notificação para lembrá-lo.</p>
              <button
                onClick={async () => {
                  setLoading(true);
                  try {
                    const res = await fetch("/api/notifications/notify-client", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ contentIds: [content.id] }),
                    });
                    const data = await res.json();
                    if (res.ok) {
                      showToast("Notificação enviada ao cliente!", "success");
                    } else {
                      showToast(data.error || "Erro ao notificar cliente.", "error");
                    }
                  } catch {
                    showToast("Erro de conexão. Tente novamente.", "error");
                  } finally { setLoading(false); }
                }}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 font-semibold py-3 rounded-lg text-sm disabled:opacity-50 transition-colors"
                style={{ background: "#1a0d2c", color: "#e67efa" }}
              >
                {loading ? <LoopSpinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                Notificar cliente
              </button>
            </div>
          )}

          {/* CLIENT_REVIEW: client approves or rejects */}
          {status === "CLIENT_REVIEW" && (content.user.id === currentUser.id) && (
            <div className="bg-white rounded-xl border border-violet-200 shadow-sm p-5">
              <h3 className="font-semibold text-[#1a0d2c] mb-1">A tua Aprovação</h3>
              <p className="text-xs text-slate-500 mb-4">Este conteúdo está pronto para a tua revisão final.</p>
              {!clientRejectMode ? (
                <div className="space-y-3">
                  <button onClick={handleClientApprove} disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50">
                    <CheckCircle2 className="w-5 h-5" /> Aprovar Conteúdo
                  </button>
                  <button onClick={() => setClientRejectMode(true)} disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-3 rounded-lg border border-red-200">
                    <XCircle className="w-5 h-5" /> Não Aprovar
                  </button>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-slate-600 mb-2">Motivo da reprovação:</p>
                  <textarea value={clientRejectReason} onChange={(e) => setClientRejectReason(e.target.value)} rows={4}
                    placeholder="Ex: As cores não estão corretas..."
                    className="w-full border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 resize-none mb-3" />
                  <div className="space-y-2">
                    <button onClick={handleClientReject} disabled={loading || !clientRejectReason.trim()}
                      className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 rounded-lg disabled:opacity-50">
                      Confirmar Reprovação
                    </button>
                    <button onClick={() => { setClientRejectMode(false); setClientRejectReason(""); }}
                      className="w-full text-slate-500 text-sm py-2 rounded-lg border border-slate-200 hover:bg-slate-50">
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CLIENT_APPROVED */}
          {status === "CLIENT_APPROVED" && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold mb-2">
                <CheckCircle2 className="w-5 h-5" /> Aprovado pelo cliente
              </div>
              <p className="text-sm text-emerald-600">O cliente aprovou este conteúdo. Está pronto para ser agendado.</p>
            </div>
          )}

          {/* CLIENT_REJECTED: urgency info for admin + collaborator */}
          {canSeeInternal && status === "CLIENT_REJECTED" && (
            <div className="rounded-xl overflow-hidden" style={{ border: "1px solid rgba(230,127,250,0.3)" }}>
              <div className="px-5 py-4" style={{ background: "rgba(230,127,250,0.06)" }}>
                <div className="flex items-center gap-2 mb-1">
                  <RefreshCw className="w-4 h-4 flex-shrink-0" style={{ color: "#e67efa" }} />
                  <h3 className="font-bold text-sm" style={{ color: "#1a0d2c" }}>Reprovado pelo cliente</h3>
                </div>
                <p className="text-xs text-slate-500">Revê o feedback nos comentários e faz as correções necessárias.</p>
              </div>
              <div className="px-5 py-4 bg-white">
                <button onClick={handleMarkRevised} disabled={markingRevised}
                  className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-xl text-sm disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #1a0d2c 0%, #2d1650 100%)", color: "#e67efa", boxShadow: "0 4px 14px rgba(26,13,44,0.25)" }}>
                  {markingRevised
                    ? <><LoopSpinner className="w-4 h-4" /> Notificando...</>
                    : <><RefreshCw className="w-4 h-4" /> Notificar cliente</>}
                </button>
              </div>
            </div>
          )}

          {/* Mark revised */}
          {canSeeInternal && status === "REJECTED" && (
            <div className="rounded-xl overflow-hidden" style={{ border: "1px solid rgba(230,127,250,0.3)" }}>
              <div className="px-5 py-4" style={{ background: "rgba(230,127,250,0.06)" }}>
                <div className="flex items-center gap-2 mb-1">
                  <RefreshCw className="w-4 h-4 flex-shrink-0" style={{ color: "#e67efa" }} />
                  <h3 className="font-bold text-sm" style={{ color: "#1a0d2c" }}>Conteúdo Reprovado</h3>
                </div>
                <p className="text-xs text-slate-500">Após corrigir, notifique o cliente para revisar novamente.</p>
              </div>
              <div className="px-5 py-4 bg-white">
                <button onClick={handleMarkRevised} disabled={markingRevised}
                  className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-xl text-sm disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #1a0d2c 0%, #2d1650 100%)", color: "#e67efa", boxShadow: "0 4px 14px rgba(26,13,44,0.25)" }}>
                  {markingRevised
                    ? <><LoopSpinner className="w-4 h-4" /> Notificando...</>
                    : <><RefreshCw className="w-4 h-4" /> Notificar cliente</>}
                </button>
              </div>
            </div>
          )}

          {/* Approved/Scheduled */}
          {["APPROVED", "SCHEDULED", "PUBLISHED"].includes(status) && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-green-700 font-semibold mb-2"><CheckCircle2 className="w-5 h-5" /> {STATUS_LABELS[status]}</div>
              {bufferId && <p className="text-sm text-green-600">Enviado ao Buffer e programado.</p>}
              {content.scheduledAt && <p className="text-sm text-green-600 mt-1">Publicação: {format(new Date(content.scheduledAt), "dd/MM/yyyy 'às' HH:mm")}</p>}
            </div>
          )}

          {/* Info */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-semibold text-[#1a0d2c] mb-3">Informações</h3>
            <dl className="space-y-2 text-sm">
              {content.lc && <div className="flex justify-between"><dt className="text-slate-500">LC</dt><dd className="font-medium">{content.lc}</dd></div>}
              <div className="flex justify-between"><dt className="text-slate-500">Cliente</dt><dd className="font-medium">{content.user.name}</dd></div>
              {content.collaborator && canSeeInternal && <div className="flex justify-between"><dt className="text-slate-500">Responsável</dt><dd className="font-medium">{content.collaborator.name}</dd></div>}
              <div className="flex justify-between"><dt className="text-slate-500">Data</dt><dd className="font-medium">{content.date ? format(new Date(content.date), "dd/MM/yyyy") : "Não definida"}</dd></div>
              {content.scheduledAt && <div className="flex justify-between"><dt className="text-slate-500">Horário</dt><dd className="font-medium">{format(new Date(content.scheduledAt), "HH:mm")}</dd></div>}
            </dl>
          </div>
        </div>
      </div>

      {/* Reschedule modal */}
      {rescheduleMode && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-[#1a0d2c] text-lg">Reagendar Publicação</h2>
              <button onClick={() => setRescheduleMode(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Nova data *</label>
                <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Novo horário</label>
                <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={handleReschedule} disabled={rescheduling || !newDate}
                  className="flex-1 font-bold py-2.5 rounded-lg disabled:opacity-50 transition-opacity"
                  style={{ background: "#e67efa", color: "#1a0d2c" }}>
                  {rescheduling ? "Salvando..." : "Confirmar"}
                </button>
                <button onClick={() => setRescheduleMode(false)}
                  className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit media modal */}
      {editMediaMode && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-[#1a0d2c] text-lg">Alterar Mídia</h2>
              <button onClick={() => setEditMediaMode(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3 mb-4">
              {editedMedia.map((entry, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-3 bg-slate-50">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    {/* Reorder arrows */}
                    {editedMedia.length > 1 && (
                      <div className="flex flex-col gap-0.5">
                        <button type="button" onClick={() => moveMedia(i, -1)} disabled={i === 0}
                          className="p-0.5 rounded text-slate-400 hover:text-[#1a0d2c] disabled:opacity-20 transition-colors">
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => moveMedia(i, 1)} disabled={i === editedMedia.length - 1}
                          className="p-0.5 rounded text-slate-400 hover:text-[#1a0d2c] disabled:opacity-20 transition-colors">
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <span className="text-xs font-bold text-slate-400 w-4 text-center">{i + 1}</span>
                    <input type="text" value={entry.label} onChange={(e) => setMediaEntry(i, { label: e.target.value })}
                      placeholder="Rótulo (Capa, Slide 1…)"
                      className="w-28 border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                    <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
                      <button type="button" onClick={() => setMediaEntry(i, { inputType: "link", url: "" })}
                        className={`flex items-center gap-1 px-2.5 py-1.5 transition-colors ${entry.inputType === "link" ? "text-white" : "bg-white text-slate-500"}`}
                        style={entry.inputType === "link" ? { background: "#1a0d2c" } : undefined}>
                        <Link2 className="w-3 h-3" /> Link
                      </button>
                      <button type="button" onClick={() => setMediaEntry(i, { inputType: "upload", url: "" })}
                        className={`flex items-center gap-1 px-2.5 py-1.5 transition-colors ${entry.inputType === "upload" ? "text-white" : "bg-white text-slate-500"}`}
                        style={entry.inputType === "upload" ? { background: "#1a0d2c" } : undefined}>
                        <Upload className="w-3 h-3" /> Upload
                      </button>
                      <button type="button" onClick={() => {
                        setMediaEntry(i, { inputType: "link" });
                        if (driveConnected === null) return;
                        if (!driveConnected) { setShowConnectPrompt(true); return; }
                        setDrivePickerForIndex(i);
                      }}
                        className="flex items-center gap-1 px-2.5 py-1.5 transition-colors bg-white text-slate-500 hover:text-violet-600">
                        <HardDrive className="w-3 h-3" /> Drive
                      </button>
                    </div>
                    {editedMedia.length > 1 && (
                      <button type="button" onClick={() => setEditedMedia((p) => p.filter((_, idx) => idx !== i))} className="ml-auto text-slate-400 hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {entry.inputType === "link" ? (
                    <input type="url" value={entry.url} onChange={(e) => setMediaEntry(i, { url: e.target.value })}
                      placeholder="https://drive.google.com/... ou youtube.com/..."
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                  ) : (
                    <div>
                      <input ref={(el) => { fileRefs.current[i] = el; }} type="file" accept="image/*,video/*" className="hidden"
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleMediaFileUpload(i, f); }} />
                      {entry.url ? (
                        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg">
                          <span className="flex-1 truncate">{entry.url}</span>
                          <button type="button" onClick={() => setMediaEntry(i, { url: "" })} className="text-slate-400 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => fileRefs.current[i]?.click()} disabled={entry.uploading}
                          className="w-full border-2 border-dashed border-slate-200 rounded-lg py-4 text-sm text-slate-500 hover:border-[#e67efa] hover:text-[#e67efa] transition-colors flex items-center justify-center gap-2">
                          {entry.uploading ? <><LoopSpinner className="w-4 h-4" /> Enviando...</> : <><Upload className="w-4 h-4" /> Clique para selecionar</>}
                        </button>
                      )}
                    </div>
                  )}
                  {entry.url && entry.inputType === "link" && (
                    <p className="text-xs mt-1 text-slate-400">Fonte: <span className="font-medium text-[#1a0d2c]">{detectMediaSource(entry.url)}</span></p>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setEditedMedia((p) => [...p, { url: "", label: `Arquivo ${p.length + 1}`, inputType: "link" }])}
              className="flex items-center gap-1 text-[#e67efa] hover:opacity-75 text-sm font-medium mb-4">
              <Plus className="w-3.5 h-3.5" /> Adicionar arquivo
            </button>
            <div className="flex gap-2">
              <button onClick={handleSaveMedia} disabled={savingMedia}
                className="flex-1 flex items-center justify-center gap-2 font-bold py-2.5 rounded-lg disabled:opacity-50"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {savingMedia ? <><LoopSpinner className="w-4 h-4" /> Salvando...</> : <><Save className="w-4 h-4" /> Salvar mídia</>}
              </button>
              <button onClick={() => setEditMediaMode(false)} className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove media confirm modal */}
      {confirmRemoveMedia && (
        <ConfirmModal
          title="Remover mídia"
          message="A mídia deste conteúdo será removida permanentemente."
          confirmLabel="Remover"
          onConfirm={async () => {
            try {
              const res = await fetch(`/api/content/${content.id}`, {
                method: "PUT", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mediaFiles: "[]", mediaUrl: null }),
              });
              if (!res.ok) throw new Error("Erro ao remover mídia");
              setMediaFilesState([]);
              setMediaUrlState(null);
              setEditedMedia([{ url: "", label: "", inputType: "link" as const }]);
            } catch {
              showToast("Erro ao remover mídia. Tente novamente.", "error");
            } finally {
              setConfirmRemoveMedia(false);
            }
          }}
          onCancel={() => setConfirmRemoveMedia(false)}
        />
      )}

      {/* No-date approval warning modal */}
      {showNoDateModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" style={{ backdropFilter: "blur(4px)" }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5" style={{ background: "linear-gradient(135deg, #1a0d2c 0%, #2d1650 100%)" }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "rgba(230,127,250,0.2)" }}>
                  <CalendarClock className="w-5 h-5" style={{ color: "#e67efa" }} />
                </div>
                <div>
                  <h2 className="font-bold text-white text-base">Sem data de publicação</h2>
                  <p className="text-xs" style={{ color: "rgba(255,255,255,0.5)" }}>Aprovação interna</p>
                </div>
              </div>
            </div>

            <div className="p-6">
            {!inlineSetDate ? (
              <>
                <p className="text-slate-600 text-sm mb-2 leading-relaxed">
                  Este conteúdo não tem data de publicação definida.
                </p>
                <div className="rounded-lg p-3 mb-5" style={{ background: "rgba(230,127,250,0.06)", border: "1px solid rgba(230,127,250,0.15)" }}>
                  <p className="text-xs font-medium" style={{ color: "#1a0d2c" }}>
                    O conteúdo será marcado como <span className="font-bold" style={{ color: "#e67efa" }}>&quot;Definir data&quot;</span> e <strong>não será enviado ao cliente</strong> até a data ser definida.
                  </p>
                </div>
                <div className="space-y-2.5">
                  <button onClick={() => setInlineSetDate(true)}
                    className="w-full font-bold py-3 rounded-xl text-sm transition-all hover:scale-[1.01] active:scale-[0.99]"
                    style={{ background: "linear-gradient(135deg, #e67efa 0%, #b870fc 100%)", color: "#1a0d2c", boxShadow: "0 4px 14px rgba(230,127,250,0.35)" }}>
                    Definir data agora
                  </button>
                  <button onClick={() => { setShowNoDateModal(false); handleAdminApproveForClient(); }}
                    className="w-full font-semibold py-2.5 rounded-xl text-sm border transition-colors hover:bg-slate-50"
                    style={{ borderColor: "rgba(0,0,0,0.1)", color: "#1a0d2c" }}>
                    Aprovar sem data
                  </button>
                  <button onClick={() => setShowNoDateModal(false)}
                    className="w-full text-slate-400 text-xs py-1.5 hover:text-slate-600 transition-colors">Cancelar</button>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 mb-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1a0d2c] mb-1.5">Data *</label>
                    <input type="date" value={inlineDateVal} onChange={(e) => setInlineDateVal(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] transition-shadow" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1a0d2c] mb-1.5">Horário</label>
                    <input type="time" value={inlineTimeVal} onChange={(e) => setInlineTimeVal(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] transition-shadow" />
                  </div>
                </div>
                <div className="space-y-2.5">
                  <button onClick={handleInlineSetDateAndApprove} disabled={loading || !inlineDateVal}
                    className="w-full font-bold py-3 rounded-xl text-sm disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-[0.99]"
                    style={{ background: "linear-gradient(135deg, #e67efa 0%, #b870fc 100%)", color: "#1a0d2c", boxShadow: "0 4px 14px rgba(230,127,250,0.35)" }}>
                    {loading ? "Enviando ao cliente..." : "Definir data e enviar ao cliente"}
                  </button>
                  <button onClick={() => { setInlineSetDate(false); setInlineDateVal(""); setInlineTimeVal(""); }}
                    className="w-full text-slate-400 text-xs py-1.5 hover:text-slate-600 transition-colors">Voltar</button>
                </div>
              </>
            )}
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="font-bold text-[#1a0d2c] text-lg mb-2">Excluir Conteúdo?</h2>
            <p className="text-slate-500 text-sm mb-6">Esta ação não pode ser desfeita. O conteúdo e todos os comentários serão removidos.</p>
            <div className="flex gap-2">
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 rounded-lg disabled:opacity-50">
                {deleting ? "Excluindo..." : "Excluir"}
              </button>
              <button onClick={() => setConfirmDelete(false)}
                className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminRejectModal
        open={adminRejectOpen}
        contentId={content.id}
        onClose={() => setAdminRejectOpen(false)}
        onSuccess={handleAdminRejectSuccess}
      />

      <DrivePickerModal
        open={drivePickerForIndex !== null}
        onClose={() => setDrivePickerForIndex(null)}
        onSelect={(picked) => {
          if (drivePickerForIndex !== null) {
            setMediaEntry(drivePickerForIndex, { url: picked.url, inputType: "link" });
          }
          setDrivePickerForIndex(null);
        }}
      />

      <ConnectDrivePrompt
        open={showConnectPrompt}
        onClose={() => setShowConnectPrompt(false)}
        isAdmin={isAdmin}
      />
    </div>
  );
}
