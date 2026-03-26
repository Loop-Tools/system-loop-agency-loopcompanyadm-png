"use client";
import Link from "next/link";
import { Check } from "lucide-react";

const monthlyFeatures = [
  "Até 5 utilizadores",
  "Gestão operacional",
  "Criação de conteúdo",
  "Aprovação pelo cliente",
  "Suporte por email",
];

const annualFeatures = [
  ...monthlyFeatures,
  "Suporte prioritário",
  "Acesso a novas funcionalidades",
];

export default function Pricing() {
  return (
    <section id="precos" className="py-24" style={{ background: "#1a0d2c" }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h2
            className="font-bold text-white leading-tight mb-4"
            style={{ fontSize: "clamp(36px, 4.5vw, 48px)" }}
          >
            Simples. Acessível. Sem surpresas.
          </h2>
          <p style={{ fontSize: "18px", color: "rgba(255,255,255,0.6)" }}>
            14 dias grátis em qualquer plano.
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Monthly */}
          <div
            className="p-8 rounded-2xl"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "16px",
            }}
          >
            <p
              className="text-xs uppercase tracking-wide mb-3"
              style={{ color: "rgba(255,255,255,0.5)" }}
            >
              Mensal
            </p>
            <div className="flex items-end gap-1 mb-1">
              <span
                className="font-bold text-white"
                style={{ fontSize: "44px", lineHeight: 1 }}
              >
                R$ 19,90
              </span>
              <span className="mb-1 ml-1" style={{ fontSize: "16px", color: "rgba(255,255,255,0.4)" }}>
                /mês
              </span>
            </div>
            <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.5)" }}>
              Ideal para começar
            </p>

            <div className="my-5" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />

            <ul className="space-y-3 mb-7">
              {monthlyFeatures.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm" style={{ color: "rgba(255,255,255,0.75)" }}>
                  <Check className="w-4 h-4 flex-shrink-0" style={{ color: "#b870fc" }} />
                  {f}
                </li>
              ))}
            </ul>

            <Link
              href="/signup"
              className="block w-full text-center py-3 rounded-xl text-sm font-semibold transition-all"
              style={{
                border: "1px solid #b870fc",
                color: "#b870fc",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = "rgba(184,112,252,0.1)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
              }}
            >
              Começar agora
            </Link>
          </div>

          {/* Annual — highlighted */}
          <div
            className="relative p-8 rounded-2xl"
            style={{
              border: "2px solid #b870fc",
              borderRadius: "16px",
              background: "rgba(184,112,252,0.08)",
              boxShadow: "0 0 60px rgba(184,112,252,0.2)",
            }}
          >
            {/* Badge */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
              <span
                className="inline-flex items-center text-xs font-bold px-4 py-1.5 rounded-full text-white"
                style={{ background: "#b870fc" }}
              >
                Mais popular
              </span>
            </div>

            <p
              className="text-xs uppercase tracking-wide mb-3 mt-2"
              style={{ color: "#b870fc" }}
            >
              Anual
            </p>
            <div className="flex items-end gap-1 mb-1">
              <span
                className="font-bold text-white"
                style={{ fontSize: "44px", lineHeight: 1 }}
              >
                R$ 197,00
              </span>
              <span className="mb-1 ml-1" style={{ fontSize: "16px", color: "rgba(255,255,255,0.4)" }}>
                /ano
              </span>
            </div>
            <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.55)" }}>
              ≈ R$ 16,42/mês — economize 17%
            </p>

            <div className="my-5" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }} />

            <ul className="space-y-3 mb-7">
              {annualFeatures.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm" style={{ color: "rgba(255,255,255,0.75)" }}>
                  <Check className="w-4 h-4 flex-shrink-0" style={{ color: "#b870fc" }} />
                  {f}
                </li>
              ))}
            </ul>

            <Link
              href="/signup"
              className="block w-full text-center py-3 rounded-xl text-sm font-bold text-white transition-all"
              style={{ background: "#b870fc" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = "#a855f7";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = "#b870fc";
              }}
            >
              Começar agora
            </Link>
          </div>
        </div>

        <p
          className="text-center mt-8"
          style={{ fontSize: "13px", color: "rgba(255,255,255,0.4)" }}
        >
          Cancele quando quiser. Sem cartão de crédito para testar.
        </p>
      </div>
    </section>
  );
}
