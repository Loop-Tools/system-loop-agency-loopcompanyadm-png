"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Plus, ExternalLink } from "lucide-react";
import { ContentFormModal } from "../ContentFormModal";
import { ContentReviewModal } from "../ContentReviewModal";
import { COLOR } from "../constants";
import type { Task } from "../types";

const CONTENT_STATUS: Record<string, { label: string; bg: string; text: string }> = {
  PENDING:               { label: "Em análise",          bg: "#FEF3C7", text: "#92400E" },
  ADMIN_REVIEW:          { label: "Em análise",          bg: "#FEF3C7", text: "#92400E" },
  ADMIN_REVIEW_REJECTED: { label: "Em revisão interna",  bg: "#FFF7ED", text: "#9A3412" },
  CLIENT_REVIEW:         { label: "Em análise (cliente)",bg: "#EDE9FE", text: "#5B21B6" },
  CLIENT_APPROVED:       { label: "Aprovado pelo cliente",bg: "#D1FAE5", text: "#065F46" },
  CLIENT_REJECTED:       { label: "Reprovado (cliente)", bg: "#FEE2E2", text: "#991B1B" },
  APPROVED:              { label: "Aprovado",            bg: "#D1FAE5", text: "#065F46" },
  SCHEDULED:             { label: "Programado",          bg: "#DBEAFE", text: "#1E40AF" },
  PUBLISHED:             { label: "Publicado",           bg: "#EDE9FE", text: "#5B21B6" },
  REJECTED:              { label: "Reprovado",           bg: "#FEE2E2", text: "#991B1B" },
  AWAITING_DATE:         { label: "Definir data",        bg: "#FEF3C7", text: "#92400E" },
};

interface LinkedContentCellProps {
  task: Task;
  clientName: string;
  onTaskUpdate: (task: Task) => void;
  /** inline = compact row cell; panel = larger detail view */
  variant?: "inline" | "panel";
}

export function LinkedContentCell({ task, clientName, onTaskUpdate, variant = "inline" }: LinkedContentCellProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [contentStatus, setContentStatus] = useState(task.content?.status ?? null);

  const content = task.content;
  const currentStatus = contentStatus ?? content?.status ?? null;
  const status = currentStatus
    ? (CONTENT_STATUS[currentStatus] ?? { label: currentStatus, bg: COLOR.border, text: COLOR.secondaryText })
    : null;

  function handleStatusChange(newStatus: string) {
    setContentStatus(newStatus);
    onTaskUpdate({ ...task, content: task.content ? { ...task.content, status: newStatus } : null });
  }

  if (content && status) {
    if (variant === "inline") {
      return (
        <>
          <div className="flex items-center gap-1 px-1 w-full overflow-hidden">
            <button
              onClick={() => setReviewOpen(true)}
              className="flex items-center gap-1 min-w-0 flex-1 overflow-hidden text-left hover:opacity-80 transition-opacity"
              title="Rever conteúdo">
              <span className="px-1.5 py-0.5 rounded text-xs font-semibold flex-shrink-0"
                style={{ background: status.bg, color: status.text }}>
                {status.label}
              </span>
              <span className="truncate text-xs flex-1 min-w-0" style={{ color: COLOR.blue }}>
                {content.title}
              </span>
            </button>
            <a href={`/dashboard/content/${content.id}`} target="_blank" rel="noopener noreferrer"
              className="flex-shrink-0 p-0.5 hover:opacity-70" title="Abrir página completa">
              <ExternalLink className="w-3 h-3" style={{ color: COLOR.blue }} />
            </a>
          </div>

          {reviewOpen && createPortal(
            <ContentReviewModal
              contentId={content.id}
              onClose={() => setReviewOpen(false)}
              onStatusChange={handleStatusChange}
            />,
            document.body
          )}
        </>
      );
    }

    // Panel variant
    return (
      <>
        <div className="flex items-center justify-between border rounded-xl p-3" style={{ borderColor: COLOR.border }}>
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="px-2 py-1 rounded-lg text-xs font-semibold flex-shrink-0"
              style={{ background: status.bg, color: status.text }}>
              {status.label}
            </span>
            <span className="font-medium truncate" style={{ fontSize: 14, color: COLOR.primaryText }}>
              {content.title}
            </span>
          </div>
          <div className="flex items-center gap-2 ml-3 flex-shrink-0">
            <button
              onClick={() => setReviewOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-white"
              style={{ background: COLOR.blue }}>
              Rever
            </button>
            <a href={`/dashboard/content/${content.id}`} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium hover:bg-slate-50 transition-colors"
              style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {reviewOpen && createPortal(
          <ContentReviewModal
            contentId={content.id}
            onClose={() => setReviewOpen(false)}
            onStatusChange={handleStatusChange}
          />,
          document.body
        )}
      </>
    );
  }

  // No content linked yet
  if (variant === "inline") {
    return (
      <>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded transition-colors hover:bg-blue-50 w-full justify-center"
          style={{ color: COLOR.placeholder, fontSize: 12 }}
          title="Criar conteúdo">
          <Plus className="w-3.5 h-3.5" />
          <span>Criar</span>
        </button>

        {modalOpen && createPortal(
          <ContentFormModal
            taskId={task.id}
            clientId={task.clientId}
            clientName={clientName}
            onClose={() => setModalOpen(false)}
            onSuccess={updatedTask => { onTaskUpdate(updatedTask); setModalOpen(false); }}
          />,
          document.body
        )}
      </>
    );
  }

  // Panel variant — no content
  return (
    <>
      <button
        onClick={() => setModalOpen(true)}
        className="flex items-center gap-2 w-full border-2 border-dashed rounded-xl p-4 transition-colors hover:border-blue-300 hover:bg-blue-50"
        style={{ borderColor: COLOR.border }}>
        <Plus className="w-5 h-5" style={{ color: COLOR.blue }} />
        <div className="text-left">
          <p className="font-medium text-sm" style={{ color: COLOR.primaryText }}>Criar conteúdo</p>
          <p className="text-xs mt-0.5" style={{ color: COLOR.secondaryText }}>
            Abre o formulário completo — o conteúdo ficará disponível na aba Conteúdos para aprovação do cliente
          </p>
        </div>
      </button>

      {modalOpen && createPortal(
        <ContentFormModal
          taskId={task.id}
          clientId={task.clientId}
          clientName={clientName}
          onClose={() => setModalOpen(false)}
          onSuccess={updatedTask => { onTaskUpdate(updatedTask); setModalOpen(false); }}
        />,
        document.body
      )}
    </>
  );
}
