"use client";
import { useState, useRef } from "react";
import { Download, X, TrendingUp, Users, Clock, BarChart2, ChevronRight } from "lucide-react";

interface Client { id: string; name: string; }

const BASE_NETWORKS = [
  { network: "Instagram", color: "#e1306c", bg: "#fff0f5" },
  { network: "Facebook",  color: "#1877f2", bg: "#f0f4ff" },
  { network: "TikTok",    color: "#010101", bg: "#f5f5f5" },
  { network: "LinkedIn",  color: "#0a66c2", bg: "#eef4ff" },
];

function generateData(clientIndex: number) {
  const seed = (clientIndex + 1) * 7;
  return BASE_NETWORKS.map((n, i) => {
    const base = {
      ...n,
      reach:          Math.round((8000  + seed * 800  + i * 1200) * (1 + clientIndex * 0.3)),
      impressions:    Math.round((20000 + seed * 1200 + i * 2000) * (1 + clientIndex * 0.3)),
      profileVisits:  Math.round((400   + seed * 60   + i * 80)   * (1 + clientIndex * 0.2)),
      likes:          Math.round((300   + seed * 50   + i * 120)  * (1 + clientIndex * 0.25)),
      comments:       Math.round((40    + seed * 8    + i * 15)   * (1 + clientIndex * 0.15)),
      shares:         Math.round((30    + seed * 10   + i * 20)   * (1 + clientIndex * 0.2)),
      engagementRate: parseFloat((3.5 + (seed % 5) + i * 1.2 - clientIndex * 0.3).toFixed(1)),
    };
    // Advanced metrics
    const f = clientIndex + i + 1;
    return {
      ...base,
      followers:      Math.round((5000  + f * 1800)),
      followersGrowth: parseFloat((1.2 + f * 0.4).toFixed(1)),
      saves:          Math.round((80 + seed * 12 + i * 30)),
      videoViews:     n.network === "TikTok" || n.network === "Instagram" ? Math.round((15000 + f * 3200)) : 0,
      weeklyTrend: [42, 55, 48, 61, 70, 65, 80].map((v, wi) => Math.round(v * (1 + f * 0.05) + wi * seed)),
      topPostReach: Math.round(base.reach * 2.3),
      demographics: {
        "18–24": Math.round(18 + f * 2),
        "25–34": Math.round(32 + f),
        "35–44": Math.round(24 - f),
        "45+":   Math.round(26 - f * 2),
      },
      bestTimes: n.network === "Instagram" ? ["19h–21h", "12h–14h"] :
                 n.network === "TikTok"    ? ["20h–23h", "07h–09h"] :
                 n.network === "Facebook"  ? ["13h–15h", "18h–20h"] :
                                             ["08h–10h", "17h–19h"],
      contentTypes: n.network === "Instagram"
        ? [{ type: "Reels", pct: 52 }, { type: "Carrossel", pct: 30 }, { type: "Foto", pct: 18 }]
        : n.network === "TikTok"
        ? [{ type: "Vídeo curto", pct: 85 }, { type: "Lives", pct: 15 }]
        : n.network === "Facebook"
        ? [{ type: "Vídeo", pct: 45 }, { type: "Imagem", pct: 35 }, { type: "Link", pct: 20 }]
        : [{ type: "Artigo", pct: 50 }, { type: "Imagem", pct: 30 }, { type: "Vídeo", pct: 20 }],
    };
  });
}

const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

interface Props { clients: Client[]; isInternal: boolean; }

export default function InsightsClient({ clients, isInternal }: Props) {
  const [selectedId, setSelectedId] = useState<string>(clients[0]?.id || "");
  const [activeNetwork, setActiveNetwork] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const clientIndex = clients.findIndex((c) => c.id === selectedId);
  const socialData = generateData(Math.max(0, clientIndex));
  const selectedClient = clients.find((c) => c.id === selectedId);
  const activeData = socialData.find((s) => s.network === activeNetwork);

  function handlePrint() {
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) return;

    const networksHtml = socialData.map((s) => `
      <div class="net-card">
        <div class="net-header">
          <span class="dot" style="background:${s.color}"></span>
          <span class="net-title">${s.network}</span>
          <span class="net-eng" style="color:${s.color}">${s.engagementRate}% engajamento</span>
        </div>

        <div class="section-title">Métricas principais</div>
        <div class="stats6">
          ${[
            ["Alcance",     s.reach.toLocaleString("pt-BR")],
            ["Impressões",  s.impressions.toLocaleString("pt-BR")],
            ["Visitas",     s.profileVisits.toLocaleString("pt-BR")],
            ["Curtidas",    s.likes.toLocaleString("pt-BR")],
            ["Comentários", s.comments.toLocaleString("pt-BR")],
            ["Partilhas",   s.shares.toLocaleString("pt-BR")],
          ].map(([l,v]) => `<div class="stat" style="background:${s.bg}"><div class="stat-label">${l}</div><div class="stat-value">${v}</div></div>`).join("")}
        </div>

        <div class="two-col">
          <div>
            <div class="section-title">KPIs avançados</div>
            <table class="kpi-table">
              <tr><td>Seguidores</td><td><b>${s.followers.toLocaleString("pt-BR")}</b></td></tr>
              <tr><td>Crescimento mensal</td><td><b>+${s.followersGrowth}%</b></td></tr>
              <tr><td>Melhor alcance (post)</td><td><b>${s.topPostReach.toLocaleString("pt-BR")}</b></td></tr>
              <tr><td>Saves</td><td><b>${s.saves.toLocaleString("pt-BR")}</b></td></tr>
              ${s.videoViews > 0 ? `<tr><td>Visualizações de vídeo</td><td><b>${s.videoViews.toLocaleString("pt-BR")}</b></td></tr>` : ""}
            </table>

            <div class="section-title" style="margin-top:12px">Melhores horários</div>
            <div>${s.bestTimes.map(t => `<span class="badge" style="background:${s.color}22;color:${s.color}">${t}</span>`).join(" ")}</div>
          </div>

          <div>
            <div class="section-title">Faixa etária</div>
            ${Object.entries(s.demographics).map(([age, pct]) => `
              <div class="demo-row">
                <span>${age}</span>
                <div class="bar-bg"><div class="bar-fill" style="width:${pct}%;background:${s.color}"></div></div>
                <span>${pct}%</span>
              </div>`).join("")}

            <div class="section-title" style="margin-top:12px">Tipos de conteúdo</div>
            ${s.contentTypes.map(({type, pct}) => `
              <div class="demo-row">
                <span>${type}</span>
                <div class="bar-bg"><div class="bar-fill" style="width:${pct}%;background:${s.color}"></div></div>
                <span>${pct}%</span>
              </div>`).join("")}
          </div>
        </div>

        <div class="section-title">Alcance — últimos 7 dias</div>
        <div class="trend-bars">
          ${s.weeklyTrend.map((v, i) => {
            const max = Math.max(...s.weeklyTrend);
            const pct = Math.round((v / max) * 100);
            const days = ["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
            return `<div class="trend-col">
              <div class="trend-val">${v > 999 ? (v/1000).toFixed(1)+"k" : v}</div>
              <div class="trend-fill" style="height:${pct}%;background:${s.color}cc"></div>
              <div class="trend-day">${days[i]}</div>
            </div>`;
          }).join("")}
        </div>
      </div>
    `).join("");

    win.document.write(`
      <html><head><title>Relatório de Insights – ${selectedClient?.name || "Loop"}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, sans-serif; padding: 32px; color: #1a0d2c; font-size: 13px; }
        h1 { font-size: 24px; font-weight: 900; margin-bottom: 4px; }
        .subtitle { color: #888; font-size: 12px; margin-bottom: 8px; }
        .badge-demo { display: inline-block; background: rgba(230,127,250,0.15); color: #e67efa; font-size: 10px; padding: 2px 8px; border-radius: 99px; margin-bottom: 28px; }
        .net-card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px; page-break-inside: avoid; }
        .net-header { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; }
        .dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
        .net-title { font-weight: 900; font-size: 16px; }
        .net-eng { margin-left: auto; font-weight: 700; font-size: 13px; }
        .section-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: #94a3b8; margin: 12px 0 6px; }
        .stats6 { display: grid; grid-template-columns: repeat(6,1fr); gap: 6px; margin-bottom: 4px; }
        .stat { border-radius: 8px; padding: 8px 4px; text-align: center; }
        .stat-label { font-size: 9px; color: #64748b; margin-bottom: 2px; }
        .stat-value { font-size: 12px; font-weight: 700; }
        .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 4px; }
        .kpi-table { width: 100%; border-collapse: collapse; font-size: 12px; }
        .kpi-table td { padding: 4px 0; border-bottom: 1px solid #f1f5f9; }
        .kpi-table td:first-child { color: #64748b; }
        .kpi-table td:last-child { text-align: right; }
        .badge { display: inline-block; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 99px; margin-right: 4px; }
        .demo-row { display: flex; align-items: center; gap: 6px; font-size: 11px; margin-bottom: 5px; }
        .demo-row span:first-child { width: 64px; color: #64748b; flex-shrink: 0; }
        .demo-row span:last-child { width: 30px; text-align: right; font-weight: 700; flex-shrink: 0; }
        .bar-bg { flex: 1; height: 6px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
        .bar-fill { height: 6px; border-radius: 99px; }
        .trend-bars { display: flex; align-items: flex-end; gap: 4px; height: 70px; margin-top: 4px; }
        .trend-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; height: 100%; justify-content: flex-end; }
        .trend-val { font-size: 8px; color: #94a3b8; }
        .trend-fill { width: 100%; border-radius: 2px 2px 0 0; min-height: 4px; }
        .trend-day { font-size: 8px; color: #94a3b8; }
        .footer { margin-top: 32px; font-size: 10px; color: #aaa; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 12px; }
        @media print { body { padding: 16px; } }
      </style></head><body>
      <h1>Relatório de Insights</h1>
      <p class="subtitle">${selectedClient?.name || ""} · Desempenho nas redes sociais</p>
      <span class="badge-demo">Dados demonstrativos</span>
      ${networksHtml}
      <div class="footer">Gerado por Loop · ${new Date().toLocaleDateString("pt-BR")}</div>
      </body></html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 500);
  }

  return (
    <div>
      {/* Demo data notice */}
      <div className="mb-4 px-4 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-center gap-2">
        <span>⚠️</span>
        <span>Os dados apresentados são demonstrativos. Integração com dados reais em breve.</span>
      </div>

      {/* Client tabs */}
      {isInternal && clients.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-6 overflow-x-auto pb-1">
          {clients.map((c) => (
            <button key={c.id} onClick={() => setSelectedId(c.id)}
              className="px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all"
              style={selectedId === c.id ? { background: "#e67efa", color: "#1a0d2c" } : { background: "#f1f5f9", color: "#64748b" }}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Network cards */}
      <div ref={printRef} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {socialData.map((s) => (
          <button key={s.network} onClick={() => setActiveNetwork(s.network)}
            className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 card text-left w-full transition-all hover:shadow-md hover:-translate-y-0.5 group"
            style={{ borderColor: "transparent", outline: "none" }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = s.color + "44")}
            onMouseLeave={e => (e.currentTarget.style.borderColor = "transparent")}>
            <div className="flex items-center gap-2 mb-4 card-header">
              <div className="w-3 h-3 rounded-full flex-shrink-0 dot" style={{ background: s.color }} />
              <span className="font-semibold text-[#1a0d2c] card-title">{s.network}</span>
              <span className="ml-auto text-sm font-bold eng flex items-center gap-1" style={{ color: s.color }}>
                {s.engagementRate}% eng.
                <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 stats">
              {[
                { label: "Alcance",     value: s.reach.toLocaleString("pt-BR") },
                { label: "Impressões",  value: s.impressions.toLocaleString("pt-BR") },
                { label: "Visitas",     value: s.profileVisits.toLocaleString("pt-BR") },
                { label: "Curtidas",    value: s.likes.toLocaleString("pt-BR") },
                { label: "Comentários", value: s.comments.toLocaleString("pt-BR") },
                { label: "Partilhas",   value: s.shares.toLocaleString("pt-BR") },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-lg p-2 text-center stat" style={{ background: s.bg }}>
                  <p className="text-xs text-slate-500 mb-0.5 stat-label">{label}</p>
                  <p className="text-sm font-bold text-[#1a0d2c] stat-value">{value}</p>
                </div>
              ))}
            </div>
            <p className="text-xs mt-3 text-slate-400 text-right">Clique para ver detalhes →</p>
          </button>
        ))}
      </div>

      {/* Download */}
      <div className="mt-6 flex justify-end">
        <button onClick={handlePrint}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-opacity hover:opacity-90"
          style={{ background: "#1a0d2c", color: "#e67efa" }}>
          <Download className="w-4 h-4" />
          Baixar relatório PDF
        </button>
      </div>

      {/* Advanced modal */}
      {activeData && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setActiveNetwork(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            {/* Modal header */}
            <div className="flex items-center gap-3 p-6 border-b border-slate-100">
              <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ background: activeData.color }} />
              <h2 className="font-bold text-[#1a0d2c] text-lg">{activeData.network} — Insights Avançados</h2>
              {selectedClient && <span className="text-sm text-slate-400 ml-auto mr-8">{selectedClient.name}</span>}
              <button onClick={() => setActiveNetwork(null)} className="text-slate-400 hover:text-slate-600 ml-auto">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* KPI row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Seguidores",      value: activeData.followers.toLocaleString("pt-BR"), icon: <Users className="w-4 h-4" />, sub: `+${activeData.followersGrowth}% este mês` },
                  { label: "Eng. Rate",       value: `${activeData.engagementRate}%`,              icon: <TrendingUp className="w-4 h-4" />, sub: "taxa de engajamento" },
                  { label: "Melhor post",     value: activeData.topPostReach.toLocaleString("pt-BR"), icon: <BarChart2 className="w-4 h-4" />, sub: "alcance máximo" },
                  { label: "Saves",           value: activeData.saves.toLocaleString("pt-BR"),     icon: <Download className="w-4 h-4" />, sub: "conteúdos salvos" },
                ].map(({ label, value, icon, sub }) => (
                  <div key={label} className="rounded-xl p-4 border border-slate-100">
                    <div className="flex items-center gap-1.5 mb-1" style={{ color: activeData.color }}>
                      {icon}
                      <span className="text-xs font-medium text-slate-500">{label}</span>
                    </div>
                    <p className="text-xl font-bold text-[#1a0d2c]">{value}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
                  </div>
                ))}
              </div>

              {/* Weekly trend bar chart */}
              <div className="bg-slate-50 rounded-xl p-4">
                <h3 className="text-sm font-semibold text-[#1a0d2c] mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" style={{ color: activeData.color }} />
                  Alcance — últimos 7 dias
                </h3>
                <div className="flex items-end gap-2 h-24">
                  {activeData.weeklyTrend.map((v, i) => {
                    const max = Math.max(...activeData.weeklyTrend);
                    const pct = Math.round((v / max) * 100);
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[9px] text-slate-400">{v > 999 ? (v/1000).toFixed(1)+"k" : v}</span>
                        <div className="w-full rounded-t-sm transition-all" style={{ height: `${pct}%`, background: activeData.color + "cc", minHeight: 4 }} />
                        <span className="text-[9px] text-slate-400">{DAYS[i]}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Demographics */}
                <div className="rounded-xl border border-slate-100 p-4">
                  <h3 className="text-sm font-semibold text-[#1a0d2c] mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4" style={{ color: activeData.color }} />
                    Faixa etária
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(activeData.demographics).map(([age, pct]) => (
                      <div key={age}>
                        <div className="flex justify-between text-xs mb-0.5">
                          <span className="text-slate-600">{age}</span>
                          <span className="font-semibold text-[#1a0d2c]">{pct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100">
                          <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: activeData.color }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Best times + content types */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-100 p-4">
                    <h3 className="text-sm font-semibold text-[#1a0d2c] mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4" style={{ color: activeData.color }} />
                      Melhores horários
                    </h3>
                    <div className="flex gap-2 flex-wrap">
                      {activeData.bestTimes.map((t) => (
                        <span key={t} className="text-sm font-semibold px-3 py-1 rounded-full"
                          style={{ background: activeData.color + "20", color: activeData.color }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-100 p-4">
                    <h3 className="text-sm font-semibold text-[#1a0d2c] mb-2 flex items-center gap-2">
                      <BarChart2 className="w-4 h-4" style={{ color: activeData.color }} />
                      Tipos de conteúdo
                    </h3>
                    <div className="space-y-1.5">
                      {activeData.contentTypes.map(({ type, pct }) => (
                        <div key={type} className="flex items-center gap-2 text-xs">
                          <span className="w-24 text-slate-600 truncate">{type}</span>
                          <div className="flex-1 h-1.5 rounded-full bg-slate-100">
                            <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: activeData.color }} />
                          </div>
                          <span className="font-semibold text-[#1a0d2c] w-8 text-right">{pct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {activeData.videoViews > 0 && (
                <div className="rounded-xl p-4 flex items-center gap-4" style={{ background: activeData.bg }}>
                  <div>
                    <p className="text-xs text-slate-500 mb-0.5">Visualizações de vídeo</p>
                    <p className="text-2xl font-bold text-[#1a0d2c]">{activeData.videoViews.toLocaleString("pt-BR")}</p>
                  </div>
                  <div className="ml-auto text-right">
                    <p className="text-xs text-slate-500 mb-0.5">Média por post</p>
                    <p className="text-xl font-bold" style={{ color: activeData.color }}>
                      {Math.round(activeData.videoViews / 8).toLocaleString("pt-BR")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
