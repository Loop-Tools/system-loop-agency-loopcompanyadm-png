"use client";
import { useState, useRef } from "react";
import {
  RotateCcw, Printer, TrendingUp, TrendingDown, AlertTriangle,
  CheckCircle2, Users, DollarSign, Target, BarChart3, ArrowDown,
} from "lucide-react";

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULTS = {
  // Investimento
  budget: 500,
  // Funil (números reais)
  leads: 25,
  qualified: 10,
  meetings: 5,
  clients: 2,
  refunded: 0,
  renewed: 1,
  // Financeiro
  ticket: 800,
  ticket2: 1200,
  // Projeção
  contractMonths: 6,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function eur(v: number) {
  return v.toLocaleString("pt-PT", { maximumFractionDigits: 0 }) + " €";
}

function pctRaw(v: number) {
  return v.toFixed(1) + "%";
}

function safeRate(num: number, den: number) {
  return den > 0 ? num / den : 0;
}

// ─── Input Field ─────────────────────────────────────────────────────────────

function InputField({
  label, value, unit, onChange,
}: {
  label: string; value: number; unit: string; onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const display = unit === "€" ? String(value) : String(value);

  function commit(raw: string) {
    setDraft(null);
    const parsed = parseFloat(raw.replace(",", "."));
    if (isNaN(parsed)) return;
    onChange(parsed);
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
        <span className="text-xs font-medium text-slate-400 w-4">{unit}</span>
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

function FunnelBar({ label, value, total, rate, color }: { label: string; value: number; total: number; rate?: string; color: string }) {
  const pctVal = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600 font-medium">{label}</span>
        <div className="flex items-center gap-2">
          {rate && <span className="text-[11px] font-medium text-slate-400">{rate}</span>}
          <span className="font-bold text-[#1a0d2c] tabular-nums">
            {value} <span className="text-xs font-normal text-slate-400">({pctVal.toFixed(1)}%)</span>
          </span>
        </div>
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

  function set(key: keyof typeof DEFAULTS, val: number) {
    setV((prev) => ({ ...prev, [key]: val }));
  }

  // ── Derived rates (from your real numbers) ──
  const cpl = v.leads > 0 ? v.budget / v.leads : 0;
  const qualRate = safeRate(v.qualified, v.leads);
  const meetRate = safeRate(v.meetings, v.qualified);
  const closeRate = safeRate(v.clients, v.meetings);
  const satisfied = v.clients - v.refunded;
  const refundRate = safeRate(v.refunded, v.clients);
  const renewRate = safeRate(v.renewed, satisfied);

  // ── Financial calculations ──
  const revenueGross = v.clients * v.ticket;
  const revenueRefunds = v.refunded * (v.ticket * 0.5);
  const revenueNet = revenueGross - revenueRefunds;
  const profit = revenueNet - v.budget;
  const roi = v.budget > 0 ? (profit / v.budget) * 100 : 0;

  const rev6m = v.renewed * v.ticket2 * v.contractMonths;
  const totalRev = revenueNet + rev6m;

  // ── Target: 10 clients ──
  const convRate = qualRate * meetRate * closeRate;
  const leadsNeeded = convRate > 0 ? Math.ceil(10 / convRate) : 0;
  const budgetNeeded = leadsNeeded * cpl;
  const reached10 = v.clients >= 10;

  // ── Alerts ──
  const alerts: { type: "warning" | "success"; text: string }[] = [];
  if (cpl > 40) alerts.push({ type: "warning", text: "CPL elevado — custo por lead acima de 40 €. Avalia a segmentação do público." });
  if (closeRate < 0.3) alerts.push({ type: "warning", text: "Pipeline fraco — taxa de fecho abaixo de 30%. Revê o processo de venda." });
  if (refundRate > 0.15) alerts.push({ type: "warning", text: "Risco financeiro — taxa de reembolso acima de 15%. Valida o onboarding." });
  if (v.clients < 5) alerts.push({ type: "warning", text: "Volume insuficiente — menos de 5 clientes projetados. Aumenta orçamento ou otimiza funil." });
  if (roi > 200) alerts.push({ type: "success", text: "Modelo saudável — ROI acima de 200%. Cenário sustentável para escalar." });
  if (v.clients >= 10) alerts.push({ type: "success", text: "Objetivo atingido — 10+ clientes projetados com as variáveis atuais." });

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
          {/* Investimento */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c]">
              <Target className="w-4 h-4 text-[#e67efa]" /> Investimento
            </div>
            <InputField label="Orçamento Meta Ads" value={v.budget} unit="€" onChange={(x) => set("budget", x)} />
          </div>

          {/* Funil real */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c]">
              <BarChart3 className="w-4 h-4 text-[#e67efa]" /> Números do funil
            </div>
            <InputField label="Leads gerados" value={v.leads} unit="" onChange={(x) => set("leads", Math.round(x))} />
            <InputField label="Leads qualificados" value={v.qualified} unit="" onChange={(x) => set("qualified", Math.round(x))} />
            <InputField label="Reuniões realizadas" value={v.meetings} unit="" onChange={(x) => set("meetings", Math.round(x))} />
            <InputField label="Clientes fechados" value={v.clients} unit="" onChange={(x) => set("clients", Math.round(x))} />
            <InputField label="Reembolsos" value={v.refunded} unit="" onChange={(x) => set("refunded", Math.round(x))} />
            <InputField label="Renovam para contrato" value={v.renewed} unit="" onChange={(x) => set("renewed", Math.round(x))} />
          </div>

          {/* Financeiro */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c]">
              <DollarSign className="w-4 h-4 text-[#e67efa]" /> Variáveis financeiras
            </div>
            <InputField label="Ticket mês de teste" value={v.ticket} unit="€" onChange={(x) => set("ticket", x)} />
            <InputField label="Ticket mensal pós-teste" value={v.ticket2} unit="€" onChange={(x) => set("ticket2", x)} />
            <InputField label="Meses de contrato" value={v.contractMonths} unit="" onChange={(x) => set("contractMonths", Math.round(x))} />
          </div>
        </div>

        {/* ── Results Panel ── */}
        <div className="lg:col-span-8 space-y-6">

          {/* Secção 1 — Funil visual + taxas derivadas */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1a0d2c] mb-4">
              <BarChart3 className="w-4 h-4 text-[#e67efa]" /> Funil de conversão
            </div>
            <div className="space-y-3">
              <FunnelBar label="Leads gerados" value={v.leads} total={v.leads} rate={`CPL: ${eur(cpl)}`} color="#579BFC" />
              <FunnelBar label="Leads qualificados" value={v.qualified} total={v.leads} rate={`Taxa: ${pctRaw(qualRate * 100)}`} color="#A25DDC" />
              <FunnelBar label="Reuniões realizadas" value={v.meetings} total={v.leads} rate={`Taxa: ${pctRaw(meetRate * 100)}`} color="#FDAB3D" />
              <FunnelBar label="Clientes fechados" value={v.clients} total={v.leads} rate={`Taxa: ${pctRaw(closeRate * 100)}`} color="#e67efa" />
              <FunnelBar label="Clientes satisfeitos" value={satisfied} total={v.leads} rate={`Reembolso: ${pctRaw(refundRate * 100)}`} color="#00C875" />
              <FunnelBar label="Renovam para contrato" value={v.renewed} total={v.leads} rate={`Taxa: ${pctRaw(renewRate * 100)}`} color="#0086C0" />
            </div>
            {/* Global conversion */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Conversão global (lead → cliente)</span>
              <span className="text-sm font-bold text-[#1a0d2c]">{pctRaw(convRate * 100)}</span>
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
              <TrendingUp className="w-4 h-4 text-[#e67efa]" /> Projeção a {v.contractMonths} meses
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <MetricCard label="Clientes que renovam" value={String(v.renewed)} color="blue" />
              <MetricCard label={`Receita ${v.contractMonths} meses de contrato`} value={eur(rev6m)} color="blue" />
              <MetricCard label="Receita total acumulada" value={eur(totalRev)} sub={`Mês teste + ${v.contractMonths} meses`} color="green" />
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
              <MetricCard label="Conversão global" value={pctRaw(convRate * 100)} color="slate" />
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
                    <p className="text-lg font-bold tabular-nums">{v.clients} clientes</p>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-5 h-5 mb-1" />
                    <p className="text-xs font-bold">Faltam {10 - v.clients}</p>
                    <p className="text-lg font-bold tabular-nums">{v.clients}/10</p>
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
