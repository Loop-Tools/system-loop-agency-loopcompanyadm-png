"use client";
import { useState, useRef } from "react";
import { Paperclip, X, Loader2, FileText, FileSpreadsheet, Presentation, File, ExternalLink } from "lucide-react";
import { COLOR } from "../constants";

interface AnexoCellProps {
  value?: string | null;
  linkUrl?: string | null;
  onChange?: (url: string | null) => void;
}

function getFileIcon(url: string) {
  const lower = url.toLowerCase();
  if (lower.match(/\.(pdf)$/)) return <FileText className="w-3 h-3" style={{ color: "#E2445C" }} />;
  if (lower.match(/\.(doc|docx)$/)) return <FileText className="w-3 h-3" style={{ color: "#2B5CE6" }} />;
  if (lower.match(/\.(xls|xlsx|csv)$/)) return <FileSpreadsheet className="w-3 h-3" style={{ color: "#00C875" }} />;
  if (lower.match(/\.(ppt|pptx)$/)) return <Presentation className="w-3 h-3" style={{ color: "#FDAB3D" }} />;
  return <File className="w-3 h-3" style={{ color: COLOR.secondaryText }} />;
}

function getFileName(url: string) {
  try {
    const parts = url.split("/");
    const raw = parts[parts.length - 1];
    // Remove timestamp prefix (e.g. "1234567890-abc123.pdf" → "abc123.pdf")
    return raw.replace(/^\d+-[a-z0-9]+\./, "doc.");
  } catch {
    return "anexo";
  }
}

export function AnexoCell({ value, linkUrl, onChange }: AnexoCellProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !onChange) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (res.ok) {
        const { url } = await res.json();
        onChange(url);
      }
    } finally {
      setUploading(false);
      // Reset input so same file can be re-uploaded
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  if (value || linkUrl) {
    return (
      <div className="flex flex-col gap-0.5 px-1">
        {value && (
          <div className="flex items-center gap-1">
            <a href={value} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-100 transition-colors max-w-full"
              title={getFileName(value)}>
              {getFileIcon(value)}
              <span className="truncate" style={{ fontSize: 11, color: COLOR.blue, maxWidth: 60 }}>
                {getFileName(value)}
              </span>
            </a>
            {onChange && (
              <button onClick={() => onChange(null)}
                className="flex-shrink-0 p-0.5 rounded hover:bg-red-50 transition-colors"
                style={{ color: COLOR.danger }}>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
        {linkUrl && (
          <a href={linkUrl} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-100 transition-colors"
            title={linkUrl}>
            <ExternalLink className="w-3 h-3 flex-shrink-0" style={{ color: COLOR.blue }} />
            <span className="truncate" style={{ fontSize: 11, color: COLOR.blue, maxWidth: 60 }}>
              {(() => { try { return new URL(linkUrl).hostname; } catch { return "link"; } })()}
            </span>
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center w-full h-full">
      {uploading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: COLOR.secondaryText }} />
      ) : (
        <label className="flex items-center gap-1 px-2 py-0.5 rounded cursor-pointer hover:bg-slate-50 transition-colors"
          style={{ color: COLOR.placeholder, fontSize: 12 }}
          title="Anexar documento">
          <Paperclip className="w-3.5 h-3.5" />
          <span>—</span>
          <input ref={inputRef} type="file" className="hidden"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
            onChange={handleFile}
            disabled={!onChange} />
        </label>
      )}
    </div>
  );
}
