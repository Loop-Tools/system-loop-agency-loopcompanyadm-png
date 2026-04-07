"use client";
import { useState } from "react";
import { Zap, Loader2, Check, X as XIcon } from "lucide-react";

interface Props {
  plan: string;
  hasSubscription: boolean;
  planExpiresAt: string | null;
}

type Billing = "monthly" | "annual";

const PLANS = [
  {
    key: "STARTER",
    name: "Starter",
    monthly: 97,
    annual: 897,
    tagline: "Para agências que estão começando",
    popular: false,
    features: [
      "Até 3 workspaces de clientes",
      "Usuários internos ilimitados",
      "Calendário de conteúdo visual",
      "Aprovação básica (1 nível)",
      "Upload de posts (imagem, vídeo, carrossel)",
      "Notificação por e-mail ao cliente",
      "Link de aprovação sem login",
      "Histórico de aprovações",
      "1 briefing ativo por cliente",
    ],
    notIncluded: [
      "Aprovação multi-nível",
      "Board operacional",
      "Relatórios",
    ],
  },
  {
    key: "AGENCIA",
    name: "Agência",
    monthly: 197,
    annual: 1997,
    tagline: "Sistema completo para agências em crescimento",
    popular: true,
    features: [
      "Até 10 workspaces de clientes",
      "Usuários internos ilimitados",
      "Tudo do plano Starter",
      "Aprovação multi-nível",
      "Reprovação com motivo e urgência",
      "Board operacional (tarefas, prazos)",
      "Briefings ilimitados",
      "Notificações por e-mail e plataforma",
      "Histórico de revisões e versões",
      "Relatório de aprovações por cliente",
      "Suporte por chat",
    ],
    notIncluded: [],
  },
  {
    key: "SCALE",
    name: "Scale",
    monthly: 397,
    annual: 3997,
    tagline: "Para agências que escalam sem perder o controle",
    popular: false,
    features: [
      "Clientes ilimitados",
      "Usuários internos ilimitados",
      "Tudo do plano Agência",
      "White-label (logo e nome da agência)",
      "Integrações Monday.com e Slack",
      "Automações de workflow",
      "Relatórios avançados (PDF)",
      "Onboarding guiado de clientes",
      "Acesso antecipado a novidades",
      "Suporte prioritário (4h)",
    ],
    notIncluded: [],
  },
];

export default function PlanBanner({ plan, hasSubscription, planExpiresAt }: Props) {
  const [loading, setLoading] = useState<string | null>(null);
  const [billing, setBilling] = useState<Billing>("monthly");
  const [error, setError] = useState("");
  const [dismissed, setDismissed] = useState(false);

  if (plan !== "TRIAL" || hasSubscription || dismissed) return null;

  async function handleChoosePlan(planKey: string) {
    setLoading(planKey);
    setError("");
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planKey, interval: billing }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Erro ao iniciar checkout. Tente novamente.");
        setLoading(null);
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
      setLoading(null);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
      <div className="rounded-2xl p-6 sm:p-8 w-full max-w-5xl shadow-2xl my-4 relative" style={{ background: "#1a0d2c" }}>
        {/* Close button */}
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-4 right-4 p-2 rounded-lg transition-colors hover:bg-white/10"
          style={{ color: "rgba(255,255,255,0.4)" }}
          title="Fechar e continuar no plano Trial"
        >
          <XIcon className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(184,112,252,0.15)" }}>
            <Zap className="w-6 h-6" style={{ color: "#b870fc" }} />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Escolha o seu plano para começar</h3>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>
            14 dias grátis. O cartão só será cobrado depois.
          </p>
        </div>

        {/* Billing toggle */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <button
            onClick={() => setBilling("monthly")}
            className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
            style={{
              background: billing === "monthly" ? "#b870fc" : "transparent",
              color: billing === "monthly" ? "#fff" : "rgba(255,255,255,0.5)",
              border: billing === "monthly" ? "1px solid #b870fc" : "1px solid rgba(255,255,255,0.15)",
            }}
          >
            Mensal
          </button>
          <button
            onClick={() => setBilling("annual")}
            className="px-4 py-2 rounded-xl text-sm font-semibold transition-all relative"
            style={{
              background: billing === "annual" ? "#b870fc" : "transparent",
              color: billing === "annual" ? "#fff" : "rgba(255,255,255,0.5)",
              border: billing === "annual" ? "1px solid #b870fc" : "1px solid rgba(255,255,255,0.15)",
            }}
          >
            Anual
            <span className="absolute -top-2.5 -right-10 text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "#10b981", color: "#fff" }}>
              Poupe
            </span>
          </button>
        </div>

        {error && (
          <div className="text-center mb-4">
            <p className="text-sm text-red-400 bg-red-500/10 inline-block px-4 py-2 rounded-lg">{error}</p>
          </div>
        )}

        {/* Plans */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.map((p) => {
            const price = billing === "monthly" ? p.monthly : p.annual;
            const perMonth = billing === "annual" ? Math.round(p.annual / 12) : p.monthly;

            return (
              <div
                key={p.key}
                className="relative p-5 rounded-xl flex flex-col"
                style={{
                  border: p.popular ? "2px solid #b870fc" : "1px solid rgba(255,255,255,0.1)",
                  background: p.popular ? "rgba(184,112,252,0.08)" : "rgba(255,255,255,0.05)",
                }}
              >
                {p.popular && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] font-bold px-3 py-1 rounded-full text-white"
                    style={{ background: "#b870fc" }}>
                    Mais popular
                  </span>
                )}

                <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "rgba(255,255,255,0.5)", marginTop: p.popular ? 4 : 0 }}>
                  {p.name}
                </p>

                <div className="flex items-end gap-1 mb-1">
                  <span className="text-2xl font-bold text-white">R$ {price.toLocaleString("pt-BR")}</span>
                  <span className="text-xs mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>/{billing === "monthly" ? "mês" : "ano"}</span>
                </div>

                {billing === "annual" && (
                  <p className="text-xs mb-2" style={{ color: "rgba(255,255,255,0.45)" }}>≈ R$ {perMonth}/mês</p>
                )}

                <p className="text-xs mb-4" style={{ color: "rgba(255,255,255,0.4)" }}>{p.tagline}</p>

                <div className="mb-4" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />

                <ul className="space-y-1.5 mb-5 flex-1">
                  {p.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-xs" style={{ color: "rgba(255,255,255,0.7)" }}>
                      <Check className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: "#b870fc" }} />
                      {f}
                    </li>
                  ))}
                  {p.notIncluded.map(f => (
                    <li key={f} className="flex items-start gap-2 text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>
                      <XIcon className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: "rgba(255,255,255,0.15)" }} />
                      {f}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleChoosePlan(p.key)}
                  disabled={loading !== null}
                  className="w-full py-3 sm:py-2.5 rounded-lg text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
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
            );
          })}
        </div>

        <p className="text-center mt-5 text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
          O cartão só será cobrado após os 14 dias de teste. Cancele quando quiser.
        </p>
      </div>
    </div>
  );
}
