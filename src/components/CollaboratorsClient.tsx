"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserCheck, Loader2, X, AlertTriangle, Pencil } from "lucide-react";
import { showToast } from "@/lib/toast";

interface Client { id: string; name: string; }
interface Collaborator {
  id: string; name: string; email: string; role: string; createdAt: string;
  collaboratorOf: { client: Client }[];
}
interface Props { collaborators: Collaborator[]; clients: Client[]; }

const ROLE_LABELS: Record<string, string> = { ADMIN: "Admin", DIRECTOR: "Diretor", COLLABORATOR: "Colaborador" };
const ROLE_COLORS: Record<string, string> = {
  ADMIN: "bg-red-100 text-red-700",
  DIRECTOR: "bg-blue-100 text-blue-700",
  COLLABORATOR: "bg-[#1a0d2c]/10 text-[#1a0d2c]",
};

export default function CollaboratorsClient({ collaborators: initial, clients }: Props) {
  const router = useRouter();
  const [collaborators, setCollaborators] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [assigning, setAssigning] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Collaborator | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", role: "COLLABORATOR" });
  const [editTarget, setEditTarget] = useState<Collaborator | null>(null);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "", role: "" });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  async function createCollaborator(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCollaborators((prev) => [...prev, { ...data, collaboratorOf: [] }]);
      setShowForm(false);
      setForm({ name: "", email: "", password: "", phone: "", role: "COLLABORATOR" });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function assignClient(collaboratorId: string, clientId: string) {
    const client = clients.find((c) => c.id === clientId);
    if (!client) return;
    // Optimistic update
    setCollaborators((prev) =>
      prev.map((c) =>
        c.id === collaboratorId
          ? { ...c, collaboratorOf: [...c.collaboratorOf, { client }] }
          : c
      )
    );
    setAssigning(null);
    fetch("/api/collaborators", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collaboratorId, clientId }),
    });
  }

  async function deleteCollaborator() {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteConfirm.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erro ao eliminar");
      setCollaborators((prev) => prev.filter((c) => c.id !== deleteConfirm.id));
      setDeleteConfirm(null);
    } catch {
      showToast("Erro ao eliminar colaborador. Tente novamente.", "error");
    } finally {
      setDeleting(false);
    }
  }

  function openEdit(collab: Collaborator) {
    setEditTarget(collab);
    setEditForm({ name: collab.name, email: collab.email, phone: (collab as any).phone || "", role: collab.role });
    setEditError("");
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setEditLoading(true); setEditError("");
    try {
      const payload: Record<string, string> = { name: editForm.name, email: editForm.email, phone: editForm.phone };
      if (editForm.role !== editTarget.role) payload.role = editForm.role;
      const res = await fetch(`/api/admin/users/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCollaborators((prev) =>
        prev.map((c) =>
          c.id === editTarget.id
            ? { ...c, name: editForm.name, email: editForm.email, role: editForm.role }
            : c
        )
      );
      setEditTarget(null);
    } catch (err: any) {
      setEditError(err.message);
    } finally {
      setEditLoading(false);
    }
  }

  async function removeClient(collaboratorId: string, clientId: string) {
    // Optimistic update
    setCollaborators((prev) =>
      prev.map((c) =>
        c.id === collaboratorId
          ? { ...c, collaboratorOf: c.collaboratorOf.filter((cc) => cc.client.id !== clientId) }
          : c
      )
    );
    fetch("/api/collaborators", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collaboratorId, clientId }),
    });
  }

  return (
    <div className="space-y-6">
      {/* Header button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-[#e67efa] hover:opacity-90 text-[#1a0d2c] font-bold px-4 py-2 rounded-lg text-sm transition-opacity"
        >
          <Plus className="w-4 h-4" /> Novo Colaborador
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#1a0d2c]">Novo Colaborador</h2>
            <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-3 py-2 rounded-lg text-sm mb-4">{error}</div>
          )}
          <form onSubmit={createCollaborator} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Nome" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
            />
            <input
              required type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="Email" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
            />
            <input
              required type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Senha" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
            />
            <input
              type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="WhatsApp (ex: 351926214798)" className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
            />
            <select
              value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white text-[#1a0d2c]"
            >
              <option value="COLLABORATOR">Colaborador</option>
              <option value="COMERCIAL">Comercial</option>
              <option value="DIRECTOR">Diretor</option>
              <option value="ADMIN">Admin</option>
            </select>
            <div className="md:col-span-2">
              <button type="submit" disabled={loading}
                className="flex items-center gap-2 bg-[#1a0d2c] hover:opacity-90 text-white font-semibold px-5 py-2 rounded-lg text-sm transition-opacity disabled:opacity-50">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Criar Membro
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      {collaborators.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center flex flex-col items-center gap-3">
          <UserCheck className="w-10 h-10 text-slate-200" />
          <p className="text-slate-500 font-medium">Ainda não há colaboradores.</p>
          <p className="text-sm text-slate-400">Adicione o primeiro membro da equipa.</p>
          <button onClick={() => setShowForm(true)}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-[#1a0d2c] transition-opacity hover:opacity-80"
            style={{ background: "#e67efa" }}>
            + Novo Colaborador
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {collaborators.map((collab) => {
            const assignedClientIds = collab.collaboratorOf.map((c) => c.client.id);
            const unassignedClients = clients.filter((c) => !assignedClientIds.includes(c.id));

            return (
              <div key={collab.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-[#1a0d2c]">{collab.name}</p>
                    <p className="text-sm text-slate-500">{collab.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[collab.role] ?? ROLE_COLORS.COLLABORATOR}`}>
                      {ROLE_LABELS[collab.role] ?? collab.role}
                    </span>
                    <button
                      onClick={() => openEdit(collab)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-[#e67efa] hover:bg-[#e67efa]/10 transition-colors"
                      title="Editar colaborador"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(collab)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="Eliminar colaborador"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Assigned clients */}
                <div className="mt-4">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Clientes associados</p>
                  <div className="flex flex-wrap gap-2">
                    {collab.collaboratorOf.map(({ client }) => (
                      <div key={client.id} className="flex items-center gap-1 bg-purple-50 border border-purple-100 px-2 py-1 rounded-full text-sm">
                        <span className="text-[#1a0d2c]">{client.name}</span>
                        <button onClick={() => removeClient(collab.id, client.id)}
                          className="text-slate-400 hover:text-red-500 ml-1 transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {collab.collaboratorOf.length === 0 && (
                      <span className="text-sm text-slate-400 italic">Nenhum cliente associado</span>
                    )}
                  </div>

                  {/* Assign new client */}
                  {unassignedClients.length > 0 && (
                    <div className="mt-3">
                      {assigning === collab.id ? (
                        <div className="flex items-center gap-2">
                          <select
                            onChange={(e) => { if (e.target.value) { assignClient(collab.id, e.target.value); setAssigning(null); }}}
                            className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white"
                            defaultValue=""
                          >
                            <option value="" disabled>Selecionar cliente...</option>
                            {unassignedClients.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                          <button onClick={() => setAssigning(null)} className="text-slate-400 hover:text-slate-600">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => setAssigning(collab.id)}
                          className="flex items-center gap-1 text-sm text-[#e67efa] hover:opacity-75 transition-opacity">
                          <Plus className="w-3.5 h-3.5" /> Associar cliente
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-[#1a0d2c]">Editar colaborador</h2>
              <button onClick={() => setEditTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            {editError && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-3 py-2 rounded-lg text-sm mb-4">{editError}</div>
            )}
            <form onSubmit={saveEdit} className="space-y-3">
              <input
                required value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Nome" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
              />
              <input
                required type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="Email" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
              />
              <input
                type="tel" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="WhatsApp (ex: 351926214798)" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
              />
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Função</label>
                <select
                  value={editForm.role} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white text-[#1a0d2c]"
                >
                  <option value="COLLABORATOR">Colaborador</option>
                  <option value="DIRECTOR">Diretor</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditTarget(null)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={editLoading}
                  className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 bg-[#1a0d2c] text-white hover:opacity-90 transition-opacity disabled:opacity-50">
                  {editLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h2 className="font-semibold text-[#1a0d2c]">Eliminar colaborador</h2>
                <p className="text-sm text-slate-500">Esta ação não pode ser desfeita</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mb-1">
              Tem certeza que deseja eliminar o colaborador:
            </p>
            <p className="text-sm font-semibold text-[#1a0d2c] mb-5">
              {deleteConfirm.name} ({deleteConfirm.email})
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={deleteCollaborator}
                disabled={deleting}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
