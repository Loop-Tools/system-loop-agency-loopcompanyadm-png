"use client";
import { useState, useEffect } from "react";
import { Users, TrendingUp, DollarSign, Target, ThumbsUp, ThumbsDown, BarChart3, Wallet } from "lucide-react";
import LoopSpinner from "@/components/LoopSpinner";

interface Metrics {
  totalContacts: number;
  leadsThisMonth: number;
  conversionRate: number;
  pipelineValue: number;
  wonThisMonth: { count: number; value: number };
  lostThisMonth: number;
  byStage: Record<string, number>;
  totalInvestment: number;
  cac: number;
}

const STAGE_LABELS: Record<string, string> = {
  LEAD: "Lead", CONTACTO: "Contacto", PROPOSTA: "Proposta",
  NEGOCIACAO: "Negociação", FECHADO_GANHO: "Fechado ✓", FECHADO_PERDIDO: "Perdido",
};
const STAGE_COLORS: Record<string, string> = {
  LEAD: "#94a3b8", CONTACTO: "#3b82f6", PROPOSTA: "#8b5cf6",
  NEGOCIACAO: "#f59e0b", FECHADO_GANHO: "#22c55e", FECHADO_PERDIDO: "#ef4444",
};

function formatCurrency(v: number) {
  return v.toLocaleString("pt-PT", { style: "currency", currency: "EUR" });
}

export default function CrmDashboardClient() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/crm/dashboard")
      .then(r => r.json())
      .then(setMetrics)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <LoopSpinner className="w-6 h-6 text-[#e67efa]" />
    </div>
  );

  if (!metrics) return null;

  const stats = [
    { label: "Total Contactos", value: metrics.totalContacts, icon: Users, color: "#8b5cf6" },
    { label: "Leads este mês", value: metrics.leadsThisMonth, icon: Target, color: "#3b82f6" },
    { label: "Taxa de Conversão", value: `${metrics.conversionRate}%`, icon: TrendingUp, color: "#22c55e" },
    { label: "Pipeline Total", value: formatCurrency(metrics.pipelineValue), icon: DollarSign, color: "#f59e0b" },
    { label: "Ganhos este mês", value: `${metrics.wonThisMonth.count} (${formatCurrency(metrics.wonThisMonth.value)})`, icon: ThumbsUp, color: "#22c55e" },
    { label: "Perdidos este mês", value: metrics.lostThisMonth, icon: ThumbsDown, color: "#ef4444" },
    { label: "Invest. Tráfego", value: formatCurrency(metrics.totalInvestment), icon: Wallet, color: "#f97316" },
    { label: "CAC", value: metrics.cac > 0 ? formatCurrency(metrics.cac) : "—", icon: TrendingUp, color: "#ec4899", tooltip: "Custo de Aquisição do Cliente = Investimento total / Clientes ganhos" },
  ] as const;

  const totalInPipeline = Object.values(metrics.byStage).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>Dashboard de Vendas</h1>
        <p className="text-slate-500 text-sm mt-1">Visão geral do pipeline comercial</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm"
              title={"tooltip" in stat ? (stat as any).tooltip : undefined}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-slate-500">{stat.label}</span>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${stat.color}15` }}>
                  <Icon className="w-4 h-4" style={{ color: stat.color }} />
                </div>
              </div>
              <p className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Pipeline distribution */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-slate-400" />
          <h2 className="font-semibold" style={{ color: "#1a0d2c" }}>Distribuição do Pipeline</h2>
        </div>

        {/* Bar */}
        <div className="flex rounded-full overflow-hidden h-6 mb-4">
          {Object.entries(metrics.byStage)
            .filter(([, count]) => count > 0)
            .map(([stage, count]) => (
              <div key={stage}
                style={{ width: `${(count / totalInPipeline) * 100}%`, background: STAGE_COLORS[stage] || "#94a3b8" }}
                className="flex items-center justify-center text-[10px] font-bold text-white min-w-[24px]"
                title={`${STAGE_LABELS[stage]}: ${count}`}>
                {count}
              </div>
            ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4">
          {Object.entries(metrics.byStage).map(([stage, count]) => (
            <div key={stage} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: STAGE_COLORS[stage] || "#94a3b8" }} />
              <span className="text-sm text-slate-600">{STAGE_LABELS[stage] || stage}</span>
              <span className="text-sm font-bold text-slate-800">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
