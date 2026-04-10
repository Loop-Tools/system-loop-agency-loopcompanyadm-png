"use client";
import { useState, useRef, useEffect } from "react";
import { X, Plus, Trash2, Upload, Link2, HardDrive } from "lucide-react";
import { detectMediaSource } from "@/lib/media";
import { COLOR } from "./constants";
import type { Task } from "./types";
import LoopSpinner from "@/components/LoopSpinner";
import DrivePickerModal from "@/components/drive/DrivePickerModal";
import ConnectDrivePrompt from "@/components/drive/ConnectDrivePrompt";

const ALL_NETWORKS = ["Instagram", "Facebook", "TikTok", "LinkedIn", "YouTube", "Twitter/X"];

interface MediaEntry { url: string; label: string; inputType: "link" | "upload"; uploading?: boolean; }

interface Props {
  taskId: string;
  clientId: string;
  clientName: string;
  onClose: () => void;
  onSuccess: (updatedTask: Task) => void;
}

export function ContentFormModal({ taskId, clientId, clientName, onClose, onSuccess }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "", pillar: "", type: "Reels",
    networks: ["Instagram"] as string[],
    date: "", scheduledAt: "",
    caption: "", brief: "", notes: "", lc: "",
  });
  const [mediaEntries, setMediaEntries] = useState<MediaEntry[]>([
    { url: "", label: "Vídeo (Reels)", inputType: "link" },
  ]);
  const fileRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Drive picker state — same pattern as ContentForm.tsx
  const [driveConnected, setDriveConnected] = useState<boolean | null>(null);
  const [driveCanManage, setDriveCanManage] = useState(false);
  const [drivePickerForIndex, setDrivePickerForIndex] = useState<number | null>(null);
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/drive/status")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (cancelled) return;
        setDriveConnected(!!data.connected);
        setDriveCanManage(!!data.canManage);
      })
      .catch(() => {
        if (!cancelled) setDriveConnected(false);
      });
    return () => { cancelled = true; };
  }, []);

  function handleDriveClick(index: number) {
    setMedia(index, { inputType: "link" });
    if (driveConnected === null) return;
    if (!driveConnected) {
      setShowConnectPrompt(true);
      return;
    }
    setDrivePickerForIndex(index);
  }

  function setField(f: string, v: any) { setForm(p => ({ ...p, [f]: v })); }

  function toggleNet(n: string) {
    setForm(p => ({
      ...p,
      networks: p.networks.includes(n) ? p.networks.filter(x => x !== n) : [...p.networks, n],
    }));
  }

  function setMedia(i: number, patch: Partial<MediaEntry>) {
    setMediaEntries(p => p.map((e, idx) => idx === i ? { ...e, ...patch } : e));
  }

  function addMedia() {
    const idx = mediaEntries.length;
    const labels: Record<string, string> = {
      Reels: idx === 0 ? "Vídeo (Reels)" : "Capa",
      Carrossel: `Slide ${idx + 1}`,
      Foto: `Foto ${idx + 1}`,
      Stories: `Stories ${idx + 1}`,
    };
    setMediaEntries(p => [...p, { url: "", label: labels[form.type] || `Arquivo ${idx + 1}`, inputType: "link" }]);
  }

  function removeMedia(i: number) { setMediaEntries(p => p.filter((_, idx) => idx !== i)); }

  async function handleFileUpload(i: number, file: File) {
    setMedia(i, { uploading: true });
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMedia(i, { url: data.url, uploading: false });
    } catch (e: any) {
      setError(e.message);
      setMedia(i, { uploading: false });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.networks.length === 0) { setError("Selecione ao menos uma rede social."); return; }
    setLoading(true);
    setError("");

    try {
      const scheduledAt = form.date && form.scheduledAt
        ? new Date(`${form.date}T${form.scheduledAt}:00`).toISOString()
        : undefined;
      const validFiles = mediaEntries.filter(f => f.url.trim()).map(({ url, label }) => ({ url, label }));

      // 1. Create the Content record
      const contentRes = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          userId: clientId,
          networks: form.networks.join(", "),
          scheduledAt,
          mediaFiles: JSON.stringify(validFiles),
          mediaUrl: validFiles[0]?.url,
        }),
      });
      const contentData = await contentRes.json();
      if (!contentRes.ok) throw new Error(contentData.error || "Erro ao criar conteúdo");

      // 2 & 3. Link content to task + submit for review in parallel
      const [taskRes] = await Promise.all([
        fetch(`/api/tasks/${taskId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentId: contentData.id }),
        }),
        fetch(`/api/content/${contentData.id}/submit-for-review`, {
          method: "POST",
        }),
      ]);
      if (!taskRes.ok) throw new Error("Erro ao vincular conteúdo à tarefa");
      const updatedTask = await taskRes.json();

      onSuccess(updatedTask);
      onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[10000] liq-backdrop" style={{ background: "rgba(0,0,0,0.35)" }} onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-[10001] flex items-start justify-center overflow-y-auto py-8 px-4">
        <div className="liq-modal relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: COLOR.border }}>
            <div>
              <h2 className="font-bold text-lg" style={{ color: COLOR.primaryText }}>Criar conteúdo</h2>
              <p className="text-sm mt-0.5" style={{ color: COLOR.secondaryText }}>Cliente: {clientName}</p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
              <X className="w-5 h-5" style={{ color: COLOR.secondaryText }} />
            </button>
          </div>

          {/* Form body */}
          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>
            )}

            {/* Título + LC */}
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>Título *</label>
                <input type="text" value={form.title} onChange={e => setField("title", e.target.value)} required
                  placeholder="Ex: Reel – Dica de Fisioterapia"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
                  style={{ borderColor: COLOR.border }} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>LC</label>
                <input type="text" value={form.lc} onChange={e => setField("lc", e.target.value)} placeholder="001"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
                  style={{ borderColor: COLOR.border }} />
              </div>
            </div>

            {/* Tipo + Pilar */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>Tipo</label>
                <select value={form.type} onChange={e => setField("type", e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 bg-white"
                  style={{ borderColor: COLOR.border }}>
                  {["Reels", "Carrossel", "Foto", "Stories", "Vídeo"].map(t => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>Pilar</label>
                <input type="text" value={form.pillar} onChange={e => setField("pillar", e.target.value)}
                  placeholder="Ex: Educativo"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
                  style={{ borderColor: COLOR.border }} />
              </div>
            </div>

            {/* Redes Sociais */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: COLOR.primaryText }}>Redes Sociais *</label>
              <div className="flex flex-wrap gap-2">
                {ALL_NETWORKS.map(n => {
                  const on = form.networks.includes(n);
                  return (
                    <button key={n} type="button" onClick={() => toggleNet(n)}
                      className="px-3 py-1.5 rounded-full text-sm font-medium border transition-colors"
                      style={on
                        ? { background: "#e67efa", borderColor: "#e67efa", color: "#1a0d2c" }
                        : { borderColor: COLOR.border, color: COLOR.secondaryText }}>
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Data + Horário */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>Data de publicação</label>
                <input type="date" value={form.date} onChange={e => setField("date", e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
                  style={{ borderColor: COLOR.border }} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>Horário</label>
                <input type="time" value={form.scheduledAt} onChange={e => setField("scheduledAt", e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
                  style={{ borderColor: COLOR.border }} />
              </div>
            </div>

            {/* Mídias */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium" style={{ color: COLOR.primaryText }}>
                  Mídias <span style={{ color: COLOR.secondaryText, fontWeight: 400 }}>(Drive, YouTube, Vimeo ou upload)</span>
                </label>
                <button type="button" onClick={addMedia}
                  className="flex items-center gap-1 text-sm font-medium" style={{ color: "#e67efa" }}>
                  <Plus className="w-3.5 h-3.5" /> Adicionar
                </button>
              </div>
              <div className="space-y-3">
                {mediaEntries.map((entry, i) => (
                  <div key={i} className="border rounded-xl p-3" style={{ borderColor: COLOR.border, background: "#F9FAFC" }}>
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <input type="text" value={entry.label} onChange={e => setMedia(i, { label: e.target.value })}
                        placeholder="Rótulo (Capa, Slide 1…)"
                        className="w-36 border rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none"
                        style={{ borderColor: COLOR.border }} />
                      <div className="flex rounded-lg border overflow-hidden text-xs" style={{ borderColor: COLOR.border }}>
                        <button type="button" onClick={() => setMedia(i, { inputType: "link", url: "" })}
                          className="flex items-center gap-1 px-2.5 py-1.5 transition-colors"
                          style={entry.inputType === "link"
                            ? { background: "#1a0d2c", color: "white" }
                            : { background: "white", color: COLOR.secondaryText }}>
                          <Link2 className="w-3 h-3" /> Link
                        </button>
                        <button type="button" onClick={() => setMedia(i, { inputType: "upload", url: "" })}
                          className="flex items-center gap-1 px-2.5 py-1.5 transition-colors"
                          style={entry.inputType === "upload"
                            ? { background: "#1a0d2c", color: "white" }
                            : { background: "white", color: COLOR.secondaryText }}>
                          <Upload className="w-3 h-3" /> Upload
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDriveClick(i)}
                        disabled={driveConnected === null}
                        title="Escolher do Google Drive"
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 transition-colors disabled:opacity-50"
                      >
                        <HardDrive className="w-3 h-3" /> Adicionar do Drive
                      </button>
                      {mediaEntries.length > 1 && (
                        <button type="button" onClick={() => removeMedia(i)} className="ml-auto" style={{ color: COLOR.danger }}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {entry.inputType === "link" ? (
                      <input type="url" value={entry.url} onChange={e => setMedia(i, { url: e.target.value })}
                        placeholder="https://drive.google.com/... ou youtube.com/..."
                        className="w-full border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none"
                        style={{ borderColor: COLOR.border }} />
                    ) : (
                      <div>
                        <input ref={el => { fileRefs.current[i] = el; }} type="file" accept="image/*,video/*" className="hidden"
                          onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(i, f); }} />
                        {entry.url ? (
                          <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg">
                            <span className="flex-1 truncate">{entry.url}</span>
                            <button type="button" onClick={() => setMedia(i, { url: "" })} style={{ color: COLOR.secondaryText }}>
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => fileRefs.current[i]?.click()} disabled={entry.uploading}
                            className="w-full border-2 border-dashed rounded-lg py-4 text-sm flex items-center justify-center gap-2 transition-colors"
                            style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}>
                            {entry.uploading
                              ? <><LoopSpinner className="w-4 h-4" /> Enviando...</>
                              : <><Upload className="w-4 h-4" /> Clique para selecionar</>
                            }
                          </button>
                        )}
                      </div>
                    )}
                    {entry.url && entry.inputType === "link" && (
                      <p className="text-xs mt-1" style={{ color: COLOR.secondaryText }}>
                        Fonte: <span className="font-medium" style={{ color: COLOR.primaryText }}>{detectMediaSource(entry.url)}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Legenda */}
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>Legenda / Descrição</label>
              <textarea value={form.caption} onChange={e => setField("caption", e.target.value)} rows={3}
                placeholder="Texto do post..."
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
                style={{ borderColor: COLOR.border }} />
            </div>

            {/* Briefing + Notas */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>Briefing Criativo</label>
                <textarea value={form.brief} onChange={e => setField("brief", e.target.value)} rows={3}
                  placeholder="Instruções para a equipe..."
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
                  style={{ borderColor: COLOR.border }} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: COLOR.primaryText }}>Notas</label>
                <textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={3}
                  placeholder="Observações..."
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
                  style={{ borderColor: COLOR.border }} />
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t" style={{ borderColor: COLOR.border }}>
              <button type="button" onClick={onClose}
                className="px-4 py-2 rounded-lg border text-sm"
                style={{ borderColor: COLOR.border, color: COLOR.primaryText }}>
                Cancelar
              </button>
              <button type="submit" disabled={loading || form.networks.length === 0}
                className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {loading && <LoopSpinner className="w-4 h-4" />}
                {loading ? "Criando..." : "Criar e vincular"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <DrivePickerModal
        open={drivePickerForIndex !== null}
        onClose={() => setDrivePickerForIndex(null)}
        onSelect={(picked) => {
          if (drivePickerForIndex !== null) {
            setMedia(drivePickerForIndex, { url: picked.url, inputType: "link" });
          }
          setDrivePickerForIndex(null);
        }}
      />

      <ConnectDrivePrompt
        open={showConnectPrompt}
        onClose={() => setShowConnectPrompt(false)}
        isAdmin={driveCanManage}
      />
    </>
  );
}
