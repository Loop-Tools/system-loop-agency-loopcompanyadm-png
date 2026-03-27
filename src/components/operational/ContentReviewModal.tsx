"use client";
import { useState, useEffect } from "react";
import { X, Loader2, Check, RotateCcw, CalendarClock, Calendar } from "lucide-react";
import MediaPreview from "@/components/MediaPreview";
import type { MediaFile } from "@/components/MediaPreview";
import { COLOR } from "./constants";

interface FullContent {
  id: string;
  title: string;
  status: string;
  date: string | null;
  networks: string;
  type: string | null;
  pillar: string | null;
  caption: string | null;
  mediaFiles: string;
  mediaUrl: string | null;
  brief: string | null;
  notes: string | null;
  adminFeedback: string | null;
}

interface ContentReviewModalProps {
  contentId: string;
  onClose: () => void;
  onStatusChange: (newStatus: string) => void;
}

const REVIEWABLE = ["PENDING", "ADMIN_REVIEW"];

const STATUS_INFO: Record<string, { label: string; bg: string; text: string }> = {
  PENDING:               { label: "Em análise interna",        bg: "#FEF3C7", text: "#92400E" },
  ADMIN_REVIEW:          { label: "Aguarda revisão interna",   bg: "#FEF3C7", text: "#92400E" },
  ADMIN_REVIEW_REJECTED: { label: "Devolvido ao colaborador",  bg: "#FFF7ED", text: "#9A3412" },
  CLIENT_REVIEW:         { label: "Em análise pelo cliente",   bg: "#EDE9FE", text: "#5B21B6" },
  CLIENT_APPROVED:       { label: "Aprovado pelo cliente",     bg: "#D1FAE5", text: "#065F46" },
  CLIENT_REJECTED:       { label: "Reprovado pelo cliente",    bg: "#FEE2E2", text: "#991B1B" },
  APPROVED:              { label: "Aprovado",                  bg: "#D1FAE5", text: "#065F46" },
  SCHEDULED:             { label: "Programado",                bg: "#DBEAFE", text: "#1E40AF" },
  PUBLISHED:             { label: "Publicado",                 bg: "#EDE9FE", text: "#5B21B6" },
  REJECTED:              { label: "Reprovado",                 bg: "#FEE2E2", text: "#991B1B" },
  AWAITING_DATE:         { label: "Definir data",              bg: "#FEF3C7", text: "#92400E" },
};

export function ContentReviewModal({ contentId, onClose, onStatusChange }: ContentReviewModalProps) {
  const [content, setContent] = useState<FullContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [setDateMode, setSetDateMode] = useState(false);
  const [dateVal, setDateVal] = useState("");
  const [timeVal, setTimeVal] = useState("");

  useEffect(() => {
    fetch(`/api/content/${contentId}`)
      .then(r => r.json())
      .then(setContent)
      .finally(() => setLoading(false));
  }, [contentId]);

  async function handleApprove() {
    if (!content || submitting) return;
    setSubmitting(true);
    try {
      // If PENDING, submit for internal review first
      if (content.status === "PENDING") {
        const r = await fetch(`/api/content/${contentId}/submit-for-review`, { method: "POST" });
        if (!r.ok) return;
      }
      const res = await fetch(`/api/content/${contentId}/admin-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve" }),
      });
      if (res.ok) {
        const data = await res.json();
        const newStatus = data.status || "CLIENT_REVIEW";
        setContent(c => c ? { ...c, status: newStatus } : c);
        onStatusChange(newStatus);
        setRejecting(false);
      }
    } finally { setSubmitting(false); }
  }

  async function handleSetDateAndSend() {
    if (!dateVal || submitting) return;
    setSubmitting(true);
    try {
      const scheduledAt = dateVal && timeVal
        ? new Date(`${dateVal}T${timeVal}:00`).toISOString() : undefined;
      const res = await fetch(`/api/content/${contentId}/set-date`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: new Date(`${dateVal}T00:00:00`).toISOString(), scheduledAt }),
      });
      if (res.ok) {
        setContent(c => c ? { ...c, status: "CLIENT_REVIEW", date: dateVal } : c);
        onStatusChange("CLIENT_REVIEW");
        setSetDateMode(false);
      }
    } finally { setSubmitting(false); }
  }

  async function handleReject() {
    if (!content || submitting || !feedback.trim()) return;
    setSubmitting(true);
    try {
      if (content.status === "PENDING") {
        const r = await fetch(`/api/content/${contentId}/submit-for-review`, { method: "POST" });
        if (!r.ok) return;
      }
      const res = await fetch(`/api/content/${contentId}/admin-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", feedback }),
      });
      if (res.ok) {
        setContent(c => c ? { ...c, status: "ADMIN_REVIEW_REJECTED" } : c);
        onStatusChange("ADMIN_REVIEW_REJECTED");
        setRejecting(false);
        setFeedback("");
      }
    } finally { setSubmitting(false); }
  }

  const statusInfo = content
    ? (STATUS_INFO[content.status] ?? { label: content.status, bg: COLOR.border, text: COLOR.secondaryText })
    : null;

  const canReview = content && REVIEWABLE.includes(content.status);

  let mediaFiles: MediaFile[] = [];
  if (content) {
    try { mediaFiles = JSON.parse(content.mediaFiles || "[]"); } catch {}
    if (mediaFiles.length === 0 && content.mediaUrl) {
      mediaFiles = [{ url: content.mediaUrl, label: content.title }];
    }
  }

  const networks = content?.networks
    ? content.networks.split(",").map(n => n.trim()).filter(Boolean)
    : [];

  return (
    <div
      className="fixed inset-0 z-[400] liq-backdrop flex items-start justify-center overflow-y-auto py-8 px-4"
      style={{ background: "rgba(0,0,0,0.40)" }}
      onClick={onClose}
    >
      <div
        className="liq-modal relative w-full max-w-4xl bg-white rounded-2xl overflow-hidden"
        style={{ boxShadow: "0 32px 64px rgba(0,0,0,0.16), 0 8px 24px rgba(0,0,0,0.08)" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: COLOR.border }}>
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <h2 className="font-semibold truncate" style={{ fontSize: 17, color: COLOR.primaryText }}>
              {loading ? "Carregando..." : content?.title}
            </h2>
            {statusInfo && (
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold flex-shrink-0"
                style={{ background: statusInfo.bg, color: statusInfo.text }}>
                {statusInfo.label}
              </span>
            )}
          </div>
          <button onClick={onClose} className="ml-3 p-1.5 rounded hover:bg-slate-100 flex-shrink-0">
            <X className="w-5 h-5" style={{ color: COLOR.secondaryText }} />
          </button>
        </div>

        {/* Body */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: COLOR.blue }} />
          </div>
        ) : content ? (
          <div className="flex flex-col md:flex-row">
            {/* Left: Media + Caption */}
            <div className="flex-1 p-6 min-w-0 border-r" style={{ borderColor: COLOR.border }}>
              {mediaFiles.length > 0 ? (
                <MediaPreview mediaFiles={mediaFiles} title={content.title} />
              ) : (
                <div className="flex items-center justify-center h-48 rounded-xl border border-dashed"
                  style={{ borderColor: COLOR.border }}>
                  <span style={{ color: COLOR.placeholder, fontSize: 14 }}>Sem média adicionada</span>
                </div>
              )}

              {content.caption && (
                <div className="mt-4 p-3 rounded-lg" style={{ background: COLOR.boardBg }}>
                  <p className="text-xs font-semibold uppercase tracking-wide mb-1.5"
                    style={{ color: COLOR.secondaryText }}>Legenda</p>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed"
                    style={{ color: COLOR.primaryText }}>{content.caption}</p>
                </div>
              )}
            </div>

            {/* Right: Details + Actions */}
            <div className="w-full md:w-72 flex-shrink-0 p-6 flex flex-col gap-5">
              {/* Meta info */}
              <div className="space-y-3">
                {content.date && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1"
                      style={{ color: COLOR.secondaryText }}>Data</p>
                    <p className="text-sm" style={{ color: COLOR.primaryText }}>
                      {new Date(content.date).toLocaleDateString("pt-PT", {
                        day: "2-digit", month: "long", year: "numeric",
                      })}
                    </p>
                  </div>
                )}

                {networks.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1"
                      style={{ color: COLOR.secondaryText }}>Redes</p>
                    <div className="flex flex-wrap gap-1">
                      {networks.map(n => (
                        <span key={n} className="px-2 py-0.5 rounded-full text-xs"
                          style={{ background: "#F1F5F9", color: COLOR.primaryText, border: `1px solid ${COLOR.border}` }}>
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {content.type && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1"
                      style={{ color: COLOR.secondaryText }}>Tipo</p>
                    <p className="text-sm" style={{ color: COLOR.primaryText }}>{content.type}</p>
                  </div>
                )}

                {content.pillar && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1"
                      style={{ color: COLOR.secondaryText }}>Pilar</p>
                    <p className="text-sm" style={{ color: COLOR.primaryText }}>{content.pillar}</p>
                  </div>
                )}

                {content.brief && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1"
                      style={{ color: COLOR.secondaryText }}>Brief</p>
                    <p className="text-sm whitespace-pre-wrap leading-relaxed"
                      style={{ color: COLOR.primaryText }}>{content.brief}</p>
                  </div>
                )}
              </div>

              <div className="border-t" style={{ borderColor: COLOR.border }} />

              {/* Review actions */}
              {canReview && !rejecting && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide"
                    style={{ color: COLOR.secondaryText }}>Revisão interna</p>
                  <button
                    onClick={handleApprove}
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white font-medium text-sm disabled:opacity-50 transition-opacity"
                    style={{ background: "#10b981" }}
                  >
                    {submitting
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <Check className="w-4 h-4" />}
                    Aprovar para o cliente
                  </button>
                  <button
                    onClick={() => setRejecting(true)}
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm disabled:opacity-50 transition-colors border"
                    style={{ borderColor: COLOR.danger, color: COLOR.danger }}
                  >
                    <RotateCcw className="w-4 h-4" />
                    Devolver ao colaborador
                  </button>
                </div>
              )}

              {canReview && rejecting && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide"
                    style={{ color: COLOR.secondaryText }}>Motivo da devolução</p>
                  <textarea
                    autoFocus
                    value={feedback}
                    onChange={e => setFeedback(e.target.value)}
                    placeholder="Descreve o que deve ser corrigido..."
                    rows={4}
                    className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 resize-none"
                    style={{ borderColor: COLOR.border, fontSize: 13, color: COLOR.primaryText }}
                  />
                  <button
                    onClick={handleReject}
                    disabled={submitting || !feedback.trim()}
                    className="w-full px-4 py-2.5 rounded-xl text-white font-medium text-sm disabled:opacity-50"
                    style={{ background: COLOR.danger }}
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin inline" /> : "Enviar devolução"}
                  </button>
                  <button
                    onClick={() => { setRejecting(false); setFeedback(""); }}
                    className="w-full px-4 py-2.5 rounded-xl text-sm border"
                    style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}
                  >
                    Cancelar
                  </button>
                </div>
              )}

              {/* AWAITING_DATE: define date panel */}
              {content.status === "AWAITING_DATE" && (
                <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(230,127,250,0.3)" }}>
                  <div className="px-4 py-3" style={{ background: "linear-gradient(135deg, #1a0d2c 0%, #2d1650 100%)" }}>
                    <div className="flex items-center gap-2">
                      <CalendarClock className="w-4 h-4" style={{ color: "#e67efa" }} />
                      <div>
                        <h3 className="font-bold text-xs text-white">Agendar publicação</h3>
                        <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.5)" }}>Aprovado internamente</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-white space-y-3">
                    <p className="text-xs leading-relaxed" style={{ color: COLOR.secondaryText }}>
                      Defina a data para enviar ao cliente.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold mb-1" style={{ color: COLOR.primaryText }}>Data *</label>
                        <input type="date" value={dateVal} onChange={e => setDateVal(e.target.value)}
                          className="w-full border rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                          style={{ borderColor: COLOR.border }} />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold mb-1" style={{ color: COLOR.primaryText }}>Horário</label>
                        <input type="time" value={timeVal} onChange={e => setTimeVal(e.target.value)}
                          className="w-full border rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                          style={{ borderColor: COLOR.border }} />
                      </div>
                    </div>
                    <button onClick={handleSetDateAndSend} disabled={submitting || !dateVal}
                      className="w-full flex items-center justify-center gap-2 font-bold py-2.5 rounded-xl text-sm disabled:opacity-50 transition-all"
                      style={{ background: "linear-gradient(135deg, #e67efa 0%, #b870fc 100%)", color: "#1a0d2c", boxShadow: "0 4px 14px rgba(230,127,250,0.35)" }}>
                      <Calendar className="w-3.5 h-3.5" />
                      {submitting ? "Enviando..." : "Definir e enviar ao cliente"}
                    </button>
                  </div>
                </div>
              )}

              {/* Status info for non-reviewable states */}
              {!canReview && content.status !== "AWAITING_DATE" && statusInfo && (
                <div className="rounded-xl p-4" style={{ background: statusInfo.bg }}>
                  <p className="font-semibold text-sm" style={{ color: statusInfo.text }}>{statusInfo.label}</p>
                  {content.status === "CLIENT_REVIEW" && (
                    <p className="text-xs mt-1" style={{ color: statusInfo.text }}>
                      O conteúdo está em análise pelo cliente. Após a aprovação do cliente poderá ser publicado.
                    </p>
                  )}
                  {content.status === "CLIENT_APPROVED" && (
                    <p className="text-xs mt-1" style={{ color: statusInfo.text }}>
                      O cliente aprovou — pronto para publicar.
                    </p>
                  )}
                  {content.status === "APPROVED" && (
                    <p className="text-xs mt-1" style={{ color: statusInfo.text }}>
                      Aprovado — pronto para publicar.
                    </p>
                  )}
                  {content.status === "CLIENT_REJECTED" && (
                    <p className="text-xs mt-1" style={{ color: statusInfo.text }}>
                      O cliente reprovou o conteúdo.
                    </p>
                  )}
                  {content.status === "ADMIN_REVIEW_REJECTED" && content.adminFeedback && (
                    <p className="text-xs mt-2 whitespace-pre-wrap leading-relaxed" style={{ color: statusInfo.text }}>
                      {content.adminFeedback}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-16">
            <p style={{ color: COLOR.placeholder, fontSize: 14 }}>Conteúdo não encontrado.</p>
          </div>
        )}
      </div>
    </div>
  );
}
