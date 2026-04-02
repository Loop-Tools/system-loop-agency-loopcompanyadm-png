"use client";
import { useState, useCallback, useRef } from "react";
import {
  RotateCcw, Printer, TrendingUp, TrendingDown, AlertTriangle,
  CheckCircle2, Users, DollarSign, Target, BarChart3, ArrowDown,
} from "lucide-react";

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULTS = {
  budget: 500,
  cpl: 20,
  qualRate: 0.4,
  meetRate: 0.5,
  closeRate: 0.4,
  ticket: 800,
  refundRate: 0.1,
  renewRate: 0.7,
  ticket2: 1200,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function eur(v: number) {
  return v.toLocaleString("pt-PT", { maximumFractionDigits: 0 }) + " €";
}

function pct(v: number) {
  return (v * 100).toFixed(1) + "%";
}

function pctRaw(v: number) {
  return v.toFixed(1) + "%";
}

// ─── Input Field Component ───────────────────────────────────────────────────

function InputField({
  label, value, unit, onChange,
}: {
  label: string; value: number; unit: string; onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const display = unit === "€"
    ? String(value)
    : (value * 100).toFixed(1).replace(/\.0$/, "");

  function commit(raw: string) {
    setDraft(null);
    const parsed = parseFloat(raw.replace(",", "."));
    if (isNaN(parsed)) return;
    onChange(unit === "€" ? parsed : parsed / 100);
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-700 flex-1">{label}</span>
      <div className="flex items-center gap-1.5">
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={draft ?? display}
          onFocus={() => setDraft(display)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { commit((e.target as HTMLInputElement).value); inputRef.current?.blur(); }
          }}
          className="w-20 text-right text-sm font-bold text-[#1a0d2c] tabular-nums border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-[#e67efa] focus:ring-2 focus:ring-[#e67efa]/20 transition-colors"
        />
        <span className="text-xs font-medium text-slate-400 w-4">{unit === "€" ? "€" : "%"}</span>
      </div>
    </div>
  );
}

// ─── Metric Card ─────────────────────────────────────────────────────────────

function MetricCard({
  label, value, sub, color = "slate",
}: {
  label: string; value: string; sub?: string; color?: "green" | "red" | "slate" | "blue";
}) {
  const colors = {
    green: "bg-emerald-50 border-emerald-200 text-emerald-700",
    red: "bg-red-50 border-red-200 text-red-700",
    slate: "bg-white border-slate-200 text-slate-700",
    blue: "bg-blue-50 border-blue-200 text-blue-700",
  };
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <p className="text-xs font-medium opacity-70 mb-1">{label}</p>
      <p className="text-lg font-bold tabular-nums">{value}</p>
      {sub && <p className="text-xs font-medium mt-0.5 opacity-60">{sub}</p>}
    </div>
  );
}

// ─── Funnel Bar ──────────────────────────────────────────────────────────────

function FunnelBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pctVal = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600 font-medium">{label}</span>
        <span className="font-bold text-[#1a0d2c] tabular-nums">
          {value} <span className="text-xs font-normal text-slate-400">({pctVal.toFixed(1)}%)</span>
        </span>
      </div>
      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${Math.min(pctVal, 100)}%`, background: color }}
        />
      </div>
    </div>
  );
}

// ─── Alert Component ─────────────────────────────────────────────────────────

function Alert({ type, text }: { type: "warning" | "success"; text: string }) {
  const isWarn = type === "warning";
  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
        isWarn ? "bg-amber-50 text-amber-800 border border-amber-200" : "bg-emerald-50 text-emerald-800 border border-emerald-200"
      }`}
    >
      {isWarn ? <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />}
      <span>{text}</span>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function CampaignCalculator() {
  const [v, setV] = useState(DEFAULTS);

  const set = useCallback((key: keyof typeof DEFAULTS, val: number) => {
    setV((prev) => ({ ...prev, [key]: val }));
  }, []);

  // ── Calculations ──
  const leads = Math.floor(v.budget / v.cpl);
  const qualified = Math.floor(leads * v.qualRate);
  const meetings = Math.floor(qualified * v.meetRate);
  const clients = Math.floor(meetings * v.closeRate);
  const refunded = Math.round(clients * v.refundRate);
  const satisfied = clients - refunded;
  const renewed = Math.floor(satisfied * v.renewRate);

  const revenueGross = clients * v.ticket;
  const revenueRefunds = refunded * (v.ticket * 0.5);
  const revenueNet = revenueGross - revenueRefunds;
  const profit = revenueNet - v.budget;
  const roi = v.budget > 0 ? (profit / v.budget) * 100 : 0;

  const rev6m = renewed * v.ticket2 * 6;
  const totalRev = revenueNet + rev6m;

  const convRate = v.qualRate * v.meetRate * v.closeRate;
  const leadsNeeded = convRate > 0 ? Math.ceil(10 / convRate) : 0;
  const budgetNeeded = leadsNeeded * v.cpl;
  const reached10 = clients >= 10;

  // ── Alerts ──
  const alerts: { type: "warning" | "success"; text: string }[] = [];
  if (v.cpl > 40) alerts.push({ type: "warning", text: "CPL elevado — custo por lead acima de 40 €. Avalia a segmentação do público." });
  if (v.closeRate < 0.3) alerts.push({ type: "warning", text: "Pipeline fraco — taxa de fecho abaixo de 30%. Revê o processo de venda." });
  if (v.refundRate > 0.15) alerts.push({ type: "warning", text: "Risco financeiro — taxa de reembolso acima de 15%. Valida o onboarding." });
  if (clients < 5) alerts.push({ type: "warning", text: "Volume insuficiente — menos de 5 clientes projetados. Aumenta orçamento ou otimiza funil." });
  if (roi > 200) alerts.push({ type: "success", text: "Modelo saudável — ROI acima de 200%. Cenário sustentável para escalar." });
  if (clients >= 10) alerts.push({ type: "success", text: "Objetivo atingido — 10+ clientes projetados com as variáveis atuais." });

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto print:p-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#1a0d2c]">Calculadora de Campanha</h1>
          <p className="text-slate-500 mt-1 text-sm">Previsão de cenários de aquisição — apenas para uso interno</p>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button
            onClick={() => setV(DEFAULTS)}
            className="inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Resetar
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-lg transition-colors"
            style={{ background: "#1a0d2c", color: "#e67efa" }}
          >
            <Printer className="w-3.5 h-3.5" /> Exportar PDF
          </button>
        </div>
      </div>

      {/* Grid: inputs left, results right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ── Inputs Panel ── */}
        <div className="lg:col-span-4 space-y-6 print:hidden">
          {/* Grupo 1 */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c]">
              <Target className="w-4 h-4 text-[#e67efa]" /> Variáveis de aquisição
            </div>
            <InputField label="Orçamento Meta Ads" value={v.budget} unit="€" onChange={(x) => set("budget", x)} />
            <InputField label="Custo por lead (CPL)" value={v.cpl} unit="€" onChange={(x) => set("cpl", x)} />
            <InputField label="Taxa de qualificação" value={v.qualRate} unit="%" onChange={(x) => set("qualRate", x)} />
            <InputField label="Taxa de conversão em reunião" value={v.meetRate} unit="%" onChange={(x) => set("meetRate", x)} />
            <InputField label="Taxa de fecho na proposta" value={v.closeRate} unit="%" onChange={(x) => set("closeRate", x)} />
          </div>

          {/* Grupo 2 */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c]">
              <DollarSign className="w-4 h-4 text-[#e67efa]" /> Variáveis financeiras
            </div>
            <InputField label="Ticket mês de teste" value={v.ticket} unit="€" onChange={(x) => set("ticket", x)} />
            <InputField label="Taxa de reembolso esperada" value={v.refundRate} unit="%" onChange={(x) => set("refundRate", x)} />
            <InputField label="Taxa de renovação para contrato" value={v.renewRate} unit="%" onChange={(x) => set("renewRate", x)} />
            <InputField label="Ticket mensal pós-teste" value={v.ticket2} unit="€" onChange={(x) => set("ticket2", x)} />
          </div>
        </div>

        {/* ── Results Panel ── */}
        <div className="lg:col-span-8 space-y-6">

          {/* Secção 1 — Funil */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c] mb-4">
              <BarChart3 className="w-4 h-4 text-[#e67efa]" /> Funil de conversão
            </div>
            <div className="space-y-3">
              <FunnelBar label="Leads gerados" value={leads} total={leads} color="#579BFC" />
              <FunnelBar label="Leads qualificados" value={qualified} total={leads} color="#A25DDC" />
              <FunnelBar label="Reuniões realizadas" value={meetings} total={leads} color="#FDAB3D" />
              <FunnelBar label="Clientes fechados" value={clients} total={leads} color="#e67efa" />
              <FunnelBar label="Clientes satisfeitos" value={satisfied} total={leads} color="#00C875" />
              <FunnelBar label="Renovam para contrato" value={renewed} total={leads} color="#0086C0" />
            </div>
          </div>

          {/* Secção 2 — Resultado financeiro */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c] mb-4">
              <DollarSign className="w-4 h-4 text-[#e67efa]" /> Resultado financeiro do mês
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <MetricCard label="Receita bruta" value={eur(revenueGross)} color="slate" />
              <MetricCard label="Total reembolsos" value={`-${eur(revenueRefunds)}`} color="red" />
              <MetricCard label="Receita líquida" value={eur(revenueNet)} color={revenueNet >= 0 ? "green" : "red"} />
              <MetricCard
                label="Lucro após ads"
                value={eur(profit)}
                sub={`ROI: ${pctRaw(roi)}`}
                color={profit >= 0 ? "green" : "red"}
              />
            </div>
          </div>

          {/* Secção 3 — Projeção 6 meses */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c] mb-4">
              <TrendingUp className="w-4 h-4 text-[#e67efa]" /> Projeção a 6 meses
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <MetricCard label="Clientes que renovam" value={String(renewed)} color="blue" />
              <MetricCard label="Receita 6 meses de contrato" value={eur(rev6m)} color="blue" />
              <MetricCard label="Receita total acumulada" value={eur(totalRev)} sub="Mês teste + 6 meses" color="green" />
            </div>
          </div>

          {/* Secção 4 — Para fechar 10 clientes */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c] mb-4">
              <Users className="w-4 h-4 text-[#e67efa]" /> Para fechar 10 clientes
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <MetricCard label="Leads necessários" value={String(leadsNeeded)} color="slate" />
              <MetricCard label="Orçamento necessário" value={eur(budgetNeeded)} color="slate" />
              <MetricCard label="Conversão global" value={pct(convRate)} color="slate" />
              <div
                className={`rounded-xl border p-4 flex flex-col items-center justify-center text-center ${
                  reached10
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {reached10 ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 mb-1" />
                    <p className="text-xs font-bold">Objetivo atingido</p>
                    <p className="text-lg font-bold tabular-nums">{clients} clientes</p>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-5 h-5 mb-1" />
                    <p className="text-xs font-bold">Faltam {10 - clients}</p>
                    <p className="text-lg font-bold tabular-nums">{clients}/10</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Secção 5 — Alertas */}
          {alerts.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c] mb-4">
                <AlertTriangle className="w-4 h-4 text-[#e67efa]" /> Alertas automáticos
              </div>
              <div className="space-y-2">
                {alerts.map((a, i) => (
                  <Alert key={i} type={a.type} text={a.text} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Print styles */}
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          .print\\:p-2, .print\\:p-2 * { visibility: visible; }
          .print\\:hidden { display: none !important; }
          @page { margin: 1cm; size: A4 landscape; }
        }
      `}</style>
    </div>
  );
}
