"use client";
import { useState, useEffect } from "react";
import { CheckCircle2, Link2Off, ChevronDown, ExternalLink, BarChart3, Users } from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

const PLATFORMS = [
  { key: "INSTAGRAM", label: "Instagram", color: "#E4405F", icon: "IG" },
  { key: "TIKTOK",    label: "TikTok",    color: "#000000", icon: "TT" },
  { key: "YOUTUBE",   label: "YouTube",   color: "#FF0000", icon: "YT" },
  { key: "LINKEDIN",  label: "LinkedIn",  color: "#0A66C2", icon: "IN" },
];

interface SocialAccount {
  id: string;
  platform: string;
  accountName: string;
  accountAvatar: string | null;
  platformUserId: string;
  tokenExpiresAt: string | null;
  active: boolean;
  createdAt: string;
  client: { id: string; name: string };
}

interface Client {
  id: string;
  name: string;
  email: string;
}

interface AccountInsights {
  followers: number;
  followersGrowth: number;
  impressions: number;
  reach: number;
  profileViews: number;
}

export default function IntegrationsClient({ clients }: { clients: Client[] }) {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState<string>("");
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const [insightsOpen, setInsightsOpen] = useState<string | null>(null);
  const [insights, setInsights] = useState<Record<string, AccountInsights>>({});
  const [insightsLoading, setInsightsLoading] = useState<string | null>(null);

  // Check URL params for success/error feedback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get("success");
    const error = params.get("error");
    const clientId = params.get("clientId");
    if (success) {
      if (clientId) setSelectedClient(clientId);
      // Clean URL
      window.history.replaceState({}, "", window.location.pathname);
    }
    if (error) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [selectedClient]);

  async function loadAccounts() {
    setLoading(true);
    const url = selectedClient
      ? `/api/social/accounts?clientId=${selectedClient}`
      : "/api/social/accounts";
    const res = await fetch(url);
    const data = await res.json();
    setAccounts(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  async function handleConnect(platform: string) {
    if (!selectedClient) return;
    window.location.href = `/api/social/connect?platform=${platform}&clientId=${selectedClient}`;
  }

  async function handleDisconnect(accountId: string) {
    setDisconnecting(accountId);
    await fetch(`/api/social/accounts/${accountId}`, { method: "DELETE" });
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
    setDisconnecting(null);
  }

  async function loadInsights(accountId: string) {
    if (insightsOpen === accountId) { setInsightsOpen(null); return; }
    setInsightsOpen(accountId);
    if (insights[accountId]) return; // Already loaded

    setInsightsLoading(accountId);
    try {
      const res = await fetch(`/api/social/insights/${accountId}?type=account&days=30`);
      if (res.ok) {
        const data = await res.json();
        setInsights((prev) => ({ ...prev, [accountId]: data }));
      }
    } catch {}
    setInsightsLoading(null);
  }

  const connectedPlatforms = new Set(accounts.map((a) => a.platform));

  return (
    <div className="max-w-3xl space-y-6">
      {/* Client Selector */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center gap-3 mb-3">
          <Users className="w-5 h-5 text-slate-500" />
          <h2 className="font-semibold text-slate-800">Selecione o cliente</h2>
        </div>
        <select
          value={selectedClient}
          onChange={(e) => setSelectedClient(e.target.value)}
          className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e67efa] bg-white"
        >
          <option value="">Todos os clientes</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
          ))}
        </select>
      </div>

      {/* Connected Accounts */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <LoopSpinner className="w-6 h-6" style={{ color: "#e67efa" }} />
        </div>
      ) : (
        <>
          {accounts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Contas conectadas</h3>
              {accounts.map((account) => {
                const platform = PLATFORMS.find((p) => p.key === account.platform);
                const expired = account.tokenExpiresAt && new Date(account.tokenExpiresAt) < new Date();
                const isInsightsOpen = insightsOpen === account.id;
                const accountInsights = insights[account.id];

                return (
                  <div key={account.id} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="flex items-center gap-4 p-4">
                      {/* Platform icon */}
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: platform?.color || "#666" }}>
                        <span className="text-white font-bold text-sm">{platform?.icon || "?"}</span>
                      </div>

                      {/* Account info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-slate-800 truncate">{account.accountName}</span>
                          {expired && (
                            <span className="text-xs bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full">Token expirado</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-slate-400">{platform?.label}</span>
                          {!selectedClient && (
                            <span className="text-xs text-slate-400">• {account.client.name}</span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        <button onClick={() => loadInsights(account.id)}
                          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors">
                          <BarChart3 className="w-3.5 h-3.5" />
                          Insights
                          <ChevronDown className={`w-3 h-3 transition-transform ${isInsightsOpen ? "rotate-180" : ""}`} />
                        </button>

                        {expired && (
                          <button onClick={() => handleConnect(account.platform)}
                            className="text-xs px-3 py-1.5 rounded-lg font-semibold transition-opacity hover:opacity-80"
                            style={{ background: "#e67efa", color: "#1a0d2c" }}>
                            Reconectar
                          </button>
                        )}

                        <button onClick={() => handleDisconnect(account.id)}
                          disabled={disconnecting === account.id}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50">
                          <Link2Off className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Insights panel */}
                    {isInsightsOpen && (
                      <div className="border-t border-slate-100 px-4 py-4 bg-slate-50/50">
                        {insightsLoading === account.id ? (
                          <div className="flex items-center justify-center py-6">
                            <LoopSpinner className="w-5 h-5" style={{ color: "#e67efa" }} />
                          </div>
                        ) : accountInsights ? (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <InsightCard label="Seguidores" value={formatNumber(accountInsights.followers)} />
                            <InsightCard label="Crescimento" value={`${accountInsights.followersGrowth >= 0 ? "+" : ""}${formatNumber(accountInsights.followersGrowth)}`}
                              color={accountInsights.followersGrowth >= 0 ? "#22c55e" : "#ef4444"} />
                            <InsightCard label="Impressões" value={formatNumber(accountInsights.impressions)} />
                            <InsightCard label="Alcance" value={formatNumber(accountInsights.reach)} />
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400 text-center py-4">Não foi possível carregar insights</p>
                        )}
                        <p className="text-xs text-slate-400 mt-3 text-center">Últimos 30 dias</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Connect new platforms */}
          {selectedClient && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                {accounts.length > 0 ? "Conectar mais redes" : "Conectar redes sociais"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PLATFORMS.filter((p) => !connectedPlatforms.has(p.key)).map((platform) => (
                  <button key={platform.key}
                    onClick={() => handleConnect(platform.key)}
                    className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-sm p-4 flex items-center gap-3 transition-all hover:shadow-md group">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105"
                      style={{ background: platform.color }}>
                      <span className="text-white font-bold text-sm">{platform.icon}</span>
                    </div>
                    <div className="text-left">
                      <span className="font-semibold text-sm text-slate-800">Conectar {platform.label}</span>
                      <p className="text-xs text-slate-400">Publicação + Insights</p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-300 ml-auto" />
                  </button>
                ))}
              </div>

              {connectedPlatforms.size === PLATFORMS.length && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                  <CheckCircle2 className="w-6 h-6 text-green-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-green-700">Todas as redes conectadas!</p>
                </div>
              )}
            </div>
          )}

          {!selectedClient && accounts.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
              <p className="text-slate-500 text-sm">Selecione um cliente para conectar as redes sociais</p>
            </div>
          )}
        </>
      )}

      {/* Environment vars info */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-500">
        <p className="font-semibold text-slate-600 mb-2">Variáveis de ambiente necessárias:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
          <span>• <code>META_APP_ID</code> / <code>META_APP_SECRET</code> — Instagram</span>
          <span>• <code>TIKTOK_CLIENT_KEY</code> / <code>TIKTOK_CLIENT_SECRET</code> — TikTok</span>
          <span>• <code>GOOGLE_CLIENT_ID</code> / <code>GOOGLE_CLIENT_SECRET</code> — YouTube</span>
          <span>• <code>LINKEDIN_CLIENT_ID</code> / <code>LINKEDIN_CLIENT_SECRET</code> — LinkedIn</span>
        </div>
      </div>
    </div>
  );
}

function InsightCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="bg-white rounded-lg border border-slate-100 p-3 text-center">
      <p className="text-lg font-bold" style={{ color: color || "#1a0d2c" }}>{value}</p>
      <p className="text-xs text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}

function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}
