"use client";

import { useRef, useState } from "react";
import { X, Upload, Image as ImageIcon, Loader2, Trash2, XCircle } from "lucide-react";

interface UploadedImage {
  url: string;
  name: string;
}

interface Props {
  open: boolean;
  contentId: string;
  onClose: () => void;
  /** Called after the rejection + comments have been successfully submitted */
  onSuccess: () => void;
}

/**
 * Modal for an admin/reviewer to reject a content back to the collaborator.
 * Captures a textual feedback and any number of reference images. On submit:
 *   1) uploads each image to /api/upload
 *   2) creates one content comment with the feedback text
 *   3) creates one comment per image (attached as image comments, no text)
 *   4) calls /api/content/:id/admin-review with action=reject + feedback
 */
export default function AdminRejectModal({ open, contentId, onClose, onSuccess }: Props) {
  const [feedback, setFeedback] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  function reset() {
    setFeedback("");
    setImages([]);
    setError(null);
  }

  async function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = "";
    setUploading(true);
    setError(null);
    try {
      // Upload sequentially so failures are easier to report
      for (const file of files) {
        if (!file.type.startsWith("image/")) {
          setError(`"${file.name}" não é uma imagem — pulado.`);
          continue;
        }
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || `Erro ao enviar "${file.name}"`);
        }
        const data = await res.json();
        setImages((prev) => [...prev, { url: data.url, name: file.name }]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro no upload");
    } finally {
      setUploading(false);
    }
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    if (!feedback.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      // 1) Create one comment with the feedback text (no attachment)
      const textCommentRes = await fetch(`/api/content/${contentId}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: feedback.trim() }),
      });
      if (!textCommentRes.ok) {
        throw new Error("Falha ao registar o comentário de feedback");
      }

      // 2) Create one comment per image (empty text, attachment only).
      // Comments only support a single attachment, so we spread images across
      // multiple comments to preserve all references.
      for (const img of images) {
        const imgRes = await fetch(`/api/content/${contentId}/comment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: "",
            attachmentUrl: img.url,
            attachmentType: "image",
          }),
        });
        if (!imgRes.ok) {
          throw new Error(`Falha ao anexar imagem "${img.name}"`);
        }
      }

      // 3) Finally, flip the content status and send the notification.
      const reviewRes = await fetch(`/api/content/${contentId}/admin-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", feedback: feedback.trim() }),
      });
      if (!reviewRes.ok) {
        const j = await reviewRes.json().catch(() => ({}));
        throw new Error(j.error || "Falha ao devolver ao colaborador");
      }

      onSuccess();
      reset();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao submeter");
    } finally {
      setSubmitting(false);
    }
  }

  const busy = uploading || submitting;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={() => (!busy ? onClose() : undefined)}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-800">
                Devolver ao colaborador
              </h2>
              <p className="text-xs text-slate-500">
                Escreve o que precisa de ser ajustado e anexa imagens de referência se quiseres
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body (scrollable) */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Feedback para o colaborador
            </label>
            <textarea
              autoFocus
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={10}
              placeholder="O que precisa de ser corrigido? Sê específico — diz exactamente o que mudar, onde, e porquê."
              disabled={submitting}
              className="w-full border border-slate-200 rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-y min-h-[180px]"
            />
          </div>

          {/* Images */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-slate-700">
                Imagens de referência{" "}
                <span className="text-slate-400 font-normal">(opcional)</span>
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || submitting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    A enviar…
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    Anexar imagens
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFilesSelected}
              />
            </div>

            {images.length === 0 ? (
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center">
                <ImageIcon className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p className="text-xs text-slate-400">
                  Sem imagens anexadas
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {images.map((img, i) => (
                  <div key={i} className="relative group rounded-lg overflow-hidden border border-slate-200">
                    <img src={img.url} alt={img.name} className="w-full h-32 object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      disabled={busy}
                      className="absolute top-1.5 right-1.5 p-1 rounded-md bg-white/90 hover:bg-white text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-40"
                      title="Remover"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-2 py-1">
                      <p className="text-[10px] text-white truncate">{img.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <p className="text-xs text-slate-500">
            Vai aparecer como comentário no conteúdo e notificar o colaborador.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              disabled={busy}
              className="px-4 py-2 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={!feedback.trim() || busy}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? "A devolver…" : "Confirmar devolução"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
