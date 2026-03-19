"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    q: "Posso testar grátis?",
    a: "Sim! Todos os planos incluem 7 dias grátis. Não precisa de cartão de crédito para começar. Explore todas as funcionalidades sem compromisso.",
  },
  {
    q: "Quantos utilizadores posso ter?",
    a: "O plano inclui até 5 utilizadores. Pode ter administradores, colaboradores e clientes — cada um com o seu nível de acesso e permissões.",
  },
  {
    q: "Funciona com que redes sociais?",
    a: "O Loop Tools integra com Instagram, Facebook, TikTok, LinkedIn, Twitter/X e mais, através da integração com Buffer. Publique em múltiplas plataformas com um clique.",
  },
  {
    q: "Preciso de cartão de crédito para testar?",
    a: "Não. Pode começar o período de teste gratuito de 7 dias sem introduzir qualquer informação de pagamento. Só é pedido cartão se decidir continuar após o período grátis.",
  },
  {
    q: "Posso cancelar a qualquer momento?",
    a: "Sim, sem taxas de cancelamento nem contratos de permanência. Cancele a qualquer momento diretamente nas definições da sua conta.",
  },
  {
    q: "O meu cliente precisa de criar conta?",
    a: "Não. O cliente recebe um link único para aprovar o conteúdo. Sem login, sem passwords, sem complicações. Basta clicar no link e aprovar.",
  },
];

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="faq" className="py-24 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block text-sm font-semibold text-violet-600 bg-violet-50 px-4 py-1.5 rounded-full mb-4 border border-violet-100">
            FAQ
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
            Perguntas Frequentes
          </h2>
          <p className="text-lg text-gray-500">Tem dúvidas? Temos respostas.</p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <div key={i}
              className={`border rounded-xl overflow-hidden transition-all ${open === i ? "border-violet-200 shadow-sm" : "border-gray-100"}`}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 transition-colors">
                <span className="font-semibold text-gray-900 pr-4">{faq.q}</span>
                <ChevronDown className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform duration-200 ${open === i ? "rotate-180 text-violet-600" : ""}`} />
              </button>
              {open === i && (
                <div className="px-6 pb-5">
                  <p className="text-gray-600 leading-relaxed">{faq.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
