"use client";
import { useState, useEffect } from "react";
import { Plus, Loader2, Search, Building2, Phone, Mail, DollarSign, X, User, ChevronRight, Trash2, MessageSquare } from "lucide-react";
import { showToast } from "@/lib/toast";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Contact {
  id: string; name: string; company: string | null; email: string | null;
  phone: string | null; notes: string | null; leadSource: string | null;
  contractValue: string | number | null; stage: string; sortOrder: number;
  lostReason: string | null; wonAt: string | null; convertedUserId: string | null;
  ownerId: string; owner: { id: string; name: string; avatar: string | null };
  _count: { interactions: number }; createdAt: string; updatedAt: string;
}

const STAGES = [
  { key: "LEAD", label: "Lead", color: "#94a3b8", bg: "#f1f5f9" },
  { key: "CONTACTO", label: "Contacto", color: "#3b82f6", bg: "#eff6ff" },
  { key: "PROPOSTA", label: "Proposta", color: "#8b5cf6", bg: "#f5f3ff" },
  { key: "NEGOCIACAO", label: "Negociação", color: "#f59e0b", bg: "#fffbeb" },
  { key: "FECHADO_GANHO", label: "Fechado ✓", color: "#22c55e", bg: "#f0fdf4" },
  { key: "FECHADO_PERDIDO", label: "Perdido", color: "#ef4444", bg: "#fef2f2" },
];

const LEAD_SOURCES = ["Website", "Referral", "LinkedIn", "Instagram", "Cold Call", "Outro"];

function formatValue(v: string | number | null) {
  if (!v) return "";
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (isNaN(n) || n === 0) return "";
  return n.toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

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

  const [form, setForm] = useState({
    name: "", company: "", email: "", phone: "", notes: "",
    leadSource: "", contractValue: "", stage: "LEAD",
  });

  async function load() {
    const res = await fetch("/api/crm/contacts");
    const data = await res.json();
    if (Array.isArray(data)) setContacts(data);
  }

  useEffect(() => { load().finally(() => setLoading(false)); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await fetch("/api/crm/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, contractValue: form.contractValue ? parseFloat(form.contractValue) : 0 }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const created = await res.json();
      setContacts(prev => [...prev, created]);
      setForm({ name: "", company: "", email: "", phone: "", notes: "", leadSource: "", contractValue: "", stage: "LEAD" });
      setShowForm(false);
      showToast("Contacto criado!", "success");
    } catch (e: any) {
      showToast(e.message, "error");
    } finally { setFormLoading(false); }
  }

  async function moveToStage(contactId: string, newStage: string) {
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

  async function openDetail(contact: Contact) {
    setSelectedContact(contact);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/crm/contacts/${contact.id}`);
      if (res.ok) setDetailData(await res.json());
    } finally { setDetailLoading(false); }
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

  const filtered = contacts.filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.company?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const INTERACTION_ICONS: Record<string, string> = { CALL: "📞", MEETING: "📅", EMAIL: "✉️", NOTE: "📝" };
  const INTERACTION_LABELS: Record<string, string> = { CALL: "Chamada", MEETING: "Reunião", EMAIL: "Email", NOTE: "Nota" };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="w-6 h-6 animate-spin text-[#e67efa]" />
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
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Pesquisar..."
              className="pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] w-48" />
          </div>
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
            style={{ background: "#e67efa", color: "#1a0d2c" }}>
            <Plus className="w-4 h-4" /> Novo Contacto
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map(stage => {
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

              {/* Cards */}
              <div className="p-2 space-y-2 flex-1 overflow-y-auto">
                {stageContacts.map(contact => (
                  <div key={contact.id}
                    onClick={() => openDetail(contact)}
                    className="bg-white rounded-xl border border-slate-100 p-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow group">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="font-semibold text-sm text-slate-800 leading-snug">{contact.name}</p>
                      <button onClick={e => { e.stopPropagation(); handleDelete(contact.id); }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 transition-all"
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
                        <span className="text-xs font-bold" style={{ color: stage.color }}>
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
                ))}
                {stageContacts.length === 0 && (
                  <p className="text-center text-xs text-slate-400 py-8">Sem contactos</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create form modal */}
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
                  <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="Telefone" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select value={form.leadSource} onChange={e => setForm(f => ({ ...f, leadSource: e.target.value }))}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white">
                    <option value="">Origem do lead</option>
                    {LEAD_SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input type="number" step="0.01" value={form.contractValue} onChange={e => setForm(f => ({ ...f, contractValue: e.target.value }))}
                    placeholder="Valor (€)" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
                </div>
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
                    {formLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Criar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Detail slide-over */}
      {selectedContact && (
        <>
          <div className="fixed inset-0 z-[400] bg-black/30" onClick={() => { setSelectedContact(null); setDetailData(null); }} />
          <div className="fixed right-0 top-0 bottom-0 z-[410] w-full max-w-lg bg-white shadow-2xl overflow-y-auto">
            <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="font-bold text-lg" style={{ color: "#1a0d2c" }}>{selectedContact.name}</h2>
              <button onClick={() => { setSelectedContact(null); setDetailData(null); }}
                className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-[#e67efa]" />
              </div>
            ) : detailData && (
              <div className="p-6 space-y-6">
                {/* Info */}
                <div className="space-y-3">
                  {detailData.company && <p className="flex items-center gap-2 text-sm text-slate-600"><Building2 className="w-4 h-4 text-slate-400" /> {detailData.company}</p>}
                  {detailData.email && <p className="flex items-center gap-2 text-sm text-slate-600"><Mail className="w-4 h-4 text-slate-400" /> {detailData.email}</p>}
                  {detailData.phone && <p className="flex items-center gap-2 text-sm text-slate-600"><Phone className="w-4 h-4 text-slate-400" /> {detailData.phone}</p>}
                  {formatValue(detailData.contractValue) && (
                    <p className="flex items-center gap-2 text-sm font-bold text-green-600"><DollarSign className="w-4 h-4" /> {formatValue(detailData.contractValue)}</p>
                  )}
                  {detailData.leadSource && (
                    <p className="text-xs text-slate-400">Origem: <span className="font-medium text-slate-600">{detailData.leadSource}</span></p>
                  )}
                  {detailData.notes && <p className="text-sm text-slate-500 whitespace-pre-wrap">{detailData.notes}</p>}
                </div>

                {/* Stage selector */}
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-2">Etapa</label>
                  <div className="flex flex-wrap gap-2">
                    {STAGES.map(s => (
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
                      {convertLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <User className="w-4 h-4" />}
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
