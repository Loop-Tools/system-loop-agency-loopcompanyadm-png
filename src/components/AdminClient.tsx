"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { UserPlus, Users, FileText, Edit2, X, Save, Trash2, Eye, EyeOff, FolderPlus, Folder, ChevronDown, ChevronRight, Send, KeyRound } from "lucide-react";
import PhoneInput from "@/components/ui/PhoneInput";
import ConfirmModal from "@/components/ConfirmModal";
import Link from "next/link";
import LoopSpinner from "@/components/LoopSpinner";

const FOLDER_COLORS = ["#579BFC","#A25DDC","#FDAB3D","#E2445C","#00C875","#0086C0","#FF158A","#037F4C"];

interface ClientFolder { id: string; name: string; color: string; clients: { id: string; name: string }[]; }

interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  createdAt: string;
  _count: { contents: number };
}

function formatPhone(phone: string | null | undefined) {
  if (!phone) return "—";
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("351") && d.length >= 12) return `+351 ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}`;
  if (d.startsWith("55") && d.length >= 12) return `+55 ${d.slice(2, 4)} ${d.slice(4, 9)}-${d.slice(9)}`;
  return phone.startsWith("+") ? phone : `+${phone}`;
}

function ClientRow({ client, onEdit, onDelete }: { client: Client; onEdit: (c: Client) => void; onDelete: (id: string) => void }) {
  return (
    <tr className="hover:bg-slate-50 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ background: "#1a0d2c", color: "#e67efa" }}>
            {client.name.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-sm text-slate-800">{client.name}</span>
        </div>
      </td>
      <td className="px-4 py-3 text-xs text-slate-500 hidden sm:table-cell">{client.email}</td>
      <td className="px-4 py-3 text-xs text-slate-500 hidden sm:table-cell whitespace-nowrap">{formatPhone(client.phone)}</td>
      <td className="px-4 py-3 hidden md:table-cell">
        <span className="text-xs text-slate-700">{client._count.contents} posts</span>
      </td>
      <td className="px-4 py-3 text-xs text-slate-500 hidden md:table-cell whitespace-nowrap">
        {format(new Date(client.createdAt), "dd/MM/yyyy")}
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-1.5 justify-end">
          <Link href={`/dashboard/content?client=${client.id}`}
            className="flex items-center gap-1 text-xs px-2 py-1.5 rounded-lg transition-colors hover:opacity-80"
            style={{ color: "#e67efa", background: "rgba(230,127,250,0.08)" }}>
            <FileText className="w-3.5 h-3.5" /> Conteúdos
          </Link>
          <button onClick={() => onEdit(client)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1a0d2c] hover:bg-slate-100 transition-colors" title="Editar cliente">
            <Edit2 className="w-4 h-4" />
          </button>
          <button onClick={() => onDelete(client.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors" title="Excluir cliente">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function AdminClient({ clients: initialClients }: { clients: Client[] }) {
  const router = useRouter();
  const [clients, setClients] = useState(initialClients);

  // New client form
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [newClientFolderId, setNewClientFolderId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Edit modal
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [showEditPwd, setShowEditPwd] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Resend credentials
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState("");
  const [resendResetPwd, setResendResetPwd] = useState(false);

  // Delete confirm
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Folders
  const [folders, setFolders] = useState<ClientFolder[]>([]);
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());
  const [showFolderManager, setShowFolderManager] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderColor, setNewFolderColor] = useState(FOLDER_COLORS[0]);
  const [folderLoading, setFolderLoading] = useState(false);
  const [editClientFolderId, setEditClientFolderId] = useState<string | null | undefined>(undefined);
  const [deleteFolderId, setDeleteFolderId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/client-folders").then((r) => r.json()).then((d) => setFolders(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/users", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, phone, role: "CLIENT" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setClients((prev) => [...prev, { ...data, _count: { contents: 0 } }]);
      if (newClientFolderId) {
        const folder = folders.find((f) => f.id === newClientFolderId);
        if (folder) {
          const newClientIds = [...folder.clients.map((c) => c.id), data.id];
          await fetch(`/api/client-folders/${newClientFolderId}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clientIds: newClientIds }),
          });
          setFolders((prev) => prev.map((f) => f.id === newClientFolderId ? { ...f, clients: [...f.clients, { id: data.id, name: data.name }] } : f));
        }
      }
      setShowForm(false); setName(""); setEmail(""); setPassword(""); setPhone(""); setNewClientFolderId("");
      router.refresh();
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  function openEdit(client: Client) {
    setEditClient(client);
    setEditName(client.name);
    setEditEmail(client.email);
    setEditPhone(client.phone || "");
    setEditPassword("");
    setEditError("");
    setShowEditPwd(false);
    setResendSuccess("");
    setResendResetPwd(false);
    const currentFolder = folders.find((f) => f.clients.some((c) => c.id === client.id));
    setEditClientFolderId(currentFolder?.id ?? null);
  }

  async function handleResendCredentials() {
    if (!editClient) return;
    setResending(true); setEditError(""); setResendSuccess("");
    try {
      const res = await fetch(`/api/admin/users/${editClient.id}/resend-credentials`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: editEmail, resetPassword: resendResetPwd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      // Update local state if email changed
      if (data.email !== editClient.email) {
        setClients((prev) => prev.map((c) => c.id === editClient.id ? { ...c, email: data.email } : c));
        setEditClient({ ...editClient, email: data.email });
      }
      setResendSuccess(
        data.passwordReset
          ? "Dados de acesso reenviados com nova senha!"
          : "Dados de acesso reenviados para o email!"
      );
    } catch (e: any) { setEditError(e.message); }
    finally { setResending(false); }
  }

  async function createFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setFolderLoading(true);
    try {
      const res = await fetch("/api/client-folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newFolderName.trim(), color: newFolderColor }),
      });
      const data = await res.json();
      if (res.ok) { setFolders((prev) => [...prev, data]); setNewFolderName(""); setNewFolderColor(FOLDER_COLORS[0]); }
    } finally { setFolderLoading(false); }
  }

  async function deleteFolder() {
    if (!deleteFolderId) return;
    const res = await fetch(`/api/client-folders/${deleteFolderId}`, { method: "DELETE" });
    if (!res.ok) return;
    setFolders((prev) => prev.filter((f) => f.id !== deleteFolderId));
    setDeleteFolderId(null);
  }

  async function saveClientFolder(clientId: string, folderId: string | null) {
    // Remove from old folder
    const oldFolder = folders.find((f) => f.clients.some((c) => c.id === clientId));
    if (oldFolder) {
      const newClientIds = oldFolder.clients.filter((c) => c.id !== clientId).map((c) => c.id);
      await fetch(`/api/client-folders/${oldFolder.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientIds: newClientIds }),
      });
      setFolders((prev) => prev.map((f) => f.id === oldFolder.id ? { ...f, clients: f.clients.filter((c) => c.id !== clientId) } : f));
    }
    // Add to new folder
    if (folderId) {
      const newFolder = folders.find((f) => f.id === folderId);
      if (newFolder) {
        const newClientIds = [...newFolder.clients.map((c) => c.id), clientId];
        await fetch(`/api/client-folders/${folderId}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientIds: newClientIds }),
        });
        const client = clients.find((c) => c.id === clientId);
        if (client) setFolders((prev) => prev.map((f) => f.id === folderId ? { ...f, clients: [...f.clients, { id: client.id, name: client.name }] } : f));
      }
    }
  }

  async function handleSaveEdit() {
    if (!editClient) return;
    setEditLoading(true); setEditError("");
    try {
      const res = await fetch(`/api/admin/users/${editClient.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, email: editEmail, phone: editPhone, ...(editPassword && { newPassword: editPassword }) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setClients((prev) => prev.map((c) => c.id === editClient.id ? { ...c, name: data.name, email: data.email } : c));
      if (editClientFolderId !== undefined) await saveClientFolder(editClient.id, editClientFolderId);
      setEditClient(null);
      router.refresh();
    } catch (e: any) { setEditError(e.message); }
    finally { setEditLoading(false); }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await fetch(`/api/admin/users/${deleteId}`, { method: "DELETE" });
      setClients((prev) => prev.filter((c) => c.id !== deleteId));
      setDeleteId(null);
      router.refresh();
    } finally { setDeleting(false); }
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2 text-slate-600">
          <Users className="w-5 h-5" />
          <span>{clients.length} cliente{clients.length !== 1 ? "s" : ""}</span>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-opacity hover:opacity-90"
          style={{ background: "#e67efa", color: "#1a0d2c" }}>
          <UserPlus className="w-4 h-4" /> Novo Cliente
        </button>
      </div>

      {/* New Client Form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 mb-6">
          <h3 className="font-semibold text-[#1a0d2c] mb-4">Adicionar Novo Cliente</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Nome</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                  placeholder="Nome do cliente" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                  placeholder="email@cliente.com" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Senha inicial</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                placeholder="Mínimo 6 caracteres" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1a0d2c] mb-1">WhatsApp <span className="text-slate-400 font-normal">(opcional)</span></label>
              <PhoneInput value={phone} onChange={setPhone} placeholder="Número de telefone" />
            </div>
            {folders.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Pasta <span className="text-slate-400 font-normal">(opcional)</span></label>
                <select
                  value={newClientFolderId}
                  onChange={(e) => setNewClientFolderId(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white"
                >
                  <option value="">Sem pasta</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex gap-3">
              <button type="submit" disabled={loading}
                className="px-6 py-2 rounded-lg text-sm font-bold transition-opacity disabled:opacity-50 hover:opacity-90"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                {loading ? "Criando..." : "Criar Cliente"}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="text-slate-500 px-6 py-2 rounded-lg text-sm border border-slate-200 hover:bg-slate-50">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Clients List — grouped by folder */}
      {clients.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-8 text-center text-slate-400">
          Nenhum cliente cadastrado
        </div>
      ) : (
        <div className="space-y-3">
          {/* Folder groups */}
          {folders.map((folder) => {
            const folderClients = clients.filter((c) => folder.clients.some((fc) => fc.id === c.id));
            if (folderClients.length === 0) return null;
            const collapsed = collapsedFolders.has(folder.id);
            return (
              <div key={folder.id} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                <button
                  onClick={() => setCollapsedFolders((prev) => {
                    const next = new Set(prev);
                    collapsed ? next.delete(folder.id) : next.add(folder.id);
                    return next;
                  })}
                  className="w-full flex items-center gap-3 px-5 py-3 border-b border-slate-100 hover:bg-slate-50 transition-colors"
                  style={{ borderLeft: `4px solid ${folder.color}` }}
                >
                  {collapsed
                    ? <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    : <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  }
                  <span className="font-semibold text-sm" style={{ color: folder.color }}>{folder.name}</span>
                  <span className="text-xs text-slate-400 ml-1">{folderClients.length} cliente{folderClients.length !== 1 ? "s" : ""}</span>
                </button>
                {!collapsed && (
                  <table className="w-full">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">Cliente</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Email</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Telefone</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Conteúdos</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Cadastro</th>
                        <th className="px-3 py-2.5" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {folderClients.map((client) => (
                        <ClientRow key={client.id} client={client} onEdit={openEdit} onDelete={setDeleteId} />
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}

          {/* Unfiled clients */}
          {(() => {
            const filedIds = new Set(folders.flatMap((f) => f.clients.map((c) => c.id)));
            const unfiled = clients.filter((c) => !filedIds.has(c.id));
            if (unfiled.length === 0) return null;
            const collapsed = collapsedFolders.has("__unfiled__");
            return (
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                {folders.length > 0 && (
                  <button
                    onClick={() => setCollapsedFolders((prev) => {
                      const next = new Set(prev);
                      collapsed ? next.delete("__unfiled__") : next.add("__unfiled__");
                      return next;
                    })}
                    className="w-full flex items-center gap-3 px-5 py-3 border-b border-slate-100 hover:bg-slate-50 transition-colors border-l-4 border-l-slate-200"
                  >
                    {collapsed
                      ? <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      : <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    }
                    <span className="font-semibold text-sm text-slate-500">Sem pasta</span>
                    <span className="text-xs text-slate-400 ml-1">{unfiled.length} cliente{unfiled.length !== 1 ? "s" : ""}</span>
                  </button>
                )}
                {!collapsed && (
                  <table className="w-full">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">Cliente</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Email</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Telefone</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Conteúdos</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Cadastro</th>
                        <th className="px-3 py-2.5" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {unfiled.map((client) => (
                        <ClientRow key={client.id} client={client} onEdit={openEdit} onDelete={setDeleteId} />
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Edit Client Modal */}
      {editClient && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-[#1a0d2c] text-lg">Editar Cliente</h2>
              <button onClick={() => setEditClient(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-4">
              {editError && <div className="bg-red-50 border border-red-200 text-red-600 px-3 py-2 rounded-lg text-sm">{editError}</div>}

              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Nome</label>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Email</label>
                <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">WhatsApp <span className="text-slate-400 font-normal">(opcional)</span></label>
                <PhoneInput value={editPhone} onChange={setEditPhone} placeholder="Número de telefone" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">
                  Nova senha <span className="text-slate-400 font-normal">(deixe em branco para não alterar)</span>
                </label>
                <div className="relative">
                  <input type={showEditPwd ? "text" : "password"} value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
                    placeholder="••••••••" />
                  <button type="button" onClick={() => setShowEditPwd(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showEditPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1a0d2c] mb-1">Pasta</label>
                <select
                  value={editClientFolderId ?? ""}
                  onChange={(e) => setEditClientFolderId(e.target.value || null)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white"
                >
                  <option value="">Sem pasta</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              {/* Resend credentials */}
              <div className="border border-slate-200 rounded-lg p-3.5 space-y-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-semibold text-[#1a0d2c]">Reenviar dados de acesso</span>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={resendResetPwd} onChange={(e) => setResendResetPwd(e.target.checked)}
                    className="rounded border-slate-300 text-[#e67efa] focus:ring-[#e67efa]" />
                  <span className="text-xs text-slate-600">Gerar nova senha automaticamente</span>
                </label>
                {resendSuccess && (
                  <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-xs">{resendSuccess}</div>
                )}
                <button onClick={handleResendCredentials} disabled={resending}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                  style={{ color: "#1a0d2c" }}>
                  {resending ? <LoopSpinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                  {resending ? "Enviando..." : "Enviar email com dados de acesso"}
                </button>
              </div>

              <div className="flex gap-2 pt-2">
                <button onClick={handleSaveEdit} disabled={editLoading}
                  className="flex-1 flex items-center justify-center gap-2 font-bold py-2.5 rounded-lg disabled:opacity-50 transition-opacity hover:opacity-90"
                  style={{ background: "#e67efa", color: "#1a0d2c" }}>
                  {editLoading ? <LoopSpinner className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {editLoading ? "Salvando..." : "Salvar"}
                </button>
                <button onClick={() => setEditClient(null)}
                  className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Folder Manager */}
      <div className="mt-8">
        <button
          onClick={() => setShowFolderManager((v) => !v)}
          className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c] mb-3 hover:opacity-70 transition-opacity"
        >
          <Folder className="w-4 h-4" />
          Gerenciar Pastas
          <ChevronDown className={`w-4 h-4 transition-transform ${showFolderManager ? "rotate-180" : ""}`} />
        </button>

        {showFolderManager && (
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
            {/* Create folder form */}
            <form onSubmit={createFolder} className="flex items-center gap-3 flex-wrap">
              <input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Nome da pasta..."
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] flex-1 min-w-[160px]"
              />
              <div className="flex items-center gap-1.5">
                {FOLDER_COLORS.map((c) => (
                  <button key={c} type="button" onClick={() => setNewFolderColor(c)}
                    className="w-5 h-5 rounded-full border-2 transition-transform hover:scale-110"
                    style={{ background: c, borderColor: newFolderColor === c ? "#1a0d2c" : "transparent" }}
                  />
                ))}
              </div>
              <button type="submit" disabled={folderLoading || !newFolderName.trim()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold disabled:opacity-40 transition-opacity hover:opacity-80"
                style={{ background: "#e67efa", color: "#1a0d2c" }}>
                <FolderPlus className="w-4 h-4" /> Criar
              </button>
            </form>

            {/* Folder list */}
            {folders.length === 0 ? (
              <p className="text-sm text-slate-400">Nenhuma pasta criada ainda.</p>
            ) : (
              <div className="space-y-2">
                {folders.map((folder) => (
                  <div key={folder.id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                    <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: folder.color }} />
                    <span className="text-sm font-medium text-[#1a0d2c] flex-1">{folder.name}</span>
                    <span className="text-xs text-slate-400">{folder.clients.length} cliente{folder.clients.length !== 1 ? "s" : ""}</span>
                    <button onClick={() => setDeleteFolderId(folder.id)}
                      className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirm Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="font-bold text-[#1a0d2c] text-lg mb-2">Excluir Cliente?</h2>
            <p className="text-slate-500 text-sm mb-6">Todos os conteúdos e dados do cliente serão removidos permanentemente.</p>
            <div className="flex gap-2">
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 rounded-lg disabled:opacity-50">
                {deleting ? "Excluindo..." : "Excluir"}
              </button>
              <button onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Folder Confirm Modal */}
      {deleteFolderId && (
        <ConfirmModal
          title="Eliminar pasta"
          message="A pasta será eliminada. Os clientes dentro dela ficarão sem pasta."
          confirmLabel="Eliminar"
          onConfirm={deleteFolder}
          onCancel={() => setDeleteFolderId(null)}
        />
      )}
    </div>
  );
}
