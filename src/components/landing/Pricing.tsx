import Link from "next/link";
import { Check, Zap } from "lucide-react";

const commonFeatures = [
  "Todos os recursos incluídos",
  "Suporte por email",
  "Publicação ilimitada",
  "Até 5 utilizadores",
  "7 dias grátis",
];

const annualExtra = [
  "Prioridade no suporte",
  "Funcionalidades beta antecipadas",
];

export default function Pricing() {
  return (
    <section id="precos" className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block text-sm font-semibold text-violet-600 bg-violet-50 px-4 py-1.5 rounded-full mb-4 border border-violet-100">
            Preços
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
            Simples e acessível
          </h2>
          <p className="text-lg text-gray-500">Comece grátis. Sem surpresas.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Monthly */}
          <div className="bg-white rounded-2xl p-8 border border-gray-200 hover:border-violet-200 transition-all hover:shadow-lg">
            <div className="mb-6">
              <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">Mensal</p>
              <div className="flex items-end gap-1">
                <span className="text-4xl font-extrabold text-gray-900">R$ 19,90</span>
                <span className="text-gray-400 mb-1">/mês</span>
              </div>
              <p className="text-sm text-gray-500 mt-2">Ideal para começar</p>
            </div>

            <Link href="/login"
              className="block w-full text-center py-3 rounded-xl font-semibold text-violet-700 border-2 border-violet-200 hover:bg-violet-50 transition-all mb-8">
              Começar agora
            </Link>

            <ul className="space-y-3">
              {commonFeatures.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-gray-600">
                  <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          {/* Annual */}
          <div className="relative bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-8 shadow-xl shadow-violet-200">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="inline-flex items-center gap-1 bg-amber-400 text-amber-900 text-xs font-bold px-3 py-1 rounded-full shadow-md">
                <Zap className="w-3 h-3" /> Mais Popular · Poupe 17%
              </span>
            </div>

            <div className="mb-6">
              <p className="text-sm font-semibold text-violet-200 uppercase tracking-wide mb-2">Anual</p>
              <div className="flex items-end gap-1">
                <span className="text-4xl font-extrabold text-white">R$ 197,00</span>
                <span className="text-violet-300 mb-1">/ano</span>
              </div>
              <p className="text-sm text-violet-200 mt-2">Melhor custo-benefício</p>
            </div>

            <Link href="/login"
              className="block w-full text-center py-3 rounded-xl font-bold text-violet-700 bg-white hover:bg-violet-50 transition-all mb-8 shadow-md">
              Começar agora
            </Link>

            <ul className="space-y-3">
              {[...commonFeatures, ...annualExtra].map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-violet-100">
                  <Check className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-center text-sm text-gray-400 mt-8">
          7 dias grátis em qualquer plano. Cancele quando quiser. Sem taxas de cancelamento.
        </p>
      </div>
    </section>
  );
}
