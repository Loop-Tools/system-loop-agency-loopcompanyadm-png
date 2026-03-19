"use client";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Search, Plus } from "lucide-react";
import { Avatar } from "./Avatar";
import { COLOR } from "../constants";
import type { Person } from "../types";

interface MultiPersonCellProps {
  value: Person[];
  options: Person[];
  onChange?: (ids: string[]) => void;
  size?: number;
}

export function MultiPersonCell({ value, options, onChange, size = 26 }: MultiPersonCellProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  // Local pending selection — updated instantly, synced to API on close
  const [pending, setPending] = useState<Person[]>(value);
  const pendingRef = useRef<Person[]>(value); // ref to avoid stale closure in close()
  const valueRef = useRef<Person[]>(value);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Keep refs in sync
  useEffect(() => { pendingRef.current = pending; }, [pending]);
  useEffect(() => { valueRef.current = value; }, [value]);

  // Keep pending in sync when value changes externally (e.g. bulk assign, polling)
  useEffect(() => {
    if (!open) setPending(value);
  }, [value, open]);

  function calcPos() {
    if (!buttonRef.current) return null;
    const r = buttonRef.current.getBoundingClientRect();
    return { top: r.bottom + 4, left: r.left };
  }

  function close() {
    setOpen(false);
    setSearch("");
    // Use refs to avoid stale closure issues
    const cur = pendingRef.current;
    const prev = valueRef.current;
    const pendingIds = cur.map(p => p.id).sort().join(",");
    const valueIds = prev.map(p => p.id).sort().join(",");
    if (pendingIds !== valueIds) {
      onChange?.(cur.map(p => p.id));
    }
  }

  function handleToggle() {
    if (!onChange) return;
    if (!open) {
      setPending(value);
      setPos(calcPos());
      setOpen(true);
    } else {
      close();
    }
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (
        buttonRef.current?.contains(e.target as Node) ||
        dropdownRef.current?.contains(e.target as Node)
      ) return;
      close();
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, pending, value]);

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

  function toggle(person: Person) {
    if (!onChange) return;
    setPending(prev => {
      const isSelected = prev.some(v => v.id === person.id);
      return isSelected ? prev.filter(v => v.id !== person.id) : [...prev, person];
    });
  }

  const filtered = options.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()));
  const OVERLAP = Math.round(size * 0.35);

  return (
    <div className="relative flex items-center justify-center w-full h-full">
      <button
        ref={buttonRef}
        onClick={handleToggle}
        disabled={!onChange}
        className="flex items-center px-1 rounded transition-all duration-150 hover:bg-slate-50 active:scale-95"
        style={{ cursor: onChange ? "pointer" : "default" }}
      >
        {pending.length === 0 ? (
          <div
            className="rounded-full border-2 border-dashed flex items-center justify-center"
            style={{ width: size, height: size, borderColor: COLOR.placeholder, color: COLOR.placeholder }}
          >
            <span style={{ fontSize: 12 }}>+</span>
          </div>
        ) : (
          <div className="flex items-center">
            {pending.slice(0, 2).map((person, i) => (
              <div
                key={person.id}
                style={{
                  marginLeft: i === 0 ? 0 : -OVERLAP,
                  zIndex: 3 - i,
                  position: "relative",
                  borderRadius: "50%",
                  border: "2px solid white",
                  flexShrink: 0,
                }}
              >
                <Avatar name={person.name} avatar={person.avatar} size={size} />
              </div>
            ))}
            {pending.length > 2 ? (
              <div
                className="rounded-full flex items-center justify-center flex-shrink-0 font-semibold"
                style={{
                  width: size,
                  height: size,
                  marginLeft: -OVERLAP,
                  background: COLOR.border,
                  color: COLOR.secondaryText,
                  fontSize: 10,
                  border: "2px solid white",
                  zIndex: 1,
                  position: "relative",
                }}
              >
                +{pending.length - 2}
              </div>
            ) : onChange && (
              <div
                className="rounded-full border-2 border-dashed flex items-center justify-center flex-shrink-0"
                style={{
                  width: size - 4,
                  height: size - 4,
                  marginLeft: -OVERLAP,
                  borderColor: COLOR.placeholder,
                  color: COLOR.placeholder,
                  background: "white",
                  zIndex: 0,
                  position: "relative",
                }}
              >
                <Plus style={{ width: 10, height: 10 }} />
              </div>
            )}
          </div>
        )}
      </button>

      {open && pos && createPortal(
        <div
          ref={dropdownRef}
          className="liq-dropdown liq-surface"
          style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 9999, minWidth: 220 }}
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
          <div className="py-1 max-h-52 overflow-y-auto">
            {filtered.map(p => {
              const isSelected = pending.some(v => v.id === p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => toggle(p)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 transition-colors hover:bg-slate-50 text-left"
                >
                  <input
                    type="checkbox"
                    readOnly
                    checked={isSelected}
                    className="rounded flex-shrink-0"
                    style={{ width: 14, height: 14, accentColor: COLOR.blue, pointerEvents: "none" }}
                  />
                  <Avatar name={p.name} avatar={p.avatar} size={24} />
                  <span style={{ fontSize: 13, color: COLOR.primaryText }}>{p.name}</span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="px-3 py-2 text-xs" style={{ color: COLOR.secondaryText }}>Nenhum resultado</p>
            )}
            {pending.length > 0 && (
              <>
                <div style={{ borderTop: `1px solid ${COLOR.border}`, margin: "4px 0" }} />
                <button
                  onClick={() => { setPending([]); onChange?.([]); setOpen(false); setSearch(""); }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 transition-colors hover:bg-red-50 text-left"
                  style={{ fontSize: 13, color: COLOR.danger }}
                >
                  Remover todos
                </button>
              </>
            )}
          </div>
          {/* Confirm button */}
          <div className="p-2 border-t" style={{ borderColor: COLOR.border }}>
            <button
              onClick={close}
              className="w-full py-1.5 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: COLOR.blue, fontSize: 13 }}
            >
              Confirmar
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
