"use client";
import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { RotateCcw, Trash2, Inbox } from "lucide-react";

interface TrashItem {
  id: string;
  title: string;
  type: string;
  status: string;
  deletedAt: string | null;
  deletedById: string | null;
  deletedByName: string | null;
  client: { id: string; name: string };
  collaborator: { id: string; name: string } | null;
  group: { id: string; name: string; color: string } | null;
}

interface Props {
  initialItems: TrashItem[];
}

export default function TasksTrashClient({ initialItems }: Props) {
  const [items, setItems] = useState<TrashItem[]>(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmPurgeId, setConfirmPurgeId] = useState<string | null>(null);

  async function handleRestore(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/tasks/${id}/restore`, { method: "POST" });
      if (!res.ok) throw new Error("Erro ao restaurar");
      setItems((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handlePurge(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/tasks/${id}/permanent`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erro ao apagar permanentemente");
      setItems((prev) => prev.filter((t) => t.id !== id));
      setConfirmPurgeId(null);
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
        <Inbox className="w-12 h-12 mx-auto text-slate-300 mb-3" />
        <p className="text-slate-500 font-medium">A lixeira está vazia</p>
        <p className="text-slate-400 text-sm mt-1">Tarefas excluídas aparecerão aqui.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3 font-semibold">Tarefa</th>
              <th className="px-4 py-3 font-semibold">Cliente</th>
              <th className="px-4 py-3 font-semibold">Colaborador</th>
              <th className="px-4 py-3 font-semibold">Excluída em</th>
              <th className="px-4 py-3 font-semibold">Por</th>
              <th className="px-4 py-3 font-semibold text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t) => (
              <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                <td className="px-4 py-3">
                  <div className="font-medium text-[#1a0d2c]">{t.title}</div>
                  {t.group && (
                    <div className="inline-flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 rounded-full" style={{ background: t.group.color }} />
                      <span className="text-xs text-slate-500">{t.group.name}</span>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-700">{t.client.name}</td>
                <td className="px-4 py-3 text-slate-700">{t.collaborator?.name ?? "—"}</td>
                <td className="px-4 py-3 text-slate-500">
                  {t.deletedAt ? format(new Date(t.deletedAt), "dd/MM/yyyy HH:mm", { locale: ptBR }) : "—"}
                </td>
                <td className="px-4 py-3 text-slate-500">{t.deletedByName ?? "—"}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleRestore(t.id)}
                      disabled={busyId === t.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#e67efa]/10 text-[#1a0d2c] hover:bg-[#e67efa]/20 disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restaurar
                    </button>
                    <button
                      onClick={() => setConfirmPurgeId(t.id)}
                      disabled={busyId === t.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Apagar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmPurgeId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-[#1a0d2c] mb-2">Apagar permanentemente?</h3>
            <p className="text-sm text-slate-600 mb-5">
              Esta ação é irreversível. A tarefa e todos os seus dados (comentários, sub-itens, anexos) serão apagados para sempre.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setConfirmPurgeId(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                onClick={() => handlePurge(confirmPurgeId)}
                disabled={busyId === confirmPurgeId}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busyId === confirmPurgeId ? "Apagando..." : "Apagar permanentemente"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
