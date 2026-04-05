"use client";
import { useState } from "react";
import { Check, X as XIcon } from "lucide-react";
import { useSignupModal } from "./LandingWrapper";

type Billing = "monthly" | "annual";

const plans = [
  {
    name: "Starter",
    tagline: "Para agências que estão começando a organizar seus clientes",
    monthly: 97,
    annual: 873,
    popular: false,
    features: [
      "Até 3 workspaces de clientes",
      "Usuários internos ilimitados",
      "Calendário de conteúdo visual por cliente",
      "Aprovação de conteúdo básica (1 nível)",
      "Upload e organização de posts",
      "Notificação por e-mail ao cliente",
      "Link de aprovação sem login do cliente",
      "Histórico de aprovações e comentários",
      "1 briefing ativo por cliente",
    ],
    notIncluded: [
      "Aprovação multi-nível",
      "Board operacional de tarefas",
      "Relatórios de performance",
      "Integrações externas",
    ],
  },
  {
    name: "Agência",
    tagline: "O sistema operacional completo para agências em crescimento",
    monthly: 197,
    annual: 1773,
    popular: true,
    features: [
      "Até 10 workspaces de clientes",
      "Usuários internos ilimitados",
      "Tudo do plano Starter",
      "Aprovação multi-nível (interno → gestor → cliente)",
      "Reprovação com motivo obrigatório e urgência",
      "Board operacional (tarefas, responsáveis, prazos)",
      "Briefings ilimitados por cliente",
      "Formulário de conteúdo integrado ao pipeline",
      "Notificações por e-mail e dentro da plataforma",
      "Histórico de revisões e versões",
      "Relatório de status de aprovações por cliente",
      "Suporte por chat",
    ],
    notIncluded: [],
  },
  {
    name: "Scale",
    tagline: "Para agências que escalam sem perder o controle",
    monthly: 397,
    annual: 3573,
    popular: false,
    features: [
      "Clientes ilimitados",
      "Usuários internos ilimitados",
      "Tudo do plano Agência",
      "White-label (logo e nome da agência)",
      "Integrações com Monday.com e Slack",
      "Automações de workflow",
      "Relatórios avançados (exportável em PDF)",
      "Onboarding guiado de novos clientes",
      "Acesso antecipado a novas funcionalidades",
      "Suporte prioritário (resposta em até 4h)",
    ],
    notIncluded: [],
  },
];

export default function Pricing() {
  const openSignup = useSignupModal();
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <section id="precos" className="py-24" style={{ background: "#1a0d2c" }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h2
            className="font-bold text-white leading-tight mb-4"
            style={{ fontSize: "clamp(36px, 4.5vw, 48px)" }}
          >
            Simples. Acessível. Sem surpresas.
          </h2>
          <p style={{ fontSize: "18px", color: "rgba(255,255,255,0.6)" }}>
            14 dias grátis em qualquer plano. Cancele quando quiser.
          </p>
        </div>

        {/* Billing toggle */}
        <div className="flex items-center justify-center gap-3 mb-12">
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
            <span
              className="absolute -top-2.5 -right-12 text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{ background: "#10b981", color: "#fff" }}
            >
              -2 meses
            </span>
          </button>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const price = billing === "monthly" ? plan.monthly : plan.annual;
            const perMonth = billing === "annual" ? Math.round(plan.annual / 12) : plan.monthly;

            return (
              <div
                key={plan.name}
                className="relative p-8 rounded-2xl flex flex-col"
                style={{
                  border: plan.popular ? "2px solid #b870fc" : "1px solid rgba(255,255,255,0.1)",
                  background: plan.popular ? "rgba(184,112,252,0.08)" : "rgba(255,255,255,0.05)",
                  boxShadow: plan.popular ? "0 0 60px rgba(184,112,252,0.2)" : "none",
                }}
              >
                {/* Popular badge */}
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span
                      className="inline-flex items-center text-xs font-bold px-4 py-1.5 rounded-full text-white"
                      style={{ background: "#b870fc" }}
                    >
                      Mais popular
                    </span>
                  </div>
                )}

                <p
                  className="text-xs uppercase tracking-wide mb-3"
                  style={{ color: plan.popular ? "#b870fc" : "rgba(255,255,255,0.5)", marginTop: plan.popular ? 8 : 0 }}
                >
                  {plan.name}
                </p>

                <div className="flex items-end gap-1 mb-1">
                  <span className="font-bold text-white" style={{ fontSize: "40px", lineHeight: 1 }}>
                    R$ {price.toLocaleString("pt-BR")}
                  </span>
                  <span className="mb-1 ml-1" style={{ fontSize: "15px", color: "rgba(255,255,255,0.4)" }}>
                    /{billing === "monthly" ? "mês" : "ano"}
                  </span>
                </div>

                {billing === "annual" && (
                  <p className="text-sm mb-3" style={{ color: "rgba(255,255,255,0.55)" }}>
                    ≈ R$ {perMonth}/mês
                  </p>
                )}

                <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.5)" }}>
                  {plan.tagline}
                </p>

                <div className="my-4" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />

                <ul className="space-y-2.5 mb-6 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm" style={{ color: "rgba(255,255,255,0.75)" }}>
                      <Check className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "#b870fc" }} />
                      {f}
                    </li>
                  ))}
                  {plan.notIncluded.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm" style={{ color: "rgba(255,255,255,0.3)" }}>
                      <XIcon className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "rgba(255,255,255,0.2)" }} />
                      {f}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={openSignup}
                  className="block w-full text-center py-3 rounded-xl text-sm font-bold transition-all cursor-pointer"
                  style={{
                    background: plan.popular ? "#b870fc" : "transparent",
                    color: plan.popular ? "#fff" : "#b870fc",
                    border: plan.popular ? "none" : "1px solid #b870fc",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = plan.popular ? "#a855f7" : "rgba(184,112,252,0.1)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = plan.popular ? "#b870fc" : "transparent";
                  }}
                >
                  Começar grátis por 14 dias
                </button>
              </div>
            );
          })}
        </div>

        {/* Guarantee */}
        <p className="text-center mt-10" style={{ fontSize: "13px", color: "rgba(255,255,255,0.45)" }}>
          7 dias de garantia. Se não gostar, devolvemos 100% do valor.
        </p>

        {/* Annual note */}
        {billing === "annual" && (
          <p className="text-center mt-3" style={{ fontSize: "12px", color: "rgba(255,255,255,0.35)" }}>
            Starter R$ 873/ano · Agência R$ 1.773/ano · Scale R$ 3.573/ano
          </p>
        )}
      </div>
    </section>
  );
}
