"use client";
import { useState } from "react";
import { Paperclip, Link2, ExternalLink, X } from "lucide-react";
import { COLOR } from "../constants";

interface ContentCellProps {
  contentFile?: string | null;
  contentUrl?: string | null;
  onChange?: (data: { contentFile?: string | null; contentUrl?: string | null }) => void;
  onUpload?: (file: File) => Promise<string>;
}

export function ContentCell({ contentFile, contentUrl, onChange, onUpload }: ContentCellProps) {
  const [open, setOpen] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const hasContent = contentFile || contentUrl;

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !onUpload) return;
    setUploading(true);
    try {
      const url = await onUpload(file);
      onChange?.({ contentFile: url });
      setOpen(false);
    } finally { setUploading(false); }
  }

  function handleUrl() {
    if (!urlInput.trim()) return;
    onChange?.({ contentUrl: urlInput.trim() });
    setUrlInput("");
    setOpen(false);
  }

  function getLabel(url: string) {
    try { return new URL(url).hostname.replace("www.", ""); } catch { return url.slice(0, 20); }
  }

  return (
    <div className="relative flex items-center justify-center w-full h-full">
      {hasContent ? (
        <div className="flex items-center gap-1">
          {contentFile && (
            <a href={contentFile} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 px-2 py-0.5 rounded transition-colors hover:bg-slate-100"
              style={{ color: COLOR.blue, fontSize: 12 }}>
              <Paperclip className="w-3 h-3" />
              <span>Ficheiro</span>
            </a>
          )}
          {contentUrl && (
            <a href={contentUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 px-2 py-0.5 rounded transition-colors hover:bg-slate-100"
              style={{ color: COLOR.blue, fontSize: 12 }}>
              <ExternalLink className="w-3 h-3" />
              <span>{getLabel(contentUrl)}</span>
            </a>
          )}
          {onChange && (
            <button onClick={() => onChange({ contentFile: null, contentUrl: null })}
              className="p-0.5 rounded hover:bg-red-50 transition-colors"
              style={{ color: COLOR.danger }}>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      ) : (
        <button onClick={() => onChange && setOpen(v => !v)}
          disabled={!onChange}
          className="flex items-center gap-1 px-2 py-0.5 rounded transition-colors hover:bg-slate-50"
          style={{ color: COLOR.placeholder, fontSize: 12, cursor: onChange ? "pointer" : "default" }}>
          <Paperclip className="w-3 h-3" />
          <span>—</span>
        </button>
      )}

      {open && (
        <>
          <div className="fixed inset-0 z-[190]" onClick={() => setOpen(false)} />
          <div className="absolute top-full left-0 mt-1 z-[200] bg-white rounded-xl shadow-2xl border p-3 w-60"
            style={{ borderColor: "#E6E9EF" }}>
            <p className="text-xs font-semibold mb-2" style={{ color: COLOR.secondaryText }}>Adicionar conteúdo</p>

            {onUpload && (
              <label className="flex items-center gap-2 px-3 py-2 rounded-lg border-2 border-dashed cursor-pointer hover:bg-slate-50 mb-2"
                style={{ borderColor: COLOR.border }}>
                <Paperclip className="w-4 h-4" style={{ color: COLOR.secondaryText }} />
                <span style={{ fontSize: 13, color: COLOR.secondaryText }}>
                  {uploading ? "A carregar..." : "Carregar ficheiro"}
                </span>
                <input type="file" className="hidden" onChange={handleFile} disabled={uploading} />
              </label>
            )}

            <div className="flex items-center gap-1">
              <div className="flex items-center gap-1 flex-1 rounded-lg border px-2 py-1.5" style={{ borderColor: COLOR.border }}>
                <Link2 className="w-3.5 h-3.5 flex-shrink-0" style={{ color: COLOR.secondaryText }} />
                <input value={urlInput} onChange={e => setUrlInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") handleUrl(); if (e.key === "Escape") setOpen(false); }}
                  placeholder="Colar link..."
                  className="flex-1 text-xs focus:outline-none bg-transparent"
                  style={{ color: COLOR.primaryText }}
                  autoFocus />
              </div>
              <button onClick={handleUrl}
                className="px-2 py-1.5 rounded-lg text-xs font-semibold text-white flex-shrink-0"
                style={{ background: COLOR.blue }}>
                OK
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
