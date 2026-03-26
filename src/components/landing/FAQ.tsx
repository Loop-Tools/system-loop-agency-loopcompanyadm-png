"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    q: "Posso testar grátis?",
    a: "Sim! Todos os planos incluem 14 dias grátis sem necessidade de cartão de crédito.",
  },
  {
    q: "Quantos utilizadores posso ter?",
    a: "O plano inclui até 5 utilizadores. Se precisar de mais, entre em contacto — temos opções para equipas maiores.",
  },
  {
    q: "Funciona com que redes sociais?",
    a: "Instagram, Facebook, TikTok, LinkedIn, YouTube e mais plataformas em breve.",
  },
  {
    q: "Preciso de cartão de crédito para testar?",
    a: "Não. Comece a testar imediatamente, sem compromisso e sem dados de pagamento.",
  },
  {
    q: "Posso cancelar a qualquer momento?",
    a: "Sim, sem taxas de cancelamento nem contratos de fidelidade. Cancele quando quiser nas definições da conta.",
  },
  {
    q: "O meu cliente precisa de criar conta?",
    a: "Não. O cliente recebe um link único para aprovar o conteúdo. Sem login, sem instalações, sem complicações.",
  },
  {
    q: "Substituiu mesmo o Monday/ClickUp?",
    a: "Sim. O módulo operacional inclui kanban, tarefas, prazos, calendário e visão por cliente — tudo que precisa para gerir a operação da agência, sem precisar de outra ferramenta.",
  },
  {
    q: "É seguro?",
    a: "Sim. Usamos encriptação SSL e os dados ficam protegidos em servidores seguros na Vercel e Neon.",
  },
];

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="faq" className="py-24" style={{ background: "#1a0d2c" }}>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <h2
            className="font-bold text-white"
            style={{ fontSize: "clamp(36px, 4.5vw, 48px)" }}
          >
            Perguntas frequentes
          </h2>
        </div>

        {/* Accordion */}
        <div>
          {faqs.map((faq, i) => (
            <div
              key={i}
              style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
            >
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between py-5 text-left gap-4"
              >
                <span
                  className="font-medium"
                  style={{ fontSize: "15px", color: "#ffffff" }}
                >
                  {faq.q}
                </span>
                <ChevronDown
                  className="w-5 h-5 flex-shrink-0 transition-transform duration-300"
                  style={{
                    color: "#b870fc",
                    transform: open === i ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                />
              </button>
              <div
                style={{
                  maxHeight: open === i ? "300px" : "0px",
                  overflow: "hidden",
                  transition: "max-height 0.35s ease",
                }}
              >
                <p
                  className="pb-5 leading-relaxed"
                  style={{ fontSize: "14px", color: "rgba(255,255,255,0.6)" }}
                >
                  {faq.a}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
