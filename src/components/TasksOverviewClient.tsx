"use client";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Search, X, ClipboardList, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/operational/ui/Avatar";
import { FALLBACK_STATUSES } from "@/components/operational/constants";

interface Person { id: string; name: string; avatar?: string | null; }
interface Client { id: string; name: string; }
interface Group { id: string; name: string; color: string; }

interface Task {
  id: string;
  title: string;
  status: string;
  endDate: string | null;
  client: Client;
  collaborator: Person | null;
  reviewers: { id: string; user: Person }[];
  group: Group | null;
  updatedAt: string;
}

interface Props {
  tasks: Task[];
  clients: Client[];
  collaborators: Person[];
}

const STATUS_MAP = Object.fromEntries(FALLBACK_STATUSES.map((s) => [s.value, s]));

export default function TasksOverviewClient({ tasks, clients, collaborators }: Props) {
  const [clientId, setClientId] = useState("");
  const [collaboratorId, setCollaboratorId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (clientId && t.client.id !== clientId) return false;
      if (collaboratorId && t.collaborator?.id !== collaboratorId) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [tasks, clientId, collaboratorId, statusFilter, search]);

  const counts = useMemo(() => {
    const all = filtered.length;
    const done = filtered.filter((t) => t.status === "DONE" || t.status === "FINALIZADO").length;
    const inProgress = filtered.filter((t) => t.status === "IN_PROGRESS").length;
    const pending = filtered.filter((t) => t.status === "PENDING").length;
    return { all, done, inProgress, pending };
  }, [filtered]);

  function clearFilters() {
    setClientId("");
    setCollaboratorId("");
    setStatusFilter("");
    setSearch("");
  }

  const hasFilters = clientId || collaboratorId || statusFilter || search;

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total", value: counts.all, color: "#1a0d2c" },
          { label: "Em Progresso", value: counts.inProgress, color: "#FDAB3D" },
          { label: "Feito", value: counts.done, color: "#00C875" },
          { label: "Pendente", value: counts.pending, color: "#C4C4C4" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
            <p className="text-xs text-slate-500 mb-1">{s.label}</p>
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
        <div className="flex flex-wrap gap-3 items-center">
          {/* Search */}
          <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar tarefa..."
              className="bg-transparent text-sm focus:outline-none flex-1 text-slate-700"
            />
          </div>

          {/* Client filter */}
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white text-slate-700"
          >
            <option value="">Todos os clientes</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Collaborator filter */}
          <select
            value={collaboratorId}
            onChange={(e) => setCollaboratorId(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white text-slate-700"
          >
            <option value="">Todos os colaboradores</option>
            {collaborators.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white text-slate-700"
          >
            <option value="">Todos os status</option>
            {FALLBACK_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 px-2 py-2 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X className="w-4 h-4" />
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-3">
            <ClipboardList className="w-10 h-10 text-slate-200" />
            <p className="text-slate-500 font-medium">Sem tarefas pendentes.</p>
            <a href="/dashboard/operational"
              className="px-4 py-2 rounded-lg text-sm font-semibold text-[#1a0d2c] transition-opacity hover:opacity-80"
              style={{ background: "#e67efa" }}>
              Ir para Operacional
            </a>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wide">Tarefa</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wide">Cliente</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wide">Grupo</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wide">Responsável</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-500 text-xs uppercase tracking-wide">Prazo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((task) => {
                  const statusCfg = STATUS_MAP[task.status];
                  return (
                    <tr key={task.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-4 py-3 font-medium text-[#1a0d2c] max-w-[260px]">
                        <Link
                          href={`/dashboard/operational?clientId=${task.client.id}&taskId=${task.id}`}
                          className="flex items-center gap-1.5 hover:text-[#e67efa] transition-colors truncate"
                        >
                          {task.title}
                          <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-0 group-hover:opacity-50 transition-opacity" />
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {task.client.name}
                      </td>
                      <td className="px-4 py-3">
                        {task.group ? (
                          <span
                            className="px-2 py-0.5 rounded-full text-xs font-medium text-white"
                            style={{ background: task.group.color }}
                          >
                            {task.group.name}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {task.collaborator ? (
                          <div className="flex items-center gap-2">
                            <Avatar name={task.collaborator.name} avatar={task.collaborator.avatar} size={24} />
                            <span className="text-slate-700 whitespace-nowrap">{task.collaborator.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {statusCfg ? (
                          <span
                            className="px-2.5 py-1 rounded-full text-xs font-semibold"
                            style={{ background: statusCfg.bg, color: statusCfg.text }}
                          >
                            {statusCfg.label}
                          </span>
                        ) : (
                          <span className="text-slate-400">{task.status}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {task.endDate
                          ? format(new Date(task.endDate), "dd MMM yyyy", { locale: ptBR })
                          : <span className="text-slate-300">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
