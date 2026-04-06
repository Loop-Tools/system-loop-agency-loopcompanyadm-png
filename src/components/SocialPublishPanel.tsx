"use client";
import { useState, useEffect } from "react";
import { CheckCircle2, Send, RefreshCw, BarChart3, ChevronDown, AlertCircle, Loader2, ExternalLink } from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";
import { showToast } from "@/lib/toast";

const PLATFORM_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  INSTAGRAM: { label: "Instagram", color: "#E4405F", icon: "IG" },
  TIKTOK:    { label: "TikTok",    color: "#000000", icon: "TT" },
  YOUTUBE:   { label: "YouTube",   color: "#FF0000", icon: "YT" },
  LINKEDIN:  { label: "LinkedIn",  color: "#0A66C2", icon: "IN" },
};

interface SocialAccount {
  id: string;
  platform: string;
  accountName: string;
  accountAvatar: string | null;
  tokenExpiresAt: string | null;
}

interface SocialPost {
  id: string;
  socialAccountId: string;
  platformPostId: string | null;
  status: string;
  publishedAt: string | null;
  scheduledAt: string | null;
  errorMessage: string | null;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  views: number;
  engagementRate: number;
  insightsUpdatedAt: string | null;
  socialAccount: { platform: string; accountName: string };
}

interface PostInsights {
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  views: number;
  engagementRate: number;
}

interface Props {
  contentId: string;
  clientId: string;
  contentStatus: string;
  isAdmin: boolean;
}

export default function SocialPublishPanel({ contentId, clientId, contentStatus, isAdmin }: Props) {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [insightsOpen, setInsightsOpen] = useState<string | null>(null);
  const [refreshingInsights, setRefreshingInsights] = useState<string | null>(null);
  const [postInsights, setPostInsights] = useState<Record<string, PostInsights>>({});

  useEffect(() => {
    loadData();
  }, [contentId, clientId]);

  async function loadData() {
    setLoading(true);
    const [accountsRes, postsRes] = await Promise.all([
      fetch(`/api/social/accounts?clientId=${clientId}`).then(r => r.json()).catch(() => []),
      fetch(`/api/social/posts?contentId=${contentId}`).then(r => r.json()).catch(() => []),
    ]);
    setAccounts(Array.isArray(accountsRes) ? accountsRes : []);
    setPosts(Array.isArray(postsRes) ? postsRes : []);
    setLoading(false);
  }

  function toggleAccount(id: string) {
    setSelectedAccounts(prev =>
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  }

  async function handlePublish() {
    if (selectedAccounts.length === 0) return;
    setPublishing(true);
    try {
      const res = await fetch("/api/social/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId, socialAccountIds: selectedAccounts }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao publicar");

      const results = data.results || [];
      const successes = results.filter((r: any) => r.success);
      const failures = results.filter((r: any) => r.error);

      if (successes.length > 0) {
        showToast(`Publicado em ${successes.length} rede${successes.length > 1 ? "s" : ""}!`, "success");
      }
      if (failures.length > 0) {
        showToast(`Erro em ${failures.length}: ${failures[0].error}`, "error");
      }

      setSelectedAccounts([]);
      await loadData();
    } catch (e: any) {
      showToast(e.message || "Erro ao publicar", "error");
    } finally {
      setPublishing(false);
    }
  }

  async function refreshPostInsights(postId: string) {
    setRefreshingInsights(postId);
    try {
      const res = await fetch(`/api/social/insights/${postId}?type=post`);
      if (res.ok) {
        const data = await res.json();
        setPostInsights(prev => ({ ...prev, [postId]: data }));
      }
    } catch {}
    setRefreshingInsights(null);
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-center py-4">
          <LoopSpinner className="w-5 h-5" style={{ color: "#e67efa" }} />
        </div>
      </div>
    );
  }

  // No social accounts connected for this client
  if (accounts.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
        <h3 className="font-semibold text-[#1a0d2c] mb-2 flex items-center gap-2">
          <Send className="w-4 h-4" /> Redes Sociais
        </h3>
        <p className="text-xs text-slate-400 mb-3">Nenhuma rede conectada para este cliente.</p>
        {isAdmin && (
          <a href="/dashboard/integrations" className="flex items-center gap-1.5 text-xs font-semibold hover:opacity-70 transition-opacity" style={{ color: "#e67efa" }}>
            <ExternalLink className="w-3 h-3" /> Conectar redes
          </a>
        )}
      </div>
    );
  }

  // Separate accounts that already have published posts vs not
  const publishedAccountIds = new Set(posts.filter(p => p.status === "PUBLISHED" || p.status === "SCHEDULED").map(p => p.socialAccountId));
  const unpublishedAccounts = accounts.filter(a => !publishedAccountIds.has(a.id));
  const canPublish = ["CLIENT_APPROVED", "APPROVED", "SCHEDULED", "PUBLISHED"].includes(contentStatus);

  return (
    <div className="space-y-4">
      {/* Published posts with insights */}
      {posts.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100">
            <h3 className="font-semibold text-[#1a0d2c] text-sm flex items-center gap-2">
              <BarChart3 className="w-4 h-4" /> Publicações & Insights
            </h3>
          </div>
          <div className="divide-y divide-slate-50">
            {posts.map(post => {
              const platform = PLATFORM_CONFIG[post.socialAccount.platform] || { label: post.socialAccount.platform, color: "#666", icon: "?" };
              const isOpen = insightsOpen === post.id;
              const insights = postInsights[post.id];
              const statusColor = post.status === "PUBLISHED" ? "#22c55e" : post.status === "SCHEDULED" ? "#3b82f6" : post.status === "FAILED" ? "#ef4444" : "#94a3b8";
              const statusLabel = post.status === "PUBLISHED" ? "Publicado" : post.status === "SCHEDULED" ? "Agendado" : post.status === "FAILED" ? "Erro" : "Pendente";

              return (
                <div key={post.id}>
                  <div className="px-4 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: platform.color }}>
                      <span className="text-white font-bold text-xs">{platform.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{post.socialAccount.accountName}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-medium px-1.5 py-0.5 rounded" style={{ background: `${statusColor}15`, color: statusColor }}>{statusLabel}</span>
                        {post.publishedAt && (
                          <span className="text-xs text-slate-400">
                            {new Date(post.publishedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        )}
                      </div>
                    </div>

                    {post.status === "PUBLISHED" && (
                      <button onClick={() => { setInsightsOpen(isOpen ? null : post.id); if (!isOpen && !insights) refreshPostInsights(post.id); }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#1a0d2c] hover:bg-slate-100 transition-colors">
                        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    )}

                    {post.status === "FAILED" && post.errorMessage && (
                      <span className="text-xs text-red-500 max-w-[140px] truncate" title={post.errorMessage}>{post.errorMessage}</span>
                    )}
                  </div>

                  {/* Insights expanded */}
                  {isOpen && post.status === "PUBLISHED" && (
                    <div className="px-4 pb-4">
                      {refreshingInsights === post.id ? (
                        <div className="flex justify-center py-3">
                          <LoopSpinner className="w-4 h-4" style={{ color: "#e67efa" }} />
                        </div>
                      ) : insights ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-3 gap-2">
                            <MetricCard label="Likes" value={insights.likes} />
                            <MetricCard label="Comentários" value={insights.comments} />
                            <MetricCard label="Shares" value={insights.shares} />
                            <MetricCard label="Alcance" value={insights.reach} />
                            <MetricCard label="Impressões" value={insights.impressions} />
                            <MetricCard label={post.socialAccount.platform === "YOUTUBE" || post.socialAccount.platform === "TIKTOK" ? "Views" : "Saves"} value={post.socialAccount.platform === "YOUTUBE" || post.socialAccount.platform === "TIKTOK" ? insights.views : insights.saves} />
                          </div>
                          {insights.engagementRate > 0 && (
                            <div className="bg-slate-50 rounded-lg px-3 py-2 text-center">
                              <span className="text-xs text-slate-500">Engagement: </span>
                              <span className="text-sm font-bold" style={{ color: "#e67efa" }}>{insights.engagementRate.toFixed(1)}%</span>
                            </div>
                          )}
                          <button onClick={() => refreshPostInsights(post.id)}
                            className="w-full flex items-center justify-center gap-1 text-xs text-slate-400 hover:text-[#e67efa] py-1 transition-colors">
                            <RefreshCw className="w-3 h-3" /> Atualizar métricas
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 text-center py-3">Métricas indisponíveis</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Publish to new accounts */}
      {canPublish && unpublishedAccounts.length > 0 && isAdmin && (
        <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(230,127,250,0.3)" }}>
          <div className="px-5 py-4" style={{ background: "linear-gradient(135deg, #1a0d2c 0%, #2d1650 100%)" }}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "rgba(230,127,250,0.2)" }}>
                <Send className="w-4 h-4" style={{ color: "#e67efa" }} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Publicar nas redes</h3>
                <p className="text-[11px]" style={{ color: "rgba(255,255,255,0.5)" }}>Selecione onde publicar</p>
              </div>
            </div>
          </div>

          <div className="p-4 bg-white space-y-3">
            {unpublishedAccounts.map(account => {
              const platform = PLATFORM_CONFIG[account.platform] || { label: account.platform, color: "#666", icon: "?" };
              const isSelected = selectedAccounts.includes(account.id);
              const expired = account.tokenExpiresAt && new Date(account.tokenExpiresAt) < new Date();

              return (
                <label key={account.id}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected ? "border-[#e67efa] bg-[rgba(230,127,250,0.04)]" : "border-slate-200 hover:border-slate-300"
                  } ${expired ? "opacity-50" : ""}`}>
                  <input type="checkbox" checked={isSelected} onChange={() => !expired && toggleAccount(account.id)} disabled={!!expired}
                    className="rounded border-slate-300 text-[#e67efa] focus:ring-[#e67efa]" />
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: platform.color }}>
                    <span className="text-white font-bold text-[10px]">{platform.icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-slate-800 truncate block">{account.accountName}</span>
                    <span className="text-xs text-slate-400">{platform.label}</span>
                  </div>
                  {expired && (
                    <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Expirado</span>
                  )}
                </label>
              );
            })}

            <button onClick={handlePublish} disabled={publishing || selectedAccounts.length === 0}
              className="w-full flex items-center justify-center gap-2 font-bold py-3 rounded-xl text-sm disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-[0.99]"
              style={{ background: "linear-gradient(135deg, #e67efa 0%, #b870fc 100%)", color: "#1a0d2c", boxShadow: "0 4px 14px rgba(230,127,250,0.35)" }}>
              {publishing ? (
                <><LoopSpinner className="w-4 h-4" /> Publicando...</>
              ) : (
                <><Send className="w-4 h-4" /> Publicar em {selectedAccounts.length || "..."} rede{selectedAccounts.length !== 1 ? "s" : ""}</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-slate-50 rounded-lg px-2.5 py-2 text-center">
      <p className="text-sm font-bold text-[#1a0d2c]">{formatNum(value)}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  );
}

function formatNum(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}
