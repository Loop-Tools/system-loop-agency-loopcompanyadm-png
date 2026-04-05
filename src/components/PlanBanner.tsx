"use client";
import { useState } from "react";
import { Zap, X, Loader2 } from "lucide-react";

interface Props {
  plan: string;
  planExpiresAt: string | null;
}

const PLANS = [
  { key: "STARTER", name: "Starter", price: "R$ 97/mês", tagline: "3 clientes" },
  { key: "AGENCIA", name: "Agência", price: "R$ 197/mês", tagline: "10 clientes", popular: true },
  { key: "SCALE", name: "Scale", price: "R$ 397/mês", tagline: "Ilimitado" },
];

export default function PlanBanner({ plan, planExpiresAt }: Props) {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  if (plan !== "TRIAL" || dismissed) return null;

  const daysLeft = planExpiresAt
    ? Math.max(0, Math.ceil((new Date(planExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 14;

  async function handleChoosePlan(planKey: string, interval: "monthly" | "annual") {
    setLoading(planKey);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planKey, interval }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setLoading(null);
    }
  }

  return (
    <>
      {/* Banner */}
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl mb-4"
        style={{ background: "linear-gradient(135deg, #1a0d2c 0%, #2d1650 100%)", border: "1px solid rgba(184,112,252,0.3)" }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Zap className="w-5 h-5 flex-shrink-0" style={{ color: "#b870fc" }} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">
              Período de teste — {daysLeft} dia{daysLeft !== 1 ? "s" : ""} restante{daysLeft !== 1 ? "s" : ""}
            </p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.5)" }}>
              Escolha um plano para continuar usando o Loop Tools.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 rounded-lg text-sm font-bold transition-opacity hover:opacity-90"
            style={{ background: "#b870fc", color: "#fff" }}
          >
            Escolher plano
          </button>
          <button onClick={() => setDismissed(true)} className="p-1 rounded-lg transition-colors hover:bg-white/10">
            <X className="w-4 h-4" style={{ color: "rgba(255,255,255,0.4)" }} />
          </button>
        </div>
      </div>

      {/* Plan selection modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="rounded-2xl p-6 w-full max-w-3xl shadow-2xl" style={{ background: "#1a0d2c" }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white">Escolha o seu plano</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
                <X className="w-5 h-5" style={{ color: "rgba(255,255,255,0.5)" }} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PLANS.map((p) => (
                <div
                  key={p.key}
                  className="relative p-5 rounded-xl flex flex-col"
                  style={{
                    border: p.popular ? "2px solid #b870fc" : "1px solid rgba(255,255,255,0.1)",
                    background: p.popular ? "rgba(184,112,252,0.08)" : "rgba(255,255,255,0.05)",
                  }}
                >
                  {p.popular && (
                    <span
                      className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] font-bold px-3 py-1 rounded-full text-white"
                      style={{ background: "#b870fc" }}
                    >
                      Mais popular
                    </span>
                  )}
                  <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "rgba(255,255,255,0.5)", marginTop: p.popular ? 4 : 0 }}>
                    {p.name}
                  </p>
                  <p className="text-2xl font-bold text-white mb-1">{p.price}</p>
                  <p className="text-xs mb-5" style={{ color: "rgba(255,255,255,0.4)" }}>{p.tagline}</p>
                  <button
                    onClick={() => handleChoosePlan(p.key, "monthly")}
                    disabled={loading !== null}
                    className="w-full py-2.5 rounded-lg text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    style={{
                      background: p.popular ? "#b870fc" : "transparent",
                      color: p.popular ? "#fff" : "#b870fc",
                      border: p.popular ? "none" : "1px solid #b870fc",
                    }}
                  >
                    {loading === p.key && <Loader2 className="w-4 h-4 animate-spin" />}
                    Começar 14 dias grátis
                  </button>
                </div>
              ))}
            </div>

            <p className="text-center mt-4 text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
              O cartão só será cobrado após os 14 dias de teste. Cancele quando quiser.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
