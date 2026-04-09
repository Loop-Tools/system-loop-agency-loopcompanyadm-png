"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { detectMediaSource } from "@/lib/media";
import { Plus, Trash2, Upload, Link2, X, HardDrive } from "lucide-react";
import { showToast } from "@/lib/toast";
import LoopSpinner from "@/components/LoopSpinner";
import DrivePickerModal from "@/components/drive/DrivePickerModal";
import ConnectDrivePrompt from "@/components/drive/ConnectDrivePrompt";

const ALL_NETWORKS = ["Instagram", "Facebook", "TikTok", "LinkedIn", "YouTube", "Twitter/X"];

interface Client { id: string; name: string; }
interface MediaEntry { url: string; label: string; inputType: "link" | "upload"; uploading?: boolean; }
interface Props { clients: Client[]; onSuccess?: () => void; }

export default function ContentForm({ clients, onSuccess }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    userId: clients[0]?.id || "", title: "", pillar: "", type: "Reels",
    networks: ["Instagram"] as string[], date: "", scheduledAt: "",
    caption: "", brief: "", notes: "", lc: "",
  });
  const [mediaEntries, setMediaEntries] = useState<MediaEntry[]>([{ url: "", label: "", inputType: "link" }]);
  const fileRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Drive picker state
  const [driveConnected, setDriveConnected] = useState<boolean | null>(null);
  const [driveCanManage, setDriveCanManage] = useState(false);
  const [drivePickerForIndex, setDrivePickerForIndex] = useState<number | null>(null);
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);

  // Check Drive connection status once on mount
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
    // Ensure the entry is in "link" mode since the Drive URL will populate it.
    setMedia(index, { inputType: "link" });
    if (driveConnected === null) return; // still loading
    if (!driveConnected) {
      setShowConnectPrompt(true);
      return;
    }
    setDrivePickerForIndex(index);
  }

  function setField(f: string, v: any) { setForm((p) => ({ ...p, [f]: v })); }
  function toggleNet(n: string) {
    setForm((p) => ({ ...p, networks: p.networks.includes(n) ? p.networks.filter((x) => x !== n) : [...p.networks, n] }));
  }
  function setMedia(i: number, patch: Partial<MediaEntry>) {
    setMediaEntries((p) => p.map((e, idx) => idx === i ? { ...e, ...patch } : e));
  }
  function addMedia() {
    const idx = mediaEntries.length;
    const lbl = { Reels: idx === 0 ? "Vídeo (Reels)" : "Capa", Carrossel: `Slide ${idx + 1}`, Foto: `Foto ${idx + 1}`, Stories: `Stories ${idx + 1}` };
    setMediaEntries((p) => [...p, { url: "", label: (lbl as any)[form.type] || `Arquivo ${idx + 1}`, inputType: "link" }]);
  }
  function removeMedia(i: number) { setMediaEntries((p) => p.filter((_, idx) => idx !== i)); }

  async function handleFileUpload(i: number, file: File) {
    setMedia(i, { uploading: true });
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMedia(i, { url: data.url, uploading: false });
    } catch (e: any) { setError(e.message); setMedia(i, { uploading: false }); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    try {
      const scheduledAt = form.date && form.scheduledAt ? new Date(`${form.date}T${form.scheduledAt}:00`).toISOString() : undefined;
      const validFiles = mediaEntries.filter((f) => f.url.trim()).map(({ url, label }) => ({ url, label }));
      const res = await fetch("/api/content", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, networks: form.networks.join(", "), scheduledAt, mediaFiles: JSON.stringify(validFiles), mediaUrl: validFiles[0]?.url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao criar");
      showToast("Conteúdo criado com sucesso!", "success");
      router.push(`/dashboard/content/${data.id}`); router.refresh(); onSuccess?.();
    } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {/* Cliente */}
      <div>
        <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Cliente *</label>
        <select value={form.userId} onChange={(e) => setField("userId", e.target.value)} required
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white">
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* Título + LC */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Título *</label>
          <input type="text" value={form.title} onChange={(e) => setField("title", e.target.value)} required
            placeholder="Ex: Reel – Dica de Fisioterapia"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1a0d2c] mb-1">
            LC <span className="text-slate-400 font-normal text-xs" title="Linha de Conteúdo — identificador interno para organizar o calendário">(Linha de Conteúdo)</span>
          </label>
          <input type="text" value={form.lc} onChange={(e) => setField("lc", e.target.value)} placeholder="001"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
      </div>

      {/* Tipo + Pilar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Tipo</label>
          <select value={form.type} onChange={(e) => setField("type", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white">
            {["Reels", "Carrossel", "Foto", "Stories", "Vídeo"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Pilar</label>
          <input type="text" value={form.pillar} onChange={(e) => setField("pillar", e.target.value)} placeholder="Ex: Fisioterapia"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
      </div>

      {/* Redes Sociais – checkboxes */}
      <div>
        <label className="block text-sm font-medium text-[#1a0d2c] mb-2">Redes Sociais *</label>
        <div className="flex flex-wrap gap-2">
          {ALL_NETWORKS.map((n) => {
            const on = form.networks.includes(n);
            return (
              <button key={n} type="button" onClick={() => toggleNet(n)}
                className="px-3 py-1.5 rounded-full text-sm font-medium border transition-colors"
                style={on ? { background: "#e67efa", borderColor: "#e67efa", color: "#1a0d2c" } : { borderColor: "#e2e8f0", color: "#64748b" }}>
                {n}
              </button>
            );
          })}
        </div>
        {form.networks.length === 0 && <p className="text-xs text-red-500 mt-1">Selecione ao menos uma rede</p>}
      </div>

      {/* Data + Horário */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Data de publicação</label>
          <input type="date" value={form.date} onChange={(e) => setField("date", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
          <p className="text-xs text-slate-400 mt-1">Pode definir depois</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Horário</label>
          <input type="time" value={form.scheduledAt} onChange={(e) => setField("scheduledAt", e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
        </div>
      </div>

      {/* Mídias */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-[#1a0d2c]">
            Mídias <span className="text-slate-400 font-normal">(Drive, YouTube, Vimeo ou upload)</span>
          </label>
          <button type="button" onClick={addMedia} className="flex items-center gap-1 text-[#e67efa] hover:opacity-75 text-sm font-medium">
            <Plus className="w-3.5 h-3.5" /> Adicionar
          </button>
        </div>
        <div className="space-y-3">
          {mediaEntries.map((entry, i) => (
            <div key={i} className="border border-slate-200 rounded-xl p-3 bg-slate-50">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <input type="text" value={entry.label} onChange={(e) => setMedia(i, { label: e.target.value })}
                  placeholder="Rótulo (Capa, Slide 1…)"
                  className="w-36 border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
                  <button type="button" onClick={() => setMedia(i, { inputType: "link", url: "" })}
                    className={`flex items-center gap-1 px-2.5 py-1.5 transition-colors ${entry.inputType === "link" ? "text-white" : "bg-white text-slate-500 hover:bg-slate-50"}`}
                    style={entry.inputType === "link" ? { background: "#1a0d2c" } : undefined}>
                    <Link2 className="w-3 h-3" /> Link
                  </button>
                  <button type="button" onClick={() => setMedia(i, { inputType: "upload", url: "" })}
                    className={`flex items-center gap-1 px-2.5 py-1.5 transition-colors ${entry.inputType === "upload" ? "text-white" : "bg-white text-slate-500 hover:bg-slate-50"}`}
                    style={entry.inputType === "upload" ? { background: "#1a0d2c" } : undefined}>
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
                  <button type="button" onClick={() => removeMedia(i)} className="ml-auto text-slate-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {entry.inputType === "link" ? (
                <input type="url" value={entry.url} onChange={(e) => setMedia(i, { url: e.target.value })}
                  placeholder="https://drive.google.com/... ou youtube.com/... ou vimeo.com/..."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              ) : (
                <div>
                  <input ref={(el) => { fileRefs.current[i] = el; }} type="file" accept="image/*,video/*" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(i, f); }} />
                  {entry.url ? (
                    <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg">
                      <span className="flex-1 truncate">{entry.url}</span>
                      <button type="button" onClick={() => setMedia(i, { url: "" })} className="text-slate-400 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => fileRefs.current[i]?.click()} disabled={entry.uploading}
                      className="w-full border-2 border-dashed border-slate-200 rounded-lg py-4 text-sm text-slate-500 hover:border-[#e67efa] hover:text-[#e67efa] transition-colors flex items-center justify-center gap-2">
                      {entry.uploading ? <><LoopSpinner className="w-4 h-4" /> Enviando...</> : <><Upload className="w-4 h-4" /> Clique para selecionar <span className="text-xs font-normal text-slate-400 ml-1">máx. 200MB</span></>}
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
      </div>

      {/* Legenda */}
      <div>
        <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Legenda / Descrição</label>
        <textarea value={form.caption} onChange={(e) => setField("caption", e.target.value)} rows={4}
          placeholder="Texto do post..." className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" />
      </div>

      {/* Briefing + Notas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Briefing Criativo</label>
          <textarea value={form.brief} onChange={(e) => setField("brief", e.target.value)} rows={3}
            placeholder="Instruções para a equipe..." className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Notas</label>
          <textarea value={form.notes} onChange={(e) => setField("notes", e.target.value)} rows={3}
            placeholder="Observações..." className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" />
        </div>
      </div>

      <button type="submit" disabled={loading || form.networks.length === 0}
        className="flex items-center gap-2 font-bold px-6 py-2.5 rounded-lg transition-opacity disabled:opacity-50"
        style={{ background: "#e67efa", color: "#1a0d2c" }}>
        {loading && <LoopSpinner className="w-4 h-4" />}
        {loading ? "Criando..." : "Criar Conteúdo"}
      </button>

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
    </form>
  );
}
