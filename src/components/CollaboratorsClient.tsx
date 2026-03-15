"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserCheck, Loader2, X } from "lucide-react";

interface Client { id: string; name: string; }
interface Collaborator {
  id: string; name: string; email: string; createdAt: string;
  collaboratorOf: { client: Client }[];
}
interface Props { collaborators: Collaborator[]; clients: Client[]; }

export default function CollaboratorsClient({ collaborators: initial, clients }: Props) {
  const router = useRouter();
  const [collaborators, setCollaborators] = useState(initial);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [assigning, setAssigning] = useState<string | null>(null); // collaboratorId

  const [form, setForm] = useState({ name: "", email: "", password: "" });

  async function createCollaborator(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role: "COLLABORATOR" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.refresh();
      setShowForm(false);
      setForm({ name: "", email: "", password: "" });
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
          <form onSubmit={createCollaborator} className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <div className="md:col-span-3">
              <button type="submit" disabled={loading}
                className="flex items-center gap-2 bg-[#1a0d2c] hover:opacity-90 text-white font-semibold px-5 py-2 rounded-lg text-sm transition-opacity disabled:opacity-50">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Criar Colaborador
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
                  <span className="text-xs bg-[#1a0d2c]/10 text-[#1a0d2c] px-2 py-0.5 rounded-full font-medium">
                    Colaborador
                  </span>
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
    </div>
  );
}
