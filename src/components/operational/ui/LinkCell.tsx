"use client";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link2, ExternalLink, X } from "lucide-react";
import { COLOR } from "../constants";

interface LinkCellProps {
  value?: string | null;
  onChange?: (url: string | null) => void;
}

export function LinkCell({ value, onChange }: LinkCellProps) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  function calcPos() {
    if (!buttonRef.current) return null;
    const r = buttonRef.current.getBoundingClientRect();
    return { top: r.bottom + 4, left: Math.max(8, r.left - 100) };
  }

  function handleOpen() {
    if (!onChange) return;
    setPos(calcPos());
    setUrl("");
    setOpen(true);
  }

  function handleSave() {
    const trimmed = url.trim();
    if (trimmed && onChange) {
      onChange(trimmed);
    }
    setOpen(false);
    setUrl("");
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (
        buttonRef.current?.contains(e.target as Node) ||
        dropdownRef.current?.contains(e.target as Node)
      ) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (value) {
    return (
      <div className="flex items-center gap-1 px-1">
        <a href={value} target="_blank" rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-100 transition-colors max-w-full truncate"
          title={value}>
          <ExternalLink className="w-3 h-3 flex-shrink-0" style={{ color: COLOR.blue }} />
          <span className="truncate" style={{ fontSize: 11, color: COLOR.blue, maxWidth: 65 }}>
            {(() => { try { return new URL(value).hostname.replace("www.", ""); } catch { return "Link"; } })()}
          </span>
        </a>
        {onChange && (
          <button onClick={e => { e.stopPropagation(); onChange(null); }}
            className="flex-shrink-0 p-0.5 rounded hover:bg-red-50 transition-colors"
            style={{ color: COLOR.danger }}>
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center w-full h-full">
      <button
        ref={buttonRef}
        onClick={e => { e.stopPropagation(); handleOpen(); }}
        disabled={!onChange}
        className="flex items-center gap-1 px-2 py-0.5 rounded transition-colors hover:bg-slate-50"
        style={{ color: COLOR.placeholder, fontSize: 12 }}
        title="Anexar link">
        <Link2 className="w-3.5 h-3.5" />
      </button>

      {open && pos && createPortal(
        <div
          ref={dropdownRef}
          className="liq-dropdown liq-surface"
          style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 9999, width: 280 }}
        >
          <div className="p-3 space-y-2">
            <p className="text-xs font-semibold" style={{ color: COLOR.primaryText }}>Anexar link</p>
            <input
              autoFocus
              type="url"
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1"
              style={{ borderColor: COLOR.border, color: COLOR.primaryText }}
              onKeyDown={e => {
                if (e.key === "Enter" && url.trim()) handleSave();
                if (e.key === "Escape") { setOpen(false); setUrl(""); }
              }}
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setOpen(false); setUrl(""); }}
                className="px-3 py-1 text-xs rounded-lg border transition-colors hover:bg-slate-50"
                style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}>
                Cancelar
              </button>
              <button onClick={handleSave}
                disabled={!url.trim()}
                className="px-3 py-1 text-xs font-semibold rounded-lg text-white disabled:opacity-40 transition-colors"
                style={{ background: COLOR.blue }}>
                Guardar
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
