"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Search, ChevronRight } from "lucide-react";

interface Client { id: string; name: string; email: string; }
interface Props { clients: Client[]; }

export default function OperationalClientPicker({ clients }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const filtered = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#1a0d2c] mb-1">Operacional</h1>
        <p className="text-slate-500 text-sm">Selecione um cliente para ver o painel operacional.</p>
      </div>

      {clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Users className="w-12 h-12 text-slate-200 mb-4" />
          <p className="text-slate-400">Nenhum cliente cadastrado ainda.</p>
        </div>
      ) : (
        <>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquisar cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa]"
            />
          </div>

          {filtered.length === 0 ? (
            <p className="text-center text-slate-400 py-8 text-sm">Nenhum cliente encontrado.</p>
          ) : (
            <div className="space-y-2">
              {filtered.map((client) => (
                <button
                  key={client.id}
                  onClick={() => router.push(`/dashboard/operational?clientId=${client.id}`)}
                  className="w-full flex items-center justify-between p-4 bg-white rounded-xl border border-slate-100 shadow-sm hover:border-[#e67efa]/40 hover:shadow-md transition-all text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#e67efa]/15 flex items-center justify-center text-[#1a0d2c] font-semibold text-sm flex-shrink-0">
                      {client.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-[#1a0d2c] text-sm">{client.name}</p>
                      <p className="text-xs text-slate-400">{client.email}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
