"use client";
import { useState, useEffect } from "react";
import { Plus, Zap, Trash2, ToggleLeft, ToggleRight, ChevronRight, X } from "lucide-react";
import { FALLBACK_STATUSES, COLOR } from "./constants";
import type { Person, TaskGroup, StatusConfig } from "./types";
import ConfirmModal from "@/components/ConfirmModal";
import LoopSpinner from "@/components/LoopSpinner";

interface Automation {
  id: string;
  name: string;
  active: boolean;
  triggerType: string;
  triggerValue: string;
  actionType: string;
  actionValue: string;
}

interface Props {
  clientId: string;
  groups: TaskGroup[];
  statuses?: StatusConfig[];
  internalUsers: Person[];
}

const TRIGGER_TYPES = [
  { value: "STATUS_CHANGED_TO", label: "Status muda para" },
  { value: "ASSIGNED_TO", label: "Tarefa atribuída a" },
  { value: "MOVED_TO_GROUP", label: "Tarefa movida para grupo" },
];

const ACTION_TYPES = [
  { value: "MOVE_TO_GROUP", label: "Mover para grupo" },
  { value: "CHANGE_STATUS", label: "Mudar status para" },
  { value: "ASSIGN_TO", label: "Atribuir a" },
];

function triggerLabel(auto: Automation, groups: TaskGroup[], users: Person[], sl: StatusConfig[]) {
  const tType = TRIGGER_TYPES.find(t => t.value === auto.triggerType)?.label ?? auto.triggerType;
  let tVal = auto.triggerValue;
  if (auto.triggerType === "STATUS_CHANGED_TO") tVal = sl.find(s => s.value === auto.triggerValue)?.label ?? tVal;
  else if (auto.triggerType === "ASSIGNED_TO") tVal = users.find(u => u.id === auto.triggerValue)?.name ?? tVal;
  else if (auto.triggerType === "MOVED_TO_GROUP") tVal = groups.find(g => g.id === auto.triggerValue)?.name ?? tVal;
  return `${tType} "${tVal}"`;
}

function actionLabel(auto: Automation, groups: TaskGroup[], users: Person[], sl: StatusConfig[]) {
  const aType = ACTION_TYPES.find(a => a.value === auto.actionType)?.label ?? auto.actionType;
  let aVal = auto.actionValue;
  if (auto.actionType === "CHANGE_STATUS") aVal = sl.find(s => s.value === auto.actionValue)?.label ?? aVal;
  else if (auto.actionType === "MOVE_TO_GROUP") aVal = groups.find(g => g.id === auto.actionValue)?.name ?? aVal;
  else if (auto.actionType === "ASSIGN_TO") aVal = users.find(u => u.id === auto.actionValue)?.name ?? aVal;
  return `${aType} "${aVal}"`;
}

function getValueOptions(type: string, groups: TaskGroup[], users: Person[], sl: StatusConfig[]) {
  if (type === "STATUS_CHANGED_TO" || type === "CHANGE_STATUS") {
    return sl.map(s => ({ value: s.value, label: s.label }));
  }
  if (type === "ASSIGNED_TO" || type === "ASSIGN_TO") {
    return users.map(u => ({ value: u.id, label: u.name }));
  }
  if (type === "MOVED_TO_GROUP" || type === "MOVE_TO_GROUP") {
    return groups.map(g => ({ value: g.id, label: g.name }));
  }
  return [];
}

const EMPTY_FORM = { name: "", triggerType: "STATUS_CHANGED_TO", triggerValue: "", actionType: "MOVE_TO_GROUP", actionValue: "" };

export function AutomationView({ clientId, groups, statuses, internalUsers }: Props) {
  const statusList = statuses && statuses.length > 0 ? statuses : FALLBACK_STATUSES;
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/automations?clientId=${clientId}`)
      .then(r => r.json())
      .then(d => setAutomations(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, [clientId]);

  async function handleSave() {
    if (!form.triggerType || !form.triggerValue || !form.actionType || !form.actionValue) return;
    setSaving(true);
    try {
      if (editId) {
        const res = await fetch(`/api/automations/${editId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (res.ok) {
          const updated = await res.json();
          setAutomations(prev => prev.map(a => a.id === editId ? updated : a));
        }
      } else {
        const res = await fetch("/api/automations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, clientId }),
        });
        if (res.ok) {
          const created = await res.json();
          setAutomations(prev => [...prev, created]);
        }
      }
      setShowForm(false);
      setForm(EMPTY_FORM);
      setEditId(null);
    } finally { setSaving(false); }
  }

  async function toggleActive(auto: Automation) {
    const res = await fetch(`/api/automations/${auto.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !auto.active }),
    });
    if (res.ok) setAutomations(prev => prev.map(a => a.id === auto.id ? { ...a, active: !auto.active } : a));
  }

  async function handleDelete(id: string) {
    await fetch(`/api/automations/${id}`, { method: "DELETE" });
    setAutomations(prev => prev.filter(a => a.id !== id));
  }

  function openEdit(auto: Automation) {
    setForm({ name: auto.name, triggerType: auto.triggerType, triggerValue: auto.triggerValue, actionType: auto.actionType, actionValue: auto.actionValue });
    setEditId(auto.id);
    setShowForm(true);
  }

  function openNew() {
    setForm(EMPTY_FORM);
    setEditId(null);
    setShowForm(true);
  }

  const triggerValueOptions = getValueOptions(form.triggerType, groups, internalUsers, statusList);
  const actionValueOptions = getValueOptions(form.actionType, groups, internalUsers, statusList);

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: COLOR.primaryText }}>
            <Zap className="w-5 h-5" style={{ color: "#FDAB3D" }} />
            Automações
          </h2>
          <p className="text-sm mt-0.5" style={{ color: COLOR.secondaryText }}>
            Crie regras que executam ações automaticamente quando certas condições são atendidas.
          </p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90"
          style={{ background: COLOR.blue, color: "white" }}
        >
          <Plus className="w-4 h-4" /> Nova Automação
        </button>
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4" style={{ borderColor: COLOR.border }}>
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-sm" style={{ color: COLOR.primaryText }}>
              {editId ? "Editar automação" : "Nova automação"}
            </h3>
            <button onClick={() => { setShowForm(false); setEditId(null); setForm(EMPTY_FORM); }}>
              <X className="w-4 h-4" style={{ color: COLOR.secondaryText }} />
            </button>
          </div>

          {/* Name */}
          <div>
            <label className="text-xs font-semibold mb-1 block" style={{ color: COLOR.secondaryText }}>NOME (opcional)</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Ex: Mover concluídos para Finalizado"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
              style={{ borderColor: COLOR.border, fontSize: 13 }}
            />
          </div>

          {/* Trigger */}
          <div className="rounded-xl p-4 space-y-3" style={{ background: "#FFF8E1" }}>
            <p className="text-xs font-bold uppercase tracking-wide" style={{ color: "#E65100" }}>⚡ Quando...</p>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={form.triggerType}
                onChange={e => setForm(f => ({ ...f, triggerType: e.target.value, triggerValue: "" }))}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none bg-white"
                style={{ borderColor: COLOR.border }}
              >
                {TRIGGER_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <select
                value={form.triggerValue}
                onChange={e => setForm(f => ({ ...f, triggerValue: e.target.value }))}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none bg-white flex-1 min-w-[140px]"
                style={{ borderColor: form.triggerValue ? COLOR.blue : COLOR.border }}
              >
                <option value="">Selecionar...</option>
                {triggerValueOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* Arrow */}
          <div className="flex justify-center">
            <ChevronRight className="w-5 h-5 rotate-90" style={{ color: COLOR.secondaryText }} />
          </div>

          {/* Action */}
          <div className="rounded-xl p-4 space-y-3" style={{ background: "#E8F5E9" }}>
            <p className="text-xs font-bold uppercase tracking-wide" style={{ color: "#1B5E20" }}>✅ Então...</p>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={form.actionType}
                onChange={e => setForm(f => ({ ...f, actionType: e.target.value, actionValue: "" }))}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none bg-white"
                style={{ borderColor: COLOR.border }}
              >
                {ACTION_TYPES.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
              </select>
              <select
                value={form.actionValue}
                onChange={e => setForm(f => ({ ...f, actionValue: e.target.value }))}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none bg-white flex-1 min-w-[140px]"
                style={{ borderColor: form.actionValue ? "#2E7D32" : COLOR.border }}
              >
                <option value="">Selecionar...</option>
                {actionValueOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSave}
              disabled={saving || !form.triggerValue || !form.actionValue}
              className="px-5 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-40 flex items-center gap-2"
              style={{ background: COLOR.blue }}
            >
              {saving && <LoopSpinner className="w-4 h-4" />}
              {editId ? "Salvar" : "Criar automação"}
            </button>
            <button
              onClick={() => { setShowForm(false); setEditId(null); setForm(EMPTY_FORM); }}
              className="px-4 py-2 rounded-lg text-sm border"
              style={{ borderColor: COLOR.border, color: COLOR.secondaryText }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoopSpinner className="w-5 h-5" style={{ color: COLOR.blue }} />
        </div>
      ) : automations.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border" style={{ borderColor: COLOR.border }}>
          <Zap className="w-10 h-10 mx-auto mb-3" style={{ color: COLOR.placeholder }} />
          <p className="font-medium mb-1" style={{ color: COLOR.primaryText }}>Nenhuma automação criada</p>
          <p className="text-sm" style={{ color: COLOR.secondaryText }}>Crie automações para automatizar ações repetitivas.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {automations.map(auto => (
            <div
              key={auto.id}
              className="bg-white rounded-xl border p-4 flex items-center gap-4"
              style={{ borderColor: auto.active ? COLOR.border : "#E0E0E0", opacity: auto.active ? 1 : 0.6 }}
            >
              {/* Toggle */}
              <button onClick={() => toggleActive(auto)} className="flex-shrink-0" title={auto.active ? "Desativar" : "Ativar"}>
                {auto.active
                  ? <ToggleRight className="w-6 h-6" style={{ color: COLOR.blue }} />
                  : <ToggleLeft className="w-6 h-6" style={{ color: COLOR.placeholder }} />}
              </button>

              {/* Description */}
              <div className="flex-1 min-w-0">
                {auto.name && <p className="text-xs font-semibold mb-0.5" style={{ color: COLOR.secondaryText }}>{auto.name}</p>}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: "#FFF3E0", color: "#E65100" }}>
                    ⚡ {triggerLabel(auto, groups, internalUsers, statusList)}
                  </span>
                  <ChevronRight className="w-3 h-3 flex-shrink-0" style={{ color: COLOR.secondaryText }} />
                  <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: "#E8F5E9", color: "#2E7D32" }}>
                    ✅ {actionLabel(auto, groups, internalUsers, statusList)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => openEdit(auto)}
                  className="p-1.5 rounded-lg text-xs transition-colors hover:bg-slate-100"
                  style={{ color: COLOR.secondaryText, fontSize: 12 }}
                >
                  Editar
                </button>
                <button
                  onClick={() => setConfirmDeleteId(auto.id)}
                  className="p-1.5 rounded-lg transition-colors hover:bg-red-50"
                  style={{ color: COLOR.placeholder }}
                >
                  <Trash2 className="w-4 h-4 hover:text-red-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDeleteId && (
        <ConfirmModal
          title="Eliminar automação"
          message="Tem certeza que deseja eliminar esta automação?"
          confirmLabel="Eliminar"
          onConfirm={async () => { await handleDelete(confirmDeleteId); setConfirmDeleteId(null); }}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </div>
  );
}
