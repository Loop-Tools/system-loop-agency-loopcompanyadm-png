"use client";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Calendar } from "lucide-react";
import { format, isPast, isToday, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { COLOR } from "../constants";

interface DateBadgeProps {
  value: string | null;
  onChange?: (v: string | null) => void;
  taskStatus?: string;
  readonly?: boolean;
  minDate?: string;
}

export function DateBadge({ value, onChange, taskStatus, readonly = false, minDate }: DateBadgeProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const isDone = taskStatus === "DONE" || taskStatus === "FINALIZADO";

  function calcPos() {
    if (!buttonRef.current) return null;
    const r = buttonRef.current.getBoundingClientRect();
    return { top: r.bottom + 4, left: r.left };
  }

  function handleToggle() {
    if (readonly || !onChange) return;
    if (!open) setPos(calcPos());
    setOpen(v => !v);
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

  const dateOnly = value ? value.split("T")[0] : null;
  const isOverdue = dateOnly && !isDone && isPast(parseISO(dateOnly)) && !isToday(parseISO(dateOnly));
  const color = isOverdue ? "#E2445C" : COLOR.primaryText;
  const display = dateOnly ? format(parseISO(dateOnly), "d MMM", { locale: ptBR }) : null;

  return (
    <div className="relative flex items-center justify-center w-full h-full">
      <button
        ref={buttonRef}
        onClick={handleToggle}
        disabled={readonly || !onChange}
        className="flex items-center gap-1 px-1 rounded transition-all duration-150 hover:bg-slate-50 active:scale-95"
        style={{ color, fontSize: 13, cursor: readonly ? "default" : "pointer" }}
      >
        <Calendar className="w-3.5 h-3.5 flex-shrink-0" style={{ color: isOverdue ? "#E2445C" : COLOR.secondaryText }} />
        {display
          ? <span style={{ color }}>{display}</span>
          : <span style={{ color: COLOR.placeholder, fontSize: 13 }}>—</span>
        }
      </button>

      {open && pos && createPortal(
        <div
          ref={dropdownRef}
          className="liq-dropdown liq-surface"
          style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 9999, minWidth: 210, padding: 14 }}
        >
          <input
            type="date"
            defaultValue={value ? value.split("T")[0] : ""}
            min={minDate}
            className="border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 w-full"
            style={{ borderColor: "#E6E9EF", color: "#323338" }}
            onChange={e => { onChange?.(e.target.value || null); setOpen(false); }}
            autoFocus
          />
          {value && (
            <button
              onClick={() => { onChange?.(null); setOpen(false); }}
              className="mt-2 text-xs w-full text-center transition-colors hover:opacity-70"
              style={{ color: COLOR.danger }}
            >
              Remover data
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
