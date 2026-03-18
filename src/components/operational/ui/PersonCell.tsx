"use client";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";
import { Avatar } from "./Avatar";
import { COLOR } from "../constants";
import type { Person } from "../types";

interface PersonCellProps {
  value: Person | null;
  options: Person[];
  onChange?: (id: string | null) => void;
  placeholder?: string;
  size?: number;
}

export function PersonCell({ value, options, onChange, placeholder = "Atribuir", size = 26 }: PersonCellProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  function calcPos() {
    if (!buttonRef.current) return null;
    const r = buttonRef.current.getBoundingClientRect();
    return { top: r.bottom + 4, left: r.left };
  }

  function handleToggle() {
    if (!onChange) return;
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
      setSearch("");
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

  const filtered = options.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative flex items-center justify-center w-full h-full">
      <button
        ref={buttonRef}
        onClick={handleToggle}
        disabled={!onChange}
        className="flex items-center gap-1.5 px-1 rounded transition-all duration-150 hover:bg-slate-50 active:scale-95"
        style={{ cursor: onChange ? "pointer" : "default" }}
      >
        {value
          ? <Avatar name={value.name} avatar={value.avatar} size={size} />
          : <div
              className="rounded-full border-2 border-dashed flex items-center justify-center"
              style={{ width: size, height: size, borderColor: COLOR.placeholder, color: COLOR.placeholder }}
            >
              <span style={{ fontSize: 12 }}>+</span>
            </div>
        }
      </button>

      {open && pos && createPortal(
        <div
          ref={dropdownRef}
          className="liq-dropdown liq-surface"
          style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 9999, minWidth: 210 }}
        >
          <div className="p-2 border-b" style={{ borderColor: "rgba(230,233,239,0.5)" }}>
            <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg" style={{ background: "rgba(246,247,251,0.8)" }}>
              <Search className="w-3.5 h-3.5 flex-shrink-0" style={{ color: COLOR.secondaryText }} />
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Pesquisar..."
                className="bg-transparent text-sm focus:outline-none flex-1"
                style={{ color: COLOR.primaryText, fontSize: 13 }}
              />
            </div>
          </div>
          <div className="py-1 max-h-48 overflow-y-auto">
            {value && (
              <button
                onClick={() => { onChange?.(null); setOpen(false); setSearch(""); }}
                className="w-full flex items-center gap-2 px-3 py-1.5 transition-colors hover:bg-red-50 text-left"
                style={{ fontSize: 13, color: COLOR.danger }}
              >
                Remover atribuição
              </button>
            )}
            {filtered.map(p => (
              <button
                key={p.id}
                onClick={() => { onChange?.(p.id); setOpen(false); setSearch(""); }}
                className="w-full flex items-center gap-2 px-3 py-1.5 transition-colors hover:bg-slate-50"
              >
                <Avatar name={p.name} avatar={p.avatar} size={24} />
                <span style={{ fontSize: 13, color: COLOR.primaryText }}>{p.name}</span>
                {value?.id === p.id && (
                  <span className="ml-auto text-xs font-semibold" style={{ color: COLOR.blue }}>✓</span>
                )}
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="px-3 py-2 text-xs" style={{ color: COLOR.secondaryText }}>Nenhum resultado</p>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
