"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { FALLBACK_STATUSES } from "../constants";
import type { StatusConfig } from "../types";

interface StatusPillProps {
  status: string;
  onChange?: (s: string) => void;
  readonly?: boolean;
  size?: "sm" | "md";
  statuses?: StatusConfig[];
}

export function StatusPill({ status, onChange, readonly = false, size = "md", statuses }: StatusPillProps) {
  const list = statuses && statuses.length > 0 ? statuses : FALLBACK_STATUSES;
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; direction: "down" | "up" } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const cfg = list.find(s => s.value === status) ?? list[0];
  const height = size === "sm" ? 20 : 24;
  const fontSize = size === "sm" ? 11 : 13;

  const DROPDOWN_HEIGHT = Math.min(list.length * 32 + 8, 300);

  function calcPos() {
    if (!buttonRef.current) return null;
    const r = buttonRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const spaceAbove = r.top;

    if (spaceBelow >= DROPDOWN_HEIGHT + 8 || spaceBelow >= spaceAbove) {
      return { top: r.bottom + 4, left: Math.min(r.left, window.innerWidth - 170), direction: "down" as const };
    }
    return { top: r.top - DROPDOWN_HEIGHT - 4, left: Math.min(r.left, window.innerWidth - 170), direction: "up" as const };
  }

  function handleToggle(e: React.MouseEvent) {
    e.stopPropagation();
    if (readonly || !onChange) return;
    if (!open) setPos(calcPos());
    setOpen(v => !v);
  }

  useEffect(() => {
    if (!open) return;
    function onMouseDown(e: MouseEvent) {
      if (
        buttonRef.current?.contains(e.target as Node) ||
        dropdownRef.current?.contains(e.target as Node)
      ) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function update() { setPos(calcPos()); }
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open]);

  return (
    <div className="relative w-full">
      <button
        ref={buttonRef}
        onClick={handleToggle}
        disabled={readonly || !onChange}
        className="w-full flex items-center justify-center rounded transition-all"
        style={{
          background: cfg.bg,
          color: cfg.text,
          height,
          fontSize,
          fontWeight: 600,
          paddingLeft: 12,
          paddingRight: 12,
          cursor: readonly ? "default" : "pointer",
        }}
      >
        {cfg.label}
      </button>

      {open && pos && createPortal(
        <div
          ref={dropdownRef}
          className="liq-dropdown liq-surface py-1 min-w-[160px]"
          style={{
            position: "fixed",
            top: pos.top,
            left: pos.left,
            zIndex: 9999,
            maxHeight: 300,
            overflowY: "auto",
          }}
        >
          {list.map(s => (
            <button
              key={s.value}
              onClick={() => { onChange?.(s.value); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 transition-colors text-left"
            >
              <div className="rounded flex-shrink-0" style={{ background: s.bg, width: 12, height: 12 }} />
              <span style={{ fontSize: 13, color: "#323338", fontWeight: status === s.value ? 600 : 400 }}>
                {s.label}
              </span>
              {status === s.value && <Check className="w-3 h-3 ml-auto text-slate-400" />}
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
