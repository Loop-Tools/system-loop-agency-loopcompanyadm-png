"use client";
import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Search, Users, FileText, Building2, Crown, X, Loader2,
  ExternalLink, Trash2, Save, ChevronDown,
} from "lucide-react";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
  planExpiresAt: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  maxUsers: number;
  maxContents: number;
  maxStorageMb: number;
  createdAt: string;
  _count: { users: number; contents: number };
  users: { name: string; email: string }[];
}

const PLAN_BADGE: Record<string, { bg: string; color: string; label: string }> = {
  TRIAL: { bg: "rgba(245,158,11,0.12)", color: "#92400e", label: "Trial" },
  STARTER: { bg: "rgba(59,130,246,0.12)", color: "#1e3a8a", label: "Starter" },
  AGENCIA: { bg: "rgba(139,92,246,0.12)", color: "#4c1d95", label: "Agência" },
  SCALE: { bg: "rgba(16,185,129,0.12)", color: "#065f46", label: "Scale" },
};

export default function BackofficeClient({ tenants: initial }: { tenants: Tenant[] }) {
  const [tenants, setTenants] = useState(initial);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("ALL");
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [detailData, setDetailData] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editPlan, setEditPlan] = useState("");
  const [editMaxUsers, setEditMaxUsers] = useState(0);
  const [editMaxContents, setEditMaxContents] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = tenants.filter(t => {
    if (planFilter !== "ALL" && t.plan !== planFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.users[0]?.email?.toLowerCase().includes(q) ||
        t.users[0]?.name?.toLowerCase().includes(q);
    }
    return true;
  });

  const stats = {
    total: tenants.length,
    trial: tenants.filter(t => t.plan === "TRIAL").length,
    paying: tenants.filter(t => t.plan !== "TRIAL").length,
    totalUsers: tenants.reduce((s, t) => s + t._count.users, 0),
    totalContents: tenants.reduce((s, t) => s + t._count.contents, 0),
  };

  async function openDetail(tenant: Tenant) {
    setSelectedTenant(tenant);
    setEditPlan(tenant.plan);
    setEditMaxUsers(tenant.maxUsers);
    setEditMaxContents(tenant.maxContents);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}`);
      const data = await res.json();
      setDetailData(data);
    } catch { /* ignore */ }
    setLoadingDetail(false);
  }

  async function handleSave() {
    if (!selectedTenant) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/backoffice/tenants/${selectedTenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: editPlan, maxUsers: editMaxUsers, maxContents: editMaxContents }),
      });
      if (res.ok) {
        setTenants(prev => prev.map(t => t.id === selectedTenant.id
          ? { ...t, plan: editPlan, maxUsers: editMaxUsers, maxContents: editMaxContents }
          : t));
        setSelectedTenant(prev => prev ? { ...prev, plan: editPlan, maxUsers: editMaxUsers, maxContents: editMaxContents } : null);
      }
    } finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    setDeleting(true);
    try {
      const res = await fetch(`/api/backoffice/tenants/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTenants(prev => prev.filter(t => t.id !== id));
        setSelectedTenant(null);
        setConfirmDelete(null);
      }
    } finally { setDeleting(false); }
  }

  return (
    <>
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {[
          { label: "Total Tenants", value: stats.total, icon: Building2 },
          { label: "Em Trial", value: stats.trial, icon: Crown },
          { label: "Pagantes", value: stats.paying, icon: Crown },
          { label: "Usuários", value: stats.totalUsers, icon: Users },
          { label: "Conteúdos", value: stats.totalContents, icon: FileText },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl p-4 border border-slate-100">
            <div className="flex items-center gap-2 mb-1">
              <s.icon className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500">{s.label}</span>
            </div>
            <p className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-2 flex-1 min-w-48 rounded-xl px-3 py-2 bg-white border border-slate-100">
          <Search className="w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Buscar por nome, email, slug..." value={search} onChange={e => setSearch(e.target.value)}
            className="flex-1 text-sm focus:outline-none bg-transparent" />
        </div>
        <select value={planFilter} onChange={e => setPlanFilter(e.target.value)}
          className="px-4 py-2 rounded-xl text-sm bg-white border border-slate-100 focus:outline-none">
          <option value="ALL">Todos os planos</option>
          <option value="TRIAL">Trial</option>
          <option value="STARTER">Starter</option>
          <option value="AGENCIA">Agência</option>
          <option value="SCALE">Scale</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" style={{ minWidth: 700 }}>
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500">Agência</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500">Admin</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500">Plano</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500">Usuários</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500">Conteúdos</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500">Criado</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => {
                const badge = PLAN_BADGE[t.plan] || PLAN_BADGE.TRIAL;
                return (
                  <tr key={t.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors cursor-pointer"
                    onClick={() => openDetail(t)}>
                    <td className="px-5 py-3">
                      <p className="text-sm font-semibold" style={{ color: "#1a0d2c" }}>{t.name}</p>
                      <p className="text-xs text-slate-400">{t.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-slate-700">{t.users[0]?.name || "—"}</p>
                      <p className="text-xs text-slate-400">{t.users[0]?.email || ""}</p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full"
                        style={{ background: badge.bg, color: badge.color }}>{badge.label}</span>
                    </td>
                    <td className="px-4 py-3 text-center text-sm text-slate-600">{t._count.users}</td>
                    <td className="px-4 py-3 text-center text-sm text-slate-600">{t._count.contents}</td>
                    <td className="px-4 py-3 text-center text-xs text-slate-400">
                      {format(new Date(t.createdAt), "dd/MM/yyyy", { locale: ptBR })}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ExternalLink className="w-4 h-4 text-slate-300" />
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400 text-sm">Nenhum tenant encontrado</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail modal */}
      {selectedTenant && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto" style={{ background: "#fff" }}>
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
              <div>
                <h3 className="text-lg font-bold" style={{ color: "#1a0d2c" }}>{selectedTenant.name}</h3>
                <p className="text-xs text-slate-400">{selectedTenant.slug} · ID: {selectedTenant.id}</p>
              </div>
              <button onClick={() => { setSelectedTenant(null); setDetailData(null); }}
                className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Plan & Limits */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-3">Plano e Limites</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Plano</label>
                    <select value={editPlan} onChange={e => setEditPlan(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#b870fc]">
                      <option value="TRIAL">Trial</option>
                      <option value="STARTER">Starter</option>
                      <option value="AGENCIA">Agência</option>
                      <option value="SCALE">Scale</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Max Usuários</label>
                    <input type="number" value={editMaxUsers} onChange={e => setEditMaxUsers(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#b870fc]" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Max Conteúdos</label>
                    <input type="number" value={editMaxContents} onChange={e => setEditMaxContents(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#b870fc]" />
                  </div>
                </div>
                <button onClick={handleSave} disabled={saving}
                  className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 transition-opacity"
                  style={{ background: "#b870fc" }}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Guardar alterações
                </button>
              </div>

              {/* Stripe info */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Stripe</h4>
                <div className="text-sm space-y-1">
                  <p className="text-slate-500">Customer: <span className="text-slate-700 font-mono text-xs">{selectedTenant.stripeCustomerId || "—"}</span></p>
                  <p className="text-slate-500">Subscription: <span className="text-slate-700 font-mono text-xs">{selectedTenant.stripeSubscriptionId || "—"}</span></p>
                  <p className="text-slate-500">Expira: <span className="text-slate-700">{selectedTenant.planExpiresAt ? format(new Date(selectedTenant.planExpiresAt), "dd/MM/yyyy HH:mm") : "—"}</span></p>
                </div>
              </div>

              {/* Users list */}
              {loadingDetail ? (
                <div className="flex items-center gap-2 py-4"><Loader2 className="w-4 h-4 animate-spin text-slate-400" /><span className="text-sm text-slate-400">Carregando...</span></div>
              ) : detailData?.users && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 mb-2">Usuários ({detailData.users.length})</h4>
                  <div className="space-y-1.5">
                    {detailData.users.map((u: any) => (
                      <div key={u.id} className="flex items-center gap-3 py-2 px-3 rounded-lg bg-slate-50">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{ background: "#1a0d2c", color: "#e67efa" }}>
                          {u.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-700 truncate">{u.name}</p>
                          <p className="text-xs text-slate-400">{u.email}</p>
                        </div>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">{u.role}</span>
                        {u.emailVerified === false && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Não verificado</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Danger zone */}
              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-sm font-semibold text-red-600 mb-2">Zona Perigosa</h4>
                {confirmDelete === selectedTenant.id ? (
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-red-500 flex-1">Tem certeza? Todos os dados serão perdidos.</p>
                    <button onClick={() => handleDelete(selectedTenant.id)} disabled={deleting}
                      className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50 flex items-center gap-1">
                      {deleting && <Loader2 className="w-3 h-3 animate-spin" />} Confirmar
                    </button>
                    <button onClick={() => setConfirmDelete(null)}
                      className="px-4 py-2 rounded-lg text-sm text-slate-500 border border-slate-200 hover:bg-slate-50">
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmDelete(selectedTenant.id)}
                    className="flex items-center gap-2 text-sm text-red-500 hover:text-red-700 transition-colors">
                    <Trash2 className="w-4 h-4" /> Eliminar tenant e todos os dados
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
