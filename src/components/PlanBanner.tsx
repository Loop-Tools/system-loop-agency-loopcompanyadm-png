"use client";
import { useState } from "react";
import { Zap, Loader2 } from "lucide-react";

interface Props {
  plan: string;
  hasSubscription: boolean;
  planExpiresAt: string | null;
}

const PLANS = [
  { key: "STARTER", name: "Starter", price: "R$ 97/mês", tagline: "3 clientes" },
  { key: "AGENCIA", name: "Agência", price: "R$ 197/mês", tagline: "10 clientes", popular: true },
  { key: "SCALE", name: "Scale", price: "R$ 397/mês", tagline: "Ilimitado" },
];

export default function PlanBanner({ plan, hasSubscription, planExpiresAt }: Props) {
  const [loading, setLoading] = useState<string | null>(null);

  // Only show for TRIAL users without a Stripe subscription
  if (plan !== "TRIAL" || hasSubscription) return null;

  const daysLeft = planExpiresAt
    ? Math.max(0, Math.ceil((new Date(planExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 14;

  async function handleChoosePlan(planKey: string) {
    setLoading(planKey);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planKey, interval: "monthly" }),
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
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="rounded-2xl p-8 w-full max-w-3xl shadow-2xl" style={{ background: "#1a0d2c" }}>
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(184,112,252,0.15)" }}>
            <Zap className="w-6 h-6" style={{ color: "#b870fc" }} />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Escolha o seu plano para começar</h3>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>
            Teste grátis por 14 dias. O cartão só será cobrado depois.
          </p>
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
                onClick={() => handleChoosePlan(p.key)}
                disabled={loading !== null}
                className="w-full py-2.5 rounded-lg text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-auto"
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

        <p className="text-center mt-5 text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
          O cartão só será cobrado após os 14 dias de teste. Cancele quando quiser.
        </p>
      </div>
    </div>
  );
}
