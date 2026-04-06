"use client";
import { useState, useEffect, useMemo } from "react";
import {
  Plus, Loader2, Search, Building2, Phone, Mail, DollarSign, X, User,
  Trash2, MessageSquare, List, Kanban, Settings2, Check, Pencil, TrendingUp,
  ChevronUp, ChevronDown, Filter,
} from "lucide-react";
import PhoneInput from "@/components/ui/PhoneInput";
import { showToast } from "@/lib/toast";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
  DragEndEvent, DragOverEvent, DragStartEvent, DragOverlay,
  useDroppable,
} from "@dnd-kit/core";
import { useSortable, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import LoopSpinner from "@/components/LoopSpinner";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Contact {
  id: string; name: string; company: string | null; email: string | null;
  phone: string | null; notes: string | null; leadSource: string | null;
  contractValue: string | number | null;
  paidTrafficInvestment?: string | number | null;
  stage: string; sortOrder: number;
  lostReason: string | null; wonAt: string | null; convertedUserId: string | null;
  ownerId: string; owner: { id: string; name: string; avatar: string | null };
  _count: { interactions: number }; createdAt: string; updatedAt: string;
}

interface Stage { key: string; label: string; color: string; bg: string; }

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULT_STAGES: Stage[] = [
  { key: "LEAD", label: "Lead", color: "#94a3b8", bg: "#f1f5f9" },
  { key: "CONTACTO", label: "Contacto", color: "#3b82f6", bg: "#eff6ff" },
  { key: "PROPOSTA", label: "Proposta", color: "#8b5cf6", bg: "#f5f3ff" },
  { key: "NEGOCIACAO", label: "Negociação", color: "#f59e0b", bg: "#fffbeb" },
  { key: "FECHADO_GANHO", label: "Fechado ✓", color: "#22c55e", bg: "#f0fdf4" },
  { key: "FECHADO_PERDIDO", label: "Perdido", color: "#ef4444", bg: "#fef2f2" },
];

const DEFAULT_LEAD_SOURCES = ["Website", "Referral", "LinkedIn", "Instagram", "Cold Call", "Outro"];

const COLUMN_COLORS = [
  "#94a3b8", "#3b82f6", "#8b5cf6", "#f59e0b", "#22c55e", "#ef4444",
  "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#0ea5e9", "#84cc16",
];

function loadStages(): Stage[] {
  if (typeof window === "undefined") return DEFAULT_STAGES;
  try { return JSON.parse(localStorage.getItem("loop-crm-stages") || "null") || DEFAULT_STAGES; }
  catch { return DEFAULT_STAGES; }
}
function saveStages(stages: Stage[]) {
  localStorage.setItem("loop-crm-stages", JSON.stringify(stages));
}

function loadLeadSources(): string[] {
  if (typeof window === "undefined") return DEFAULT_LEAD_SOURCES;
  try { return JSON.parse(localStorage.getItem("loop-crm-lead-sources") || "null") || DEFAULT_LEAD_SOURCES; }
  catch { return DEFAULT_LEAD_SOURCES; }
}
function saveLeadSources(sources: string[]) {
  localStorage.setItem("loop-crm-lead-sources", JSON.stringify(sources));
}

function formatValue(v: string | number | null | undefined) {
  if (!v) return "";
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (isNaN(n) || n === 0) return "";
  return n.toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

function lightenColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},0.08)`;
}

// ─── Draggable Card ──────────────────────────────────────────────────────────

function SortableCard({ contact, stageColor, onOpen, onDelete }: {
  contact: Contact; stageColor: string; onOpen: (c: Contact) => void; onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: contact.id,
    data: { type: "card", stage: contact.stage },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}
      onClick={() => onOpen(contact)}
      className="bg-white rounded-xl border border-slate-100 p-3 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow group touch-none">
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-sm text-slate-800 leading-snug">{contact.name}</p>
        <button onClick={e => { e.stopPropagation(); onDelete(contact.id); }}
          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 transition-all flex-shrink-0"
          style={{ color: "#ef4444" }}>
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
      {contact.company && (
        <p className="flex items-center gap-1 text-xs text-slate-500 mb-1">
          <Building2 className="w-3 h-3" /> {contact.company}
        </p>
      )}
      <div className="flex items-center justify-between mt-2">
        {formatValue(contact.contractValue) ? (
          <span className="text-xs font-bold" style={{ color: stageColor }}>
            {formatValue(contact.contractValue)}
          </span>
        ) : <span />}
        <div className="flex items-center gap-2 text-xs text-slate-400">
          {contact._count.interactions > 0 && (
            <span className="flex items-center gap-0.5">
              <MessageSquare className="w-3 h-3" /> {contact._count.interactions}
            </span>
          )}
          {contact.leadSource && (
            <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-medium">
              {contact.leadSource}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Droppable Column ────────────────────────────────────────────────────────

function DroppableColumn({ stage, children, count }: { stage: Stage; children: React.ReactNode; count: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: `column-${stage.key}`, data: { type: "column", stageKey: stage.key } });

  return (
    <div
      ref={setNodeRef}
      className="p-2 space-y-2 flex-1 overflow-y-auto transition-colors rounded-b-xl"
      style={{
        minHeight: 80,
        background: isOver ? `${stage.color}12` : "transparent",
        outline: isOver ? `2px dashed ${stage.color}` : "none",
        outlineOffset: -2,
      }}
    >
      {children}
      {count === 0 && (
        <p className="text-center text-xs text-slate-400 py-8">Sem contactos</p>
      )}
    </div>
  );
}

// ─── Overlay Card (during drag) ──────────────────────────────────────────────

function DragOverlayCard({ contact }: { contact: Contact }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-xl w-72 rotate-2">
      <p className="font-semibold text-sm text-slate-800">{contact.name}</p>
      {contact.company && <p className="text-xs text-slate-500 mt-1">{contact.company}</p>}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function CrmPipelineClient() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<any>(null);
  const [interactionForm, setInteractionForm] = useState({ type: "NOTE", summary: "" });
  const [convertLoading, setConvertLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", company: "", email: "", phone: "", notes: "", leadSource: "", contractValue: "", paidTrafficInvestment: "" });
  const [editSaving, setEditSaving] = useState(false);

  // View & filters
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");

  // Stages & lead sources (localStorage)
  const [stages, setStages] = useState<Stage[]>(loadStages);
  const [leadSources, setLeadSources] = useState<string[]>(loadLeadSources);

  // Settings panel
  const [showSettings, setShowSettings] = useState(false);
  const [editingStage, setEditingStage] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editColor, setEditColor] = useState("");
  const [newStageName, setNewStageName] = useState("");
  const [newStageColor, setNewStageColor] = useState(COLUMN_COLORS[0]);
  const [newSource, setNewSource] = useState("");

  // Drag state
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const [form, setForm] = useState({
    name: "", company: "", email: "", phone: "", notes: "",
    leadSource: "", contractValue: "", paidTrafficInvestment: "", stage: "LEAD",
  });

  async function load() {
    const res = await fetch("/api/crm/contacts");
    const data = await res.json();
    if (Array.isArray(data)) setContacts(data);
  }

  useEffect(() => { load().finally(() => setLoading(false)); }, []);

  // ─── Create ─────────────────────────────────────────────────────────────────
  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await fetch("/api/crm/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          contractValue: form.contractValue ? parseFloat(form.contractValue) : 0,
          paidTrafficInvestment: form.paidTrafficInvestment ? parseFloat(form.paidTrafficInvestment) : 0,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const created = await res.json();
      setContacts(prev => [...prev, created]);
      setForm({ name: "", company: "", email: "", phone: "", notes: "", leadSource: "", contractValue: "", paidTrafficInvestment: "", stage: "LEAD" });
      setShowForm(false);
      showToast("Contacto criado!", "success");
    } catch (e: any) {
      showToast(e.message, "error");
    } finally { setFormLoading(false); }
  }

  // ─── Move to stage ──────────────────────────────────────────────────────────
  async function moveToStage(contactId: string, newStage: string) {
    // Optimistic update
    setContacts(prev => prev.map(c => c.id === contactId ? { ...c, stage: newStage } : c));
    if (selectedContact?.id === contactId) {
      setSelectedContact(prev => prev ? { ...prev, stage: newStage } : null);
    }
    const res = await fetch(`/api/crm/contacts/${contactId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: newStage }),
    });
    if (res.ok) {
      const updated = await res.json();
      setContacts(prev => prev.map(c => c.id === contactId ? { ...c, ...updated } : c));
    }
  }

  // ─── Drag & Drop ───────────────────────────────────────────────────────────
  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const overId = over.id as string;
    const activeContact = contacts.find(c => c.id === active.id);
    if (!activeContact) return;

    // Dropping over a column
    if (overId.startsWith("column-")) {
      const targetStage = overId.replace("column-", "");
      if (activeContact.stage !== targetStage) {
        setContacts(prev => prev.map(c => c.id === active.id ? { ...c, stage: targetStage } : c));
      }
      return;
    }

    // Dropping over another card
    const overContact = contacts.find(c => c.id === overId);
    if (overContact && activeContact.stage !== overContact.stage) {
      setContacts(prev => prev.map(c => c.id === active.id ? { ...c, stage: overContact.stage } : c));
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active } = event;
    setActiveId(null);

    const contact = contacts.find(c => c.id === active.id);
    if (!contact) return;

    // Persist stage change
    fetch(`/api/crm/contacts/${contact.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: contact.stage }),
    });
  }

  // ─── Detail ─────────────────────────────────────────────────────────────────
  async function openDetail(contact: Contact) {
    setSelectedContact(contact);
    setEditMode(false);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/crm/contacts/${contact.id}`);
      if (res.ok) setDetailData(await res.json());
    } finally { setDetailLoading(false); }
  }

  function startEdit() {
    if (!detailData) return;
    setEditForm({
      name: detailData.name || "",
      company: detailData.company || "",
      email: detailData.email || "",
      phone: detailData.phone || "",
      notes: detailData.notes || "",
      leadSource: detailData.leadSource || "",
      contractValue: detailData.contractValue?.toString() || "",
      paidTrafficInvestment: detailData.paidTrafficInvestment?.toString() || "",
    });
    setEditMode(true);
  }

  async function saveEdit() {
    if (!selectedContact) return;
    setEditSaving(true);
    try {
      const res = await fetch(`/api/crm/contacts/${selectedContact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          company: editForm.company,
          email: editForm.email,
          phone: editForm.phone,
          notes: editForm.notes,
          leadSource: editForm.leadSource,
          contractValue: editForm.contractValue ? parseFloat(editForm.contractValue) : 0,
          paidTrafficInvestment: editForm.paidTrafficInvestment ? parseFloat(editForm.paidTrafficInvestment) : 0,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setContacts(prev => prev.map(c => c.id === selectedContact.id ? { ...c, ...updated } : c));
        setSelectedContact(prev => prev ? { ...prev, name: editForm.name } : null);
        setDetailData((prev: any) => ({ ...prev, ...editForm, contractValue: editForm.contractValue || "0", paidTrafficInvestment: editForm.paidTrafficInvestment || "0" }));
        setEditMode(false);
      }
    } finally { setEditSaving(false); }
  }

  async function addInteraction() {
    if (!selectedContact || !interactionForm.summary.trim()) return;
    const res = await fetch(`/api/crm/contacts/${selectedContact.id}/interactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(interactionForm),
    });
    if (res.ok) {
      const interaction = await res.json();
      setDetailData((d: any) => ({ ...d, interactions: [interaction, ...(d?.interactions || [])] }));
      setInteractionForm({ type: "NOTE", summary: "" });
      setContacts(prev => prev.map(c =>
        c.id === selectedContact.id ? { ...c, _count: { interactions: c._count.interactions + 1 } } : c
      ));
    }
  }

  async function handleConvert() {
    if (!selectedContact) return;
    setConvertLoading(true);
    try {
      const res = await fetch(`/api/crm/contacts/${selectedContact.id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`Cliente "${data.user.name}" criado! Senha: ${data.password}`, "success");
      setContacts(prev => prev.map(c =>
        c.id === selectedContact.id ? { ...c, convertedUserId: data.user.id } : c
      ));
      setDetailData((d: any) => ({ ...d, convertedUserId: data.user.id, convertedUser: data.user }));
    } catch (e: any) {
      showToast(e.message, "error");
    } finally { setConvertLoading(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Eliminar este contacto?")) return;
    const res = await fetch(`/api/crm/contacts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setContacts(prev => prev.filter(c => c.id !== id));
      if (selectedContact?.id === id) { setSelectedContact(null); setDetailData(null); }
      showToast("Contacto eliminado.", "success");
    }
  }

  // ─── Stage management ──────────────────────────────────────────────────────
  function startEditStage(stage: Stage) {
    setEditingStage(stage.key);
    setEditLabel(stage.label);
    setEditColor(stage.color);
  }

  function saveEditStage() {
    if (!editingStage || !editLabel.trim()) return;
    const updated = stages.map(s =>
      s.key === editingStage
        ? { ...s, label: editLabel.trim(), color: editColor, bg: lightenColor(editColor) }
        : s
    );
    setStages(updated);
    saveStages(updated);
    setEditingStage(null);
  }

  function addNewStage() {
    if (!newStageName.trim()) return;
    const key = newStageName.trim().toUpperCase().replace(/\s+/g, "_").replace(/[^A-Z0-9_]/g, "");
    if (stages.some(s => s.key === key)) {
      showToast("Já existe uma coluna com essa chave.", "error");
      return;
    }
    const newStage: Stage = { key, label: newStageName.trim(), color: newStageColor, bg: lightenColor(newStageColor) };
    const updated = [...stages, newStage];
    setStages(updated);
    saveStages(updated);
    setNewStageName("");
    setNewStageColor(COLUMN_COLORS[0]);
  }

  function removeStage(key: string) {
    const hasContacts = contacts.some(c => c.stage === key);
    if (hasContacts) {
      showToast("Mova os contactos antes de remover esta coluna.", "error");
      return;
    }
    const updated = stages.filter(s => s.key !== key);
    setStages(updated);
    saveStages(updated);
  }

  function moveStage(key: string, direction: "up" | "down") {
    const idx = stages.findIndex(s => s.key === key);
    if (idx < 0) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= stages.length) return;
    const updated = [...stages];
    [updated[idx], updated[targetIdx]] = [updated[targetIdx], updated[idx]];
    setStages(updated);
    saveStages(updated);
  }

  // ─── Lead source management ────────────────────────────────────────────────
  function addLeadSource() {
    if (!newSource.trim() || leadSources.includes(newSource.trim())) return;
    const updated = [...leadSources, newSource.trim()];
    setLeadSources(updated);
    saveLeadSources(updated);
    setNewSource("");
  }

  function removeLeadSource(source: string) {
    const updated = leadSources.filter(s => s !== source);
    setLeadSources(updated);
    saveLeadSources(updated);
  }

  // ─── Filtering ─────────────────────────────────────────────────────────────
  const filtered = useMemo(() => contacts.filter(c => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) &&
      !c.company?.toLowerCase().includes(search.toLowerCase()) &&
      !c.email?.toLowerCase().includes(search.toLowerCase())) return false;
    if (stageFilter !== "ALL" && c.stage !== stageFilter) return false;
    if (sourceFilter !== "ALL" && c.leadSource !== sourceFilter) return false;
    return true;
  }), [contacts, search, stageFilter, sourceFilter]);

  const activeContact = activeId ? contacts.find(c => c.id === activeId) : null;

  const INTERACTION_ICONS: Record<string, string> = { CALL: "📞", MEETING: "📅", EMAIL: "✉️", NOTE: "📝" };
  const INTERACTION_LABELS: Record<string, string> = { CALL: "Chamada", MEETING: "Reunião", EMAIL: "Email", NOTE: "Nota" };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <LoopSpinner className="w-6 h-6 text-[#e67efa]" />
    </div>
  );

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>Pipeline de Vendas</h1>
          <p className="text-slate-500 text-sm mt-1">{contacts.length} contacto{contacts.length !== 1 ? "s" : ""} no pipeline</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Pesquisar..."
              className="pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] w-48" />
          </div>

          {/* View toggle */}
          <div className="flex rounded-xl overflow-hidden" style={{ border: "1px solid rgba(0,0,0,0.08)" }}>
            <button onClick={() => setView("kanban")}
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors"
              style={view === "kanban" ? { background: "#1a0d2c", color: "#fff" } : { background: "#fff", color: "#94a3b8" }}>
              <Kanban className="w-4 h-4" />
            </button>
            <button onClick={() => setView("list")}
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors border-l"
              style={view === "list" ? { background: "#1a0d2c", color: "#fff" } : { background: "#fff", color: "#94a3b8", borderColor: "rgba(0,0,0,0.08)" }}>
              <List className="w-4 h-4" />
            </button>
          </div>

          <button onClick={() => setShowSettings(true)}
            className="p-2 rounded-xl hover:bg-slate-100 transition-colors" style={{ border: "1px solid rgba(0,0,0,0.08)" }}
            title="Configurações do pipeline">
            <Settings2 className="w-4 h-4 text-slate-500" />
          </button>

          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
            style={{ background: "#e67efa", color: "#1a0d2c" }}>
            <Plus className="w-4 h-4" /> Novo Contacto
          </button>
        </div>
      </div>

      {/* List view filters */}
      {view === "list" && (
        <div className="flex flex-wrap gap-3 mb-4 items-center">
          <div className="flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-slate-400" />
            <select value={stageFilter} onChange={e => setStageFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-sm focus:outline-none" style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)" }}>
              <option value="ALL">Todas as etapas</option>
              {stages.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          <select value={sourceFilter} onChange={e => setSourceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-sm focus:outline-none" style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)" }}>
            <option value="ALL">Todas as origens</option>
            {leadSources.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      )}

      {/* ─── KANBAN VIEW ─── */}
      {view === "kanban" && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4">
            {stages.map(stage => {
              const stageContacts = filtered.filter(c => c.stage === stage.key);
              const stageValue = stageContacts.reduce((sum, c) => sum + Number(c.contractValue || 0), 0);
              return (
                <div key={stage.key} className="flex-shrink-0 w-72 flex flex-col rounded-xl" style={{ background: stage.bg, minHeight: 400 }}>
                  {/* Column header */}
                  <div className="p-3 border-b" style={{ borderColor: `${stage.color}20` }}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: stage.color }} />
                        <span className="font-semibold text-sm" style={{ color: stage.color }}>{stage.label}</span>
                      </div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: `${stage.color}20`, color: stage.color }}>
                        {stageContacts.length}
                      </span>
                    </div>
                    {stageValue > 0 && (
                      <p className="text-xs font-medium" style={{ color: stage.color }}>
                        {stageValue.toLocaleString("pt-PT", { style: "currency", currency: "EUR" })}
                      </p>
                    )}
                  </div>

                  {/* Droppable area with sortable cards */}
                  <SortableContext items={stageContacts.map(c => c.id)} strategy={verticalListSortingStrategy}>
                    <DroppableColumn stage={stage} count={stageContacts.length}>
                      {stageContacts.map(contact => (
                        <SortableCard
                          key={contact.id}
                          contact={contact}
                          stageColor={stage.color}
                          onOpen={openDetail}
                          onDelete={handleDelete}
                        />
                      ))}
                    </DroppableColumn>
                  </SortableContext>
                </div>
              );
            })}
          </div>

          <DragOverlay>
            {activeContact && <DragOverlayCard contact={activeContact} />}
          </DragOverlay>
        </DndContext>
      )}

      {/* ─── LIST VIEW ─── */}
      {view === "list" && (
        <div className="rounded-xl overflow-hidden" style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.06)" }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase">Nome</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase">Empresa</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase">Etapa</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase">Origem</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-500 text-xs uppercase">Valor</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-500 text-xs uppercase">Invest.</th>
                <th className="text-center px-4 py-3 font-semibold text-slate-500 text-xs uppercase w-10"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">Sem contactos</td></tr>
              ) : filtered.map(contact => {
                const stage = stages.find(s => s.key === contact.stage);
                return (
                  <tr key={contact.id}
                    onClick={() => openDetail(contact)}
                    className="border-b border-slate-50 hover:bg-slate-50 cursor-pointer transition-colors group">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{contact.name}</p>
                      {contact.email && <p className="text-xs text-slate-400">{contact.email}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{contact.company || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold"
                        style={{ background: `${stage?.color || "#94a3b8"}15`, color: stage?.color || "#94a3b8" }}>
                        {stage?.label || contact.stage}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{contact.leadSource || "—"}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">{formatValue(contact.contractValue) || "—"}</td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatValue(contact.paidTrafficInvestment) || "—"}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={e => { e.stopPropagation(); handleDelete(contact.id); }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 transition-all"
                        style={{ color: "#ef4444" }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── CREATE FORM MODAL ─── */}
      {showForm && (
        <>
          <div className="fixed inset-0 z-[400] bg-black/40 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="fixed inset-0 z-[410] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <h2 className="font-bold text-lg" style={{ color: "#1a0d2c" }}>Novo Contacto</h2>
                <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleCreate} className="p-6 space-y-4">
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Nome *" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                <input value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                  placeholder="Empresa" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="Email" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                  <PhoneInput value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} placeholder="Telefone" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select value={form.leadSource} onChange={e => setForm(f => ({ ...f, leadSource: e.target.value }))}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white">
                    <option value="">Origem do lead</option>
                    {leadSources.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input type="number" step="0.01" value={form.contractValue} onChange={e => setForm(f => ({ ...f, contractValue: e.target.value }))}
                    placeholder="Valor contrato (€)" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
                <input type="number" step="0.01" value={form.paidTrafficInvestment} onChange={e => setForm(f => ({ ...f, paidTrafficInvestment: e.target.value }))}
                  placeholder="Investimento em tráfego pago (€)"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Notas..." rows={2}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" />
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)}
                    className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">
                    Cancelar
                  </button>
                  <button type="submit" disabled={formLoading}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
                    style={{ background: "#e67efa", color: "#1a0d2c" }}>
                    {formLoading && <LoopSpinner className="w-4 h-4" />}
                    Criar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* ─── SETTINGS MODAL (columns + lead sources) ─── */}
      {showSettings && (
        <>
          <div className="fixed inset-0 z-[400] bg-black/40 backdrop-blur-sm" onClick={() => setShowSettings(false)} />
          <div className="fixed inset-0 z-[410] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <h2 className="font-bold text-lg" style={{ color: "#1a0d2c" }}>Configurações do Pipeline</h2>
                <button onClick={() => setShowSettings(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <div className="overflow-y-auto p-6 space-y-6">
                {/* ── Columns ── */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">Colunas do Pipeline</h3>
                  <div className="space-y-2">
                    {stages.map(s => (
                      <div key={s.key} className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50">
                        {editingStage === s.key ? (
                          <>
                            <div className="flex gap-1">
                              {COLUMN_COLORS.map(c => (
                                <button key={c} type="button" onClick={() => setEditColor(c)}
                                  className="w-5 h-5 rounded-full flex-shrink-0 transition-transform hover:scale-110"
                                  style={{ background: c, outline: editColor === c ? "2px solid #1a0d2c" : "none", outlineOffset: 1 }} />
                              ))}
                            </div>
                            <input value={editLabel} onChange={e => setEditLabel(e.target.value)}
                              className="flex-1 border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                              onKeyDown={e => { if (e.key === "Enter") saveEditStage(); if (e.key === "Escape") setEditingStage(null); }} />
                            <button onClick={saveEditStage} className="p-1 text-green-600 hover:bg-green-50 rounded">
                              <Check className="w-4 h-4" />
                            </button>
                            <button onClick={() => setEditingStage(null)} className="p-1 text-slate-400 hover:bg-slate-100 rounded">
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="flex flex-col -my-1">
                              <button onClick={() => moveStage(s.key, "up")}
                                disabled={stages.indexOf(s) === 0}
                                className="p-0.5 text-slate-300 hover:text-slate-600 disabled:opacity-20 disabled:cursor-not-allowed transition-colors">
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => moveStage(s.key, "down")}
                                disabled={stages.indexOf(s) === stages.length - 1}
                                className="p-0.5 text-slate-300 hover:text-slate-600 disabled:opacity-20 disabled:cursor-not-allowed transition-colors">
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className="w-4 h-4 rounded-full flex-shrink-0" style={{ background: s.color }} />
                            <span className="flex-1 text-sm text-slate-700">{s.label}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{s.key}</span>
                            <button onClick={() => startEditStage(s)} className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => removeStage(s.key)} className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <div className="flex gap-1">
                      {COLUMN_COLORS.slice(0, 6).map(c => (
                        <button key={c} type="button" onClick={() => setNewStageColor(c)}
                          className="w-4 h-4 rounded-full flex-shrink-0"
                          style={{ background: c, outline: newStageColor === c ? "2px solid #1a0d2c" : "none", outlineOffset: 1 }} />
                      ))}
                    </div>
                    <input value={newStageName} onChange={e => setNewStageName(e.target.value)}
                      placeholder="Nova coluna..."
                      className="flex-1 border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                      onKeyDown={e => { if (e.key === "Enter") addNewStage(); }} />
                    <button onClick={addNewStage} disabled={!newStageName.trim()}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
                      style={{ background: "#e67efa", color: "#1a0d2c" }}>
                      Adicionar
                    </button>
                  </div>
                </div>

                {/* ── Lead Sources ── */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">Origens de Lead</h3>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {leadSources.map(s => (
                      <span key={s} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                        {s}
                        <button onClick={() => removeLeadSource(s)} className="text-slate-400 hover:text-red-500 transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input value={newSource} onChange={e => setNewSource(e.target.value)}
                      placeholder="Nova origem..."
                      className="flex-1 border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                      onKeyDown={e => { if (e.key === "Enter") addLeadSource(); }} />
                    <button onClick={addLeadSource} disabled={!newSource.trim()}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
                      style={{ background: "#e67efa", color: "#1a0d2c" }}>
                      Adicionar
                    </button>
                  </div>
                </div>

                <button onClick={() => {
                  setStages(DEFAULT_STAGES);
                  saveStages(DEFAULT_STAGES);
                  setLeadSources(DEFAULT_LEAD_SOURCES);
                  saveLeadSources(DEFAULT_LEAD_SOURCES);
                  showToast("Configurações restauradas.", "success");
                }}
                  className="text-xs text-slate-400 hover:text-slate-600 transition-colors">
                  Restaurar predefinições
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─── DETAIL SLIDE-OVER ─── */}
      {selectedContact && (
        <>
          <div className="fixed inset-0 z-[400] bg-black/30" onClick={() => { setSelectedContact(null); setDetailData(null); }} />
          <div className="fixed right-0 top-0 bottom-0 z-[410] w-full max-w-lg bg-white shadow-2xl overflow-y-auto">
            <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="font-bold text-lg" style={{ color: "#1a0d2c" }}>{selectedContact.name}</h2>
              <div className="flex items-center gap-2">
                {!editMode && detailData && (
                  <button onClick={startEdit}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors hover:bg-slate-100"
                    style={{ color: "#e67efa" }}>
                    Editar
                  </button>
                )}
                <button onClick={() => { setSelectedContact(null); setDetailData(null); setEditMode(false); }}
                  className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center py-20">
                <LoopSpinner className="w-6 h-6 text-[#e67efa]" />
              </div>
            ) : detailData && (
              <div className="p-6 space-y-6">
                {/* Info / Edit Form */}
                {editMode ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Nome *</label>
                      <input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Empresa</label>
                      <input value={editForm.company} onChange={e => setEditForm(f => ({ ...f, company: e.target.value }))}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
                        <input value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))}
                          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Telefone</label>
                        <input value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))}
                          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Valor contrato (R$)</label>
                        <input type="number" value={editForm.contractValue} onChange={e => setEditForm(f => ({ ...f, contractValue: e.target.value }))}
                          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Invest. tráfego (R$)</label>
                        <input type="number" value={editForm.paidTrafficInvestment} onChange={e => setEditForm(f => ({ ...f, paidTrafficInvestment: e.target.value }))}
                          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Origem do lead</label>
                      <input value={editForm.leadSource} onChange={e => setEditForm(f => ({ ...f, leadSource: e.target.value }))}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Notas</label>
                      <textarea value={editForm.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} rows={3}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] resize-none" />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={saveEdit} disabled={editSaving || !editForm.name.trim()}
                        className="flex-1 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
                        style={{ background: "#e67efa" }}>
                        {editSaving ? "Guardando..." : "Guardar"}
                      </button>
                      <button onClick={() => setEditMode(false)}
                        className="px-4 py-2 rounded-lg text-sm text-slate-500 border border-slate-200 hover:bg-slate-50">
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                <div className="space-y-3">
                  {detailData.company && <p className="flex items-center gap-2 text-sm text-slate-600"><Building2 className="w-4 h-4 text-slate-400" /> {detailData.company}</p>}
                  {detailData.email && <p className="flex items-center gap-2 text-sm text-slate-600"><Mail className="w-4 h-4 text-slate-400" /> {detailData.email}</p>}
                  {detailData.phone && <p className="flex items-center gap-2 text-sm text-slate-600"><Phone className="w-4 h-4 text-slate-400" /> {detailData.phone}</p>}
                  {formatValue(detailData.contractValue) && (
                    <p className="flex items-center gap-2 text-sm font-bold text-green-600"><DollarSign className="w-4 h-4" /> {formatValue(detailData.contractValue)}</p>
                  )}
                  {formatValue(detailData.paidTrafficInvestment) && (
                    <p className="flex items-center gap-2 text-sm font-medium text-orange-600"><TrendingUp className="w-4 h-4" /> Invest. tráfego: {formatValue(detailData.paidTrafficInvestment)}</p>
                  )}
                  {detailData.leadSource && (
                    <p className="text-xs text-slate-400">Origem: <span className="font-medium text-slate-600">{detailData.leadSource}</span></p>
                  )}
                  {detailData.notes && <p className="text-sm text-slate-500 whitespace-pre-wrap">{detailData.notes}</p>}
                </div>
                )}

                {/* Stage selector */}
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-2">Etapa</label>
                  <div className="flex flex-wrap gap-2">
                    {stages.map(s => (
                      <button key={s.key}
                        onClick={() => moveToStage(selectedContact.id, s.key)}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                        style={selectedContact.stage === s.key
                          ? { background: s.color, color: "white" }
                          : { background: `${s.color}15`, color: s.color, border: `1px solid ${s.color}30` }}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Convert to client */}
                {selectedContact.stage === "FECHADO_GANHO" && !detailData.convertedUserId && detailData.email && (
                  <div className="border border-green-200 bg-green-50 rounded-xl p-4">
                    <p className="text-sm font-semibold text-green-800 mb-1">Negócio fechado!</p>
                    <p className="text-xs text-green-600 mb-3">Converte este contacto em cliente no sistema.</p>
                    <button onClick={handleConvert} disabled={convertLoading}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-green-600 text-white hover:bg-green-700 disabled:opacity-50">
                      {convertLoading ? <LoopSpinner className="w-4 h-4" /> : <User className="w-4 h-4" />}
                      Converter em Cliente
                    </button>
                  </div>
                )}
                {detailData.convertedUser && (
                  <div className="border border-green-200 bg-green-50 rounded-xl p-3 text-sm text-green-700">
                    ✓ Convertido em cliente: <span className="font-semibold">{detailData.convertedUser.name}</span>
                  </div>
                )}

                {/* Add interaction */}
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-2">Registar interação</label>
                  <div className="flex gap-2 mb-2">
                    {(["NOTE", "CALL", "MEETING", "EMAIL"] as const).map(t => (
                      <button key={t} onClick={() => setInteractionForm(f => ({ ...f, type: t }))}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                        style={interactionForm.type === t
                          ? { background: "#1a0d2c", color: "white" }
                          : { background: "#f1f5f9", color: "#64748b" }}>
                        {INTERACTION_ICONS[t]} {INTERACTION_LABELS[t]}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input value={interactionForm.summary}
                      onChange={e => setInteractionForm(f => ({ ...f, summary: e.target.value }))}
                      placeholder="Resumo da interação..."
                      className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                      onKeyDown={e => { if (e.key === "Enter") addInteraction(); }} />
                    <button onClick={addInteraction} disabled={!interactionForm.summary.trim()}
                      className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-40"
                      style={{ background: "#e67efa", color: "#1a0d2c" }}>
                      Adicionar
                    </button>
                  </div>
                </div>

                {/* Interaction timeline */}
                {detailData.interactions?.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-3">Histórico</label>
                    <div className="space-y-3">
                      {detailData.interactions.map((i: any) => (
                        <div key={i.id} className="flex gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-sm flex-shrink-0">
                            {INTERACTION_ICONS[i.type] || "📝"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-sm font-medium text-slate-700">{i.user.name}</span>
                              <span className="text-xs text-slate-400">
                                {formatDistanceToNow(new Date(i.createdAt), { addSuffix: true, locale: ptBR })}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600">{i.summary}</p>
                            {i.details && <p className="text-xs text-slate-400 mt-0.5">{i.details}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
