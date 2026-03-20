"use client";
import { useState } from "react";
import { Plus, Minus } from "lucide-react";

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
    <section
      id="faq"
      className="bg-gray-50/80 dark:bg-white/2 border-t border-gray-100 dark:border-white/6"
      style={{ paddingTop: "clamp(80px, 10vw, 140px)", paddingBottom: "clamp(80px, 10vw, 140px)" }}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400 mb-4">
            FAQ
          </p>
          <h2
            className="font-extrabold text-gray-950 dark:text-white leading-[1.06]"
            style={{ fontSize: "clamp(36px, 5vw, 56px)" }}
          >
            Perguntas
            <br />
            frequentes.
          </h2>
        </div>

        <div className="space-y-2">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className={`rounded-xl border overflow-hidden transition-all duration-200 ${
                open === i
                  ? "border-violet-200 dark:border-violet-500/30 bg-white dark:bg-white/4"
                  : "border-gray-100 dark:border-white/6 bg-white dark:bg-white/3 hover:border-gray-200 dark:hover:border-white/10"
              }`}
            >
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between px-6 py-5 text-left gap-4"
              >
                <span className="font-semibold text-gray-900 dark:text-white text-base">
                  {faq.q}
                </span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
                    open === i
                      ? "bg-violet-100 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400"
                      : "bg-gray-100 dark:bg-white/8 text-gray-400 dark:text-gray-600"
                  }`}
                >
                  {open === i ? <Minus className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                </span>
              </button>
              <div
                style={{
                  maxHeight: open === i ? "200px" : "0px",
                  overflow: "hidden",
                  transition: "max-height 0.3s ease",
                }}
              >
                <p className="px-6 pb-5 text-gray-500 dark:text-gray-400 leading-relaxed text-sm">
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
