"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserCheck, Loader2, X, AlertTriangle } from "lucide-react";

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

  const [form, setForm] = useState({ name: "", email: "", password: "", role: "COLLABORATOR" });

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
      setForm({ name: "", email: "", password: "", role: "COLLABORATOR" });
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
      alert("Erro ao eliminar colaborador");
    } finally {
      setDeleting(false);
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
            <select
              value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white text-[#1a0d2c]"
            >
              <option value="COLLABORATOR">Colaborador</option>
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
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <UserCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">Nenhum colaborador cadastrado ainda</p>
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
