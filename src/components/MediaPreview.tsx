"use client";
import { useState, useRef } from "react";
import { detectMediaSource, toEmbedUrl, isImageUrl } from "@/lib/media";
import { ExternalLink, ChevronLeft, ChevronRight, Youtube, Film, RefreshCw } from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

export interface MediaFile {
  url: string;
  label: string;
}

function SourceBadge({ source }: { source: string }) {
  if (source === "youtube") return (
    <span className="flex items-center gap-1 text-xs text-red-500 font-medium">
      <Youtube className="w-3.5 h-3.5" /> YouTube
    </span>
  );
  if (source === "vimeo") return (
    <span className="flex items-center gap-1 text-xs text-sky-500 font-medium">
      <Film className="w-3.5 h-3.5" /> Vimeo
    </span>
  );
  if (source === "drive") return (
    <span className="text-xs text-[#e67efa] font-medium">Google Drive</span>
  );
  return null;
}

function DriveEmbed({ url, embedUrl, label }: { url: string; embedUrl: string; label?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [key, setKey] = useState(0);

  function reload() {
    setLoaded(false);
    setKey(k => k + 1);
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        {label && <p className="text-xs font-semibold text-[#1a0d2c]/60 uppercase tracking-wide">{label}</p>}
        <SourceBadge source="drive" />
      </div>
      <div className="relative w-full rounded-xl overflow-hidden bg-slate-900"
        style={{ aspectRatio: "9/16", maxHeight: 580 }}>
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <LoopSpinner className="w-6 h-6 text-[#e67efa]" />
          </div>
        )}
        <iframe
          key={key}
          src={embedUrl}
          title={label || "Prévia do conteúdo"}
          allow="autoplay; fullscreen"
          allowFullScreen
          className="w-full h-full border-0"
          onLoad={() => setLoaded(true)}
        />
      </div>
      <div className="flex items-center justify-between mt-2">
        <a href={url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 text-[#e67efa] hover:opacity-75 text-sm">
          <ExternalLink className="w-3.5 h-3.5" /> Abrir original
        </a>
        <button onClick={reload}
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-[#e67efa] transition-colors">
          <RefreshCw className="w-3 h-3" /> Recarregar
        </button>
      </div>
    </div>
  );
}

function SingleMedia({ url, label }: { url: string; label?: string }) {
  const [loaded, setLoaded] = useState(false);
  const source = detectMediaSource(url);

  // Image (upload or direct image url) — no zoom
  if (source === "upload" || isImageUrl(url)) {
    return (
      <div className="w-full">
        {label && <p className="text-xs font-semibold text-[#1a0d2c]/60 uppercase tracking-wide mb-2">{label}</p>}
        <div className="w-full rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center" style={{ maxHeight: 580 }}>
          {/* pointer-events-none prevents drag-zoom; user-select-none prevents text selection */}
          <img
            src={url}
            alt={label || "Mídia"}
            className="w-full h-auto object-contain select-none"
            style={{ maxHeight: 580, pointerEvents: "none", userSelect: "none" }}
            draggable={false}
          />
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 text-[#e67efa] hover:opacity-75 text-sm mt-2">
          <ExternalLink className="w-3.5 h-3.5" /> Abrir arquivo
        </a>
      </div>
    );
  }

  // Google Drive — special handling for processing videos
  if (source === "drive") {
    return <DriveEmbed url={url} embedUrl={toEmbedUrl(url)} label={label} />;
  }

  // Embeddable: YouTube, Vimeo
  if (source !== "unknown") {
    const embedUrl = toEmbedUrl(url);
    return (
      <div className="w-full">
        <div className="flex items-center justify-between mb-2">
          {label && <p className="text-xs font-semibold text-[#1a0d2c]/60 uppercase tracking-wide">{label}</p>}
          <SourceBadge source={source} />
        </div>
        <div className="relative w-full rounded-xl overflow-hidden bg-slate-900"
          style={{ aspectRatio: "16/9", maxHeight: 580 }}>
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <LoopSpinner className="w-6 h-6 text-[#e67efa]" />
            </div>
          )}
          <iframe
            src={embedUrl}
            title={label || "Prévia do conteúdo"}
            allow="autoplay; fullscreen"
            allowFullScreen
            className="w-full h-full border-0"
            onLoad={() => setLoaded(true)}
          />
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 text-[#e67efa] hover:opacity-75 text-sm mt-2">
          <ExternalLink className="w-3.5 h-3.5" /> Abrir original
        </a>
      </div>
    );
  }

  // Unknown — show as link only
  return (
    <div className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
      {label && <p className="text-xs font-semibold text-[#1a0d2c]/60 uppercase tracking-wide mb-2">{label}</p>}
      <a href={url} target="_blank" rel="noopener noreferrer"
        className="flex items-center justify-center gap-1 text-[#e67efa] hover:opacity-75 text-sm">
        <ExternalLink className="w-4 h-4" /> Abrir mídia
      </a>
    </div>
  );
}

interface Props {
  url?: string;
  mediaFiles?: MediaFile[];
  title?: string;
}

export default function MediaPreview({ url, mediaFiles, title }: Props) {
  const [active, setActive] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const files: MediaFile[] = [];
  if (mediaFiles && mediaFiles.length > 0) files.push(...mediaFiles);
  else if (url) files.push({ url, label: title || "Mídia" });

  if (files.length === 0) return null;

  if (files.length === 1) {
    return <SingleMedia url={files[0].url} label={files[0].label} />;
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) setActive((a) => Math.min(files.length - 1, a + 1)); // swipe left → next
      else setActive((a) => Math.max(0, a - 1)); // swipe right → prev
    }
    touchStartX.current = null;
  }

  return (
    <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      {/* Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {files.map((f, i) => (
          <button key={i} onClick={() => setActive(i)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              active === i ? "text-[#1a0d2c] font-bold" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
            style={active === i ? { background: "#e67efa" } : undefined}
          >
            {f.label || `Arquivo ${i + 1}`}
          </button>
        ))}
      </div>

      <SingleMedia url={files[active].url} label={files[active].label} />

      <div className="flex items-center justify-between mt-3">
        <button onClick={() => setActive((a) => Math.max(0, a - 1))} disabled={active === 0}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-[#1a0d2c] disabled:opacity-30 transition-colors">
          <ChevronLeft className="w-4 h-4" /> Anterior
        </button>
        <span className="text-xs text-slate-400">{active + 1} / {files.length}</span>
        <button onClick={() => setActive((a) => Math.min(files.length - 1, a + 1))} disabled={active === files.length - 1}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-[#1a0d2c] disabled:opacity-30 transition-colors">
          Próximo <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
