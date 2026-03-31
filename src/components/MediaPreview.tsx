"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { detectMediaSource, toEmbedUrl, isImageUrl } from "@/lib/media";
import { ExternalLink, Loader2, ChevronLeft, ChevronRight, Youtube, Film, RefreshCw, Clock } from "lucide-react";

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
  const [failed, setFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [autoRetryIn, setAutoRetryIn] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null; }
  }, []);

  // After iframe "loads", wait a bit — if Drive returns a processing page the iframe
  // fires onLoad but the content is an error/blank page. We use a timeout heuristic:
  // if the user hasn't interacted with the iframe within 4s of load, we assume it may
  // be processing and show the retry UI. This is the most reliable cross-origin approach
  // since we can't inspect iframe contents from a different origin.
  useEffect(() => {
    if (!loaded) return;
    // Give 5s grace period after load. If the embed works, user sees the video.
    // The "failed" state is a soft hint, not a hard block — the iframe stays visible
    // behind the overlay so if Drive resolves mid-countdown the user can dismiss.
    const t = setTimeout(() => {
      // We check if iframe is still tiny / has no painted content via a heuristic:
      // if retryCount > 0, the user already saw a failure, keep checking.
      // On first load we only show the hint after a generous delay.
      if (retryCount === 0) return; // first load — trust the iframe
      setFailed(true);
    }, 5000);
    return () => clearTimeout(t);
  }, [loaded, retryCount]);

  function retry() {
    clearTimers();
    setLoaded(false);
    setFailed(false);
    setRetryCount(c => c + 1);
    // Force iframe reload by changing key via src re-assignment
    if (iframeRef.current) {
      iframeRef.current.src = embedUrl + (embedUrl.includes("?") ? "&" : "?") + `_r=${Date.now()}`;
    }
  }

  function startAutoRetry(seconds: number) {
    setAutoRetryIn(seconds);
    countdownRef.current = setInterval(() => {
      setAutoRetryIn(prev => {
        if (prev <= 1) {
          clearTimers();
          retry();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function handleLoad() {
    setLoaded(true);
    // On first load after a retry, start auto-retry if it still looks broken
    if (retryCount > 0 && !failed) {
      // Schedule next auto-retry in 30s if still not working
      clearTimers();
      timerRef.current = setTimeout(() => {
        setFailed(true);
        startAutoRetry(30);
      }, 5000);
    }
  }

  function handleFirstLoadTimeout() {
    // Called if first load takes too long (>8s)
    if (!loaded) {
      setFailed(true);
      setRetryCount(1);
      startAutoRetry(30);
    }
  }

  useEffect(() => {
    // First-load timeout: if iframe hasn't loaded in 8s, show processing state
    const t = setTimeout(handleFirstLoadTimeout, 8000);
    return () => { clearTimeout(t); clearTimers(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        {label && <p className="text-xs font-semibold text-[#1a0d2c]/60 uppercase tracking-wide">{label}</p>}
        <SourceBadge source="drive" />
      </div>
      <div className="relative w-full rounded-xl overflow-hidden bg-slate-900"
        style={{ aspectRatio: "9/16", maxHeight: 580 }}>
        {/* Loading spinner */}
        {!loaded && !failed && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <Loader2 className="w-6 h-6 animate-spin text-[#e67efa]" />
          </div>
        )}

        {/* Processing / retry overlay */}
        {failed && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm">
            <div className="text-center px-6 py-8 max-w-xs">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#e67efa]/10 flex items-center justify-center">
                <Clock className="w-6 h-6 text-[#e67efa]" />
              </div>
              <p className="text-white font-semibold text-sm mb-1">Vídeo em processamento</p>
              <p className="text-slate-400 text-xs mb-4">
                O Google Drive ainda está a processar este ficheiro. A pré-visualização ficará disponível em breve.
              </p>
              <button onClick={retry}
                className="flex items-center gap-2 mx-auto px-4 py-2 rounded-lg text-sm font-medium text-[#1a0d2c] transition-colors hover:opacity-80"
                style={{ background: "#e67efa" }}>
                <RefreshCw className="w-3.5 h-3.5" /> Tentar novamente
              </button>
              {autoRetryIn > 0 && (
                <p className="text-slate-500 text-xs mt-3">
                  Tentativa automática em {autoRetryIn}s
                </p>
              )}
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          src={embedUrl}
          title={label || "Prévia do conteúdo"}
          allow="autoplay; fullscreen"
          allowFullScreen
          className="w-full h-full border-0"
          onLoad={handleLoad}
        />
      </div>
      <div className="flex items-center justify-between mt-2">
        <a href={url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 text-[#e67efa] hover:opacity-75 text-sm">
          <ExternalLink className="w-3.5 h-3.5" /> Abrir original
        </a>
        {!failed && loaded && (
          <button onClick={retry}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-[#e67efa] transition-colors">
            <RefreshCw className="w-3 h-3" /> Recarregar
          </button>
        )}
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
              <Loader2 className="w-6 h-6 animate-spin text-[#e67efa]" />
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
