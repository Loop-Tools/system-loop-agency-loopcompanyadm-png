import Link from "next/link";
import { Check } from "lucide-react";

const commonFeatures = [
  "Gestão operacional completa",
  "Criação e aprovação de conteúdo",
  "Aprovação pelo cliente sem login",
  "Publicação nas redes sociais",
  "Até 5 utilizadores",
  "Suporte por email",
  "14 dias grátis",
];

const annualExtra = [
  "Prioridade no suporte",
  "Funcionalidades beta antecipadas",
];

export default function Pricing() {
  return (
    <section
      id="precos"
      className="bg-gray-50/80 dark:bg-white/2 border-t border-gray-100 dark:border-white/6"
      style={{ paddingTop: "clamp(80px, 10vw, 140px)", paddingBottom: "clamp(80px, 10vw, 140px)" }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400 mb-4">
            Preços
          </p>
          <h2
            className="font-extrabold text-gray-950 dark:text-white leading-[1.06] mb-4"
            style={{ fontSize: "clamp(36px, 5vw, 60px)" }}
          >
            Simples. Acessível.
            <br />
            Sem surpresas.
          </h2>
          <p className="text-lg text-gray-500 dark:text-gray-400">
            Comece grátis. Cancele quando quiser.
          </p>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-2 gap-5 max-w-2xl mx-auto">
          {/* Monthly */}
          <div className="bg-white dark:bg-white/4 rounded-2xl p-8 border border-gray-200 dark:border-white/8 hover:border-violet-200 dark:hover:border-violet-500/30 transition-all">
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-3">
                Mensal
              </p>
              <div className="flex items-end gap-1 mb-1">
                <span className="text-4xl font-extrabold text-gray-900 dark:text-white">R$ 19,90</span>
                <span className="text-gray-400 dark:text-gray-600 mb-1 ml-1">/mês</span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-500">Ideal para começar</p>
            </div>

            <Link
              href="/signup"
              className="block w-full text-center py-3 rounded-xl font-semibold text-violet-700 dark:text-violet-400 border-2 border-violet-200 dark:border-violet-500/30 hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-all mb-7"
            >
              Começar agora
            </Link>

            <ul className="space-y-3">
              {commonFeatures.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                  <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          {/* Annual — highlighted */}
          <div className="relative bg-white dark:bg-white/4 rounded-2xl p-8 border-2 border-violet-500 dark:border-violet-500/60 shadow-xl shadow-violet-500/10">
            {/* Glow */}
            <div className="absolute -inset-px rounded-2xl bg-violet-600/4 pointer-events-none" />

            {/* Badge */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
              <span className="inline-flex items-center bg-violet-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg shadow-violet-500/30">
                Mais popular · Poupe 17%
              </span>
            </div>

            <div className="mb-7 mt-2">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-3">
                Anual
              </p>
              <div className="flex items-end gap-1 mb-1">
                <span className="text-4xl font-extrabold text-gray-900 dark:text-white">R$ 197,00</span>
                <span className="text-gray-400 dark:text-gray-600 mb-1 ml-1">/ano</span>
              </div>
              <p className="text-sm text-violet-600 dark:text-violet-400 font-medium">
                Equivale a R$ 16,42/mês
              </p>
            </div>

            <Link
              href="/signup"
              className="relative block w-full text-center py-3 rounded-xl font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-500/30 transition-all mb-7"
            >
              Começar agora
            </Link>

            <ul className="space-y-3">
              {[...commonFeatures, ...annualExtra].map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                  <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-center text-sm text-gray-400 dark:text-gray-600 mt-8">
          14 dias grátis em qualquer plano · Cancele quando quiser · Sem cartão de crédito
        </p>
      </div>
    </section>
  );
}
