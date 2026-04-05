"use client";
import { useState } from "react";
import { Plus, Trash2, GripVertical, Check, X, Pencil } from "lucide-react";
import { COLOR, GROUP_COLORS } from "./constants";
import type { StatusConfig } from "./types";
import ConfirmModal from "@/components/ConfirmModal";
import { showToast } from "@/lib/toast";

interface Props {
  clientId: string;
  statuses: StatusConfig[];
  onStatusesChange: (statuses: StatusConfig[]) => void;
}

const PALETTE = [
  "#C4C4C4", "#FDAB3D", "#E2445C", "#e67efa", "#A25DDC",
  "#00C875", "#0086C0", "#579BFC", "#FF158A", "#BB3354",
  "#225091", "#037F4C", "#FF5AC4", "#CAB641", "#9D99FF",
];

export function StatusManagerView({ clientId, statuses, onStatusesChange }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState("");
  const [bg, setBg] = useState(PALETTE[0]);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editBg, setEditBg] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleCreate() {
    if (!label.trim() || saving) return;
    setSaving(true);
    try {
      const value = label.trim().toUpperCase().replace(/\s+/g, "_").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const res = await fetch("/api/task-statuses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, value, label: label.trim(), bg, text: isLightColor(bg) ? "#1a0d2c" : "#FFFFFF" }),
      });
      if (res.ok) {
        const created = await res.json();
        onStatusesChange([...statuses, created]);
        setLabel("");
        setBg(PALETTE[0]);
        setShowForm(false);
        showToast("Status criado com sucesso.", "success");
      } else {
        const data = await res.json();
        showToast(data.error || "Erro ao criar status", "error");
      }
    } finally { setSaving(false); }
  }

  async function handleUpdate(id: string) {
    const res = await fetch(`/api/task-statuses/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: editLabel.trim(), bg: editBg, text: isLightColor(editBg) ? "#1a0d2c" : "#FFFFFF" }),
    });
    if (res.ok) {
      const updated = await res.json();
      onStatusesChange(statuses.map(s => s.id === id ? updated : s));
      setEditId(null);
      showToast("Status atualizado.", "success");
    } else {
      showToast("Erro ao atualizar status.", "error");
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/task-statuses/${id}`, { method: "DELETE" });
    if (res.ok) {
      onStatusesChange(statuses.filter(s => s.id !== id));
      setConfirmDeleteId(null);
      showToast("Status eliminado.", "success");
    } else {
      showToast("Erro ao eliminar status.", "error");
    }
  }

  function startEdit(s: StatusConfig) {
    setEditId(s.id);
    setEditLabel(s.label);
    setEditBg(s.bg);
  }

  return (
    <div className="rounded-xl border" style={{ borderColor: COLOR.border, background: COLOR.surface }}>
      <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: COLOR.border }}>
        <div>
          <h3 className="text-sm font-semibold" style={{ color: COLOR.primaryText }}>Status das tarefas</h3>
          <p className="text-xs mt-0.5" style={{ color: COLOR.secondaryText }}>Personalize os status disponíveis para este cliente.</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setLabel(""); setBg(PALETTE[0]); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-90"
          style={{ background: COLOR.blue, color: "white" }}
        >
          <Plus className="w-3.5 h-3.5" />
          Novo status
        </button>
      </div>

      <div className="divide-y" style={{ borderColor: COLOR.border }}>
        {statuses.map(s => (
          <div key={s.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors group">
            <GripVertical className="w-4 h-4 flex-shrink-0 opacity-0 group-hover:opacity-30 cursor-grab" />

            {editId === s.id ? (
              <>
                <div className="flex items-center gap-2 flex-1">
                  <div className="flex gap-1">
                    {PALETTE.map(c => (
                      <button
                        key={c}
                        onClick={() => setEditBg(c)}
                        className="w-5 h-5 rounded-full flex-shrink-0 transition-transform hover:scale-110"
                        style={{
                          background: c,
                          outline: editBg === c ? "2px solid #323338" : "none",
                          outlineOffset: 1,
                        }}
                      />
                    ))}
                  </div>
                  <input
                    autoFocus
                    value={editLabel}
                    onChange={e => setEditLabel(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") handleUpdate(s.id); if (e.key === "Escape") setEditId(null); }}
                    className="flex-1 px-2 py-1 text-sm rounded border focus:outline-none focus:ring-1"
                    style={{ borderColor: COLOR.border, color: COLOR.primaryText }}
                  />
                </div>
                <button onClick={() => handleUpdate(s.id)} className="p-1 rounded hover:bg-green-50" style={{ color: "#00C875" }}>
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={() => setEditId(null)} className="p-1 rounded hover:bg-slate-100" style={{ color: COLOR.secondaryText }}>
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <div
                  className="rounded flex items-center justify-center text-xs font-semibold px-3 py-1"
                  style={{ background: s.bg, color: s.text, minWidth: 100 }}
                >
                  {s.label}
                </div>
                <span className="flex-1 text-xs font-mono" style={{ color: COLOR.placeholder }}>{s.value}</span>
                <button onClick={() => startEdit(s)} className="p-1 rounded hover:bg-slate-100 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: COLOR.secondaryText }}>
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => setConfirmDeleteId(s.id)} className="p-1 rounded hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: COLOR.danger }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        ))}

        {statuses.length === 0 && (
          <div className="px-5 py-8 text-center">
            <p className="text-sm" style={{ color: COLOR.secondaryText }}>Nenhum status configurado.</p>
          </div>
        )}
      </div>

      {/* New status form */}
      {showForm && (
        <div className="px-5 py-4 border-t space-y-3" style={{ borderColor: COLOR.border, background: COLOR.subtleBg }}>
          <div className="flex gap-1 flex-wrap">
            {PALETTE.map(c => (
              <button
                key={c}
                onClick={() => setBg(c)}
                className="w-6 h-6 rounded-full flex-shrink-0 transition-transform hover:scale-110"
                style={{
                  background: c,
                  outline: bg === c ? "2px solid #323338" : "none",
                  outlineOffset: 1,
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              autoFocus
              value={label}
              onChange={e => setLabel(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") handleCreate(); if (e.key === "Escape") setShowForm(false); }}
              placeholder="Nome do status..."
              className="flex-1 px-3 py-2 text-sm rounded-lg border focus:outline-none focus:ring-2"
              style={{ borderColor: COLOR.border, color: COLOR.primaryText }}
            />
            {label.trim() && (
              <div
                className="rounded px-3 py-1 text-xs font-semibold"
                style={{ background: bg, color: isLightColor(bg) ? "#1a0d2c" : "#FFFFFF" }}
              >
                {label.trim()}
              </div>
            )}
            <button
              onClick={handleCreate}
              disabled={!label.trim() || saving}
              className="px-4 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-40"
              style={{ background: COLOR.blue, color: "white" }}
            >
              Criar
            </button>
            <button onClick={() => setShowForm(false)} className="p-2 rounded hover:bg-slate-100" style={{ color: COLOR.secondaryText }}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {confirmDeleteId && (
        <ConfirmModal
          title="Eliminar status"
          message="Tem certeza? Tarefas com este status não serão afetadas, mas o status não aparecerá mais como opção."
          confirmLabel="Eliminar"
          onConfirm={() => handleDelete(confirmDeleteId)}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </div>
  );
}

function isLightColor(hex: string): boolean {
  const c = hex.replace("#", "");
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}
