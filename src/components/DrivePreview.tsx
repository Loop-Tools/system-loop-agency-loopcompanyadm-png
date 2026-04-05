"use client";
import { useState } from "react";
import { toDriveEmbedUrl, isDriveUrl } from "@/lib/drive";
import { ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

interface MediaFile {
  url: string;
  label: string;
}

interface Props {
  url?: string;           // legacy single URL
  mediaFiles?: MediaFile[]; // new multi-file
  title?: string;
}

function SinglePreview({ url, label }: { url: string; label?: string }) {
  const [loaded, setLoaded] = useState(false);

  if (isDriveUrl(url)) {
    const embedUrl = toDriveEmbedUrl(url);
    return (
      <div className="w-full">
        {label && (
          <p className="text-xs font-semibold text-[#1a0d2c]/60 uppercase tracking-wide mb-2">{label}</p>
        )}
        <div
          className="relative w-full rounded-xl overflow-hidden bg-slate-100"
          style={{ aspectRatio: "9/16", maxHeight: "580px" }}
        >
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <LoopSpinner className="w-6 h-6 text-[#e67efa]" />
            </div>
          )}
          <iframe
            src={embedUrl}
            title={label || "Prévia do conteúdo"}
            allow="autoplay"
            className="w-full h-full border-0"
            onLoad={() => setLoaded(true)}
          />
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[#e67efa] hover:opacity-80 text-sm mt-2"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Abrir no Google Drive
        </a>
      </div>
    );
  }

  return (
    <div className="w-full">
      {label && (
        <p className="text-xs font-semibold text-[#1a0d2c]/60 uppercase tracking-wide mb-2">{label}</p>
      )}
      <img
        src={url}
        alt={label || "Mídia"}
        className="w-full rounded-xl object-contain max-h-[580px] bg-slate-100"
      />
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-[#e67efa] hover:opacity-80 text-sm mt-2"
      >
        <ExternalLink className="w-3.5 h-3.5" />
        Abrir link
      </a>
    </div>
  );
}

export default function DrivePreview({ url, mediaFiles, title }: Props) {
  const [active, setActive] = useState(0);

  // Build combined list: legacy single URL + new mediaFiles
  const files: MediaFile[] = [];
  if (mediaFiles && mediaFiles.length > 0) {
    files.push(...mediaFiles);
  } else if (url) {
    files.push({ url, label: title || "Mídia" });
  }

  if (files.length === 0) return null;

  if (files.length === 1) {
    return <SinglePreview url={files[0].url} label={files[0].label} />;
  }

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {files.map((f, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              active === i
                ? "bg-[#1a0d2c] text-[#e67efa]"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {f.label || `Arquivo ${i + 1}`}
          </button>
        ))}
      </div>

      <SinglePreview url={files[active].url} label={files[active].label} />

      {/* Prev/Next arrows */}
      <div className="flex items-center justify-between mt-3">
        <button
          onClick={() => setActive((a) => Math.max(0, a - 1))}
          disabled={active === 0}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-[#1a0d2c] disabled:opacity-30 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Anterior
        </button>
        <span className="text-xs text-slate-400">
          {active + 1} / {files.length}
        </span>
        <button
          onClick={() => setActive((a) => Math.min(files.length - 1, a + 1))}
          disabled={active === files.length - 1}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-[#1a0d2c] disabled:opacity-30 transition-colors"
        >
          Próximo <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
