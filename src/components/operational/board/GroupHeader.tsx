"use client";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronRight, GripVertical, MoreHorizontal, Pencil, Trash2, Palette } from "lucide-react";
import { GROUP_COLORS, COLOR } from "../constants";
import type { TaskGroup } from "../types";

interface GroupHeaderProps {
  group: TaskGroup;
  taskCount: number;
  pendingCount: number;
  collapsed: boolean;
  selectState: "none" | "some" | "all";
  onToggle: () => void;
  onSelectAll: (checked: boolean) => void;
  onRename: (name: string) => void;
  onDelete: () => void;
  onColorChange: (color: string) => void;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
}

export function GroupHeader({
  group, taskCount, pendingCount, collapsed, selectState,
  onToggle, onSelectAll, onRename, onDelete, onColorChange, dragHandleProps,
}: GroupHeaderProps) {
  const checkboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (checkboxRef.current) {
      checkboxRef.current.indeterminate = selectState === "some";
      checkboxRef.current.checked = selectState === "all";
    }
  }, [selectState]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const [colorOpen, setColorOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameVal, setNameVal] = useState(group.name);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function openMenu() {
    if (!menuBtnRef.current) return;
    const r = menuBtnRef.current.getBoundingClientRect();
    setMenuPos({ top: r.bottom + 4, right: window.innerWidth - r.right });
    setMenuOpen(true);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuBtnRef.current?.contains(e.target as Node) || menuRef.current?.contains(e.target as Node)) return;
      setMenuOpen(false); setColorOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  useEffect(() => {
    if (renaming) inputRef.current?.select();
  }, [renaming]);

  function commitRename() {
    if (nameVal.trim() && nameVal !== group.name) onRename(nameVal.trim());
    else setNameVal(group.name);
    setRenaming(false);
  }

  return (
    <div className="flex items-center gap-2 group/header"
      style={{ height: 40, borderLeft: `4px solid ${group.color}`, paddingLeft: 12, paddingRight: 12, background: COLOR.surface, borderBottom: `1px solid ${COLOR.border}` }}>

      {/* Select all checkbox */}
      <input
        ref={checkboxRef}
        type="checkbox"
        onClick={e => e.stopPropagation()}
        onChange={e => onSelectAll(e.target.checked)}
        className="flex-shrink-0 rounded cursor-pointer"
        style={{ width: 14, height: 14, accentColor: COLOR.blue }}
      />

      {/* Drag handle */}
      <div {...dragHandleProps} className="opacity-0 group-hover/header:opacity-100 cursor-grab active:cursor-grabbing transition-opacity flex-shrink-0">
        <GripVertical className="w-4 h-4" style={{ color: COLOR.secondaryText }} />
      </div>

      {/* Collapse toggle */}
      <button onClick={onToggle} className="flex-shrink-0 p-0.5 rounded hover:bg-slate-100 transition-colors">
        {collapsed
          ? <ChevronRight className="w-4 h-4" style={{ color: group.color }} />
          : <ChevronDown className="w-4 h-4" style={{ color: group.color }} />
        }
      </button>

      {/* Group name */}
      {renaming ? (
        <input ref={inputRef} value={nameVal}
          onChange={e => setNameVal(e.target.value)}
          onBlur={commitRename}
          onKeyDown={e => { if (e.key === "Enter") commitRename(); if (e.key === "Escape") { setNameVal(group.name); setRenaming(false); } }}
          className="flex-1 font-bold bg-transparent border-b-2 focus:outline-none"
          style={{ color: group.color, fontSize: 14, borderColor: group.color }} />
      ) : (
        <span onDoubleClick={() => setRenaming(true)} className="font-bold cursor-default flex-1 truncate"
          style={{ color: group.color, fontSize: 14 }}>
          {group.name}
        </span>
      )}

      {/* Counts */}
      <span style={{ fontSize: 12, color: COLOR.secondaryText, flexShrink: 0 }}>
        {taskCount} {taskCount === 1 ? "elemento" : "elementos"}
        {pendingCount > 0 && <span className="ml-2 px-1.5 py-0.5 rounded-full text-xs" style={{ background: "#FFF3E0", color: "#E65100" }}>{pendingCount} pend.</span>}
      </span>

      {/* Three-dot menu */}
      <div className="opacity-0 group-hover/header:opacity-100 transition-opacity flex-shrink-0">
        <button ref={menuBtnRef} onClick={() => menuOpen ? (setMenuOpen(false), setColorOpen(false)) : openMenu()}
          className="p-1 rounded hover:bg-slate-100 transition-colors">
          <MoreHorizontal className="w-4 h-4" style={{ color: COLOR.secondaryText }} />
        </button>
      </div>

      {menuOpen && menuPos && createPortal(
        <div ref={menuRef} className="liq-dropdown liq-surface py-1 w-44"
          style={{ position: "fixed", top: menuPos.top, right: menuPos.right, zIndex: 9999 }}>
          <button onClick={() => { setRenaming(true); setMenuOpen(false); }}
            className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 transition-colors text-left"
            style={{ fontSize: 13, color: COLOR.primaryText }}>
            <Pencil className="w-3.5 h-3.5" /> Renomear
          </button>
          <button onClick={() => setColorOpen(v => !v)}
            className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 transition-colors text-left"
            style={{ fontSize: 13, color: COLOR.primaryText }}>
            <Palette className="w-3.5 h-3.5" /> Alterar cor
          </button>
          {colorOpen && (
            <div className="px-3 py-2 flex flex-wrap gap-1.5">
              {GROUP_COLORS.map(c => (
                <button key={c} onClick={() => { onColorChange(c); setMenuOpen(false); setColorOpen(false); }}
                  className="rounded-full border-2 transition-all hover:scale-110"
                  style={{ width: 20, height: 20, background: c, borderColor: c === group.color ? "#323338" : "transparent" }} />
              ))}
            </div>
          )}
          <div style={{ borderTop: `1px solid ${COLOR.border}`, margin: "4px 0" }} />
          <button onClick={() => { onDelete(); setMenuOpen(false); }}
            className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-red-50 transition-colors text-left"
            style={{ fontSize: 13, color: COLOR.danger }}>
            <Trash2 className="w-3.5 h-3.5" /> Eliminar grupo
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}
