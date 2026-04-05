"use client";
import { useState, useEffect } from "react";
import { CheckCircle2, Link2Off, ExternalLink } from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

interface BufferProfile {
  id: string;
  name: string;
  service: string;
  formatted_username: string;
}

interface IntegrationData {
  connected: boolean;
  profileIds: string[];
  profiles: BufferProfile[];
}

export default function IntegrationsClient() {
  const [data, setData] = useState<IntegrationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [token, setToken] = useState("");
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([]);
  const [availableProfiles, setAvailableProfiles] = useState<BufferProfile[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fetchingProfiles, setFetchingProfiles] = useState(false);

  useEffect(() => {
    fetch("/api/integrations/buffer")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        if (d) {
          setSelectedProfiles(d.profileIds || []);
          setAvailableProfiles(d.profiles || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleFetchProfiles() {
    if (!token.trim()) return;
    setFetchingProfiles(true);
    setError("");
    try {
      const res = await fetch("https://api.bufferapp.com/1/profiles.json", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Token inválido");
      const profiles = await res.json();
      setAvailableProfiles(profiles);
      setSelectedProfiles(profiles.map((p: BufferProfile) => p.id));
    } catch (e: any) {
      setError(e.message || "Erro ao buscar perfis");
    } finally {
      setFetchingProfiles(false);
    }
  }

  async function handleConnect() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/integrations/buffer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: token, profileIds: selectedProfiles }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setData({ connected: true, profileIds: selectedProfiles, profiles: availableProfiles });
      setSuccess("Buffer conectado com sucesso!");
      setToken("");
    } catch (e: any) {
      setError(e.message || "Erro ao conectar");
    } finally {
      setSaving(false);
    }
  }

  async function handleDisconnect() {
    setSaving(true);
    try {
      await fetch("/api/integrations/buffer", { method: "DELETE" });
      setData(null);
      setToken("");
      setSelectedProfiles([]);
      setAvailableProfiles([]);
      setSuccess("Buffer desconectado");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <LoopSpinner className="w-6 h-6 text-sky-500" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Buffer Card */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#231F20] rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">B</span>
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">Buffer</h2>
              <p className="text-sm text-slate-500">Agendamento de posts nas redes sociais</p>
            </div>
          </div>
          {data?.connected ? (
            <span className="flex items-center gap-1.5 text-green-600 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full text-sm font-medium">
              <CheckCircle2 className="w-4 h-4" />
              Conectado
            </span>
          ) : (
            <span className="text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full text-sm">
              Não conectado
            </span>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm mb-4">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-lg text-sm mb-4">
            {success}
          </div>
        )}

        {data?.connected ? (
          <div>
            <p className="text-sm text-slate-600 mb-3">
              Perfis conectados ({data.profileIds.length}):
            </p>
            <div className="space-y-2 mb-4">
              {data.profiles.map((p) => (
                <div key={p.id} className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 px-3 py-2 rounded-lg">
                  <span className="text-sky-500">@</span>
                  <span>{p.formatted_username}</span>
                  <span className="text-slate-400 text-xs">({p.service})</span>
                </div>
              ))}
            </div>
            <button
              onClick={handleDisconnect}
              disabled={saving}
              className="flex items-center gap-2 text-red-500 hover:text-red-600 border border-red-200 hover:border-red-300 px-4 py-2 rounded-lg text-sm transition-colors"
            >
              <Link2Off className="w-4 h-4" />
              Desconectar
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-sky-50 border border-sky-200 rounded-lg p-4 text-sm text-sky-700">
              <p className="font-medium mb-1">Como obter seu Access Token do Buffer:</p>
              <ol className="list-decimal list-inside space-y-1 text-sky-600">
                <li>Acesse o Buffer Developer Portal</li>
                <li>Crie um app ou use um existente</li>
                <li>Copie o Access Token gerado</li>
              </ol>
              <a
                href="https://buffer.com/developers/apps"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sky-600 hover:text-sky-700 font-medium mt-2"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Acessar Buffer Developer Portal
              </a>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Access Token
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Insira seu Buffer Access Token..."
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  onClick={handleFetchProfiles}
                  disabled={!token || fetchingProfiles}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-50"
                >
                  {fetchingProfiles ? "..." : "Buscar perfis"}
                </button>
              </div>
            </div>

            {availableProfiles.length > 0 && (
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">
                  Selecione os perfis para publicar:
                </p>
                <div className="space-y-2">
                  {availableProfiles.map((p) => (
                    <label key={p.id} className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedProfiles.includes(p.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedProfiles((prev) => [...prev, p.id]);
                          } else {
                            setSelectedProfiles((prev) => prev.filter((id) => id !== p.id));
                          }
                        }}
                        className="rounded text-sky-500"
                      />
                      <span className="text-sm text-slate-700">
                        @{p.formatted_username}{" "}
                        <span className="text-slate-400">({p.service})</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={handleConnect}
              disabled={saving || !token || selectedProfiles.length === 0}
              className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {saving ? "Conectando..." : "Conectar Buffer"}
            </button>
          </div>
        )}
      </div>

      {/* Future integrations placeholder */}
      <div className="bg-white rounded-xl border border-dashed border-slate-200 p-6 opacity-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
            <span className="text-slate-400 font-bold">+</span>
          </div>
          <div>
            <h2 className="font-semibold text-slate-400">Mais integrações em breve</h2>
            <p className="text-sm text-slate-300">Later, Meta Business Suite, Hootsuite...</p>
          </div>
        </div>
      </div>
    </div>
  );
}
