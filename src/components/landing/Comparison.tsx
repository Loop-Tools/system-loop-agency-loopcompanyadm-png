import { X, Check } from "lucide-react";

const withoutLoop = [
  { text: "Monday/ClickUp para gestão", cost: "~R$ 90/mês" },
  { text: "Planable/mLabs para conteúdo", cost: "~R$ 80/mês" },
  { text: "Emails e WhatsApp para aprovações", cost: "Caos incluído" },
  { text: "Spreadsheets para controlo", cost: "Horas perdidas" },
];

const withLoop = [
  "Gestão operacional completa",
  "Criação e organização de conteúdo",
  "Aprovação interna e pelo cliente",
  "Publicação nas redes sociais",
];

export default function Comparison() {
  return (
    <section
      className="bg-white dark:bg-[#09090B] border-t border-gray-100 dark:border-white/6"
      style={{ paddingTop: "clamp(80px, 10vw, 140px)", paddingBottom: "clamp(80px, 10vw, 140px)" }}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400 mb-4">
            Comparação
          </p>
          <h2
            className="font-extrabold text-gray-950 dark:text-white leading-[1.06]"
            style={{ fontSize: "clamp(32px, 4.5vw, 56px)" }}
          >
            Loop Tools vs.{" "}
            <span className="text-gray-400 dark:text-gray-600">usar múltiplas ferramentas</span>
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Without Loop */}
          <div className="bg-gray-50 dark:bg-white/3 rounded-2xl p-8 border border-gray-200 dark:border-white/8">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-500/10 flex items-center justify-center">
                <X className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <p className="font-bold text-gray-900 dark:text-white">Sem Loop Tools</p>
                <p className="text-xs text-gray-500 dark:text-gray-600">4 ferramentas diferentes</p>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {withoutLoop.map((item) => (
                <div
                  key={item.text}
                  className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-white dark:bg-white/4 border border-gray-100 dark:border-white/6"
                >
                  <div className="flex items-center gap-2">
                    <X className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">{item.text}</span>
                  </div>
                  <span className="text-xs font-semibold text-red-500 dark:text-red-400 ml-2 flex-shrink-0">
                    {item.cost}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-red-50 dark:bg-red-500/8 rounded-xl px-4 py-3 text-center border border-red-100 dark:border-red-500/15">
              <p className="text-2xl font-extrabold text-red-600 dark:text-red-400">+R$ 200/mês</p>
              <p className="text-xs text-red-500 dark:text-red-500 mt-0.5">mais dados espalhados por 4 ferramentas</p>
            </div>
          </div>

          {/* With Loop */}
          <div className="relative bg-white dark:bg-white/4 rounded-2xl p-8 border-2 border-violet-400 dark:border-violet-500/50 shadow-xl shadow-violet-500/8">
            <div className="absolute -inset-px rounded-2xl bg-violet-600/3 pointer-events-none" />

            <div className="relative flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center">
                <Check className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <p className="font-bold text-gray-900 dark:text-white">Com Loop Tools</p>
                <p className="text-xs text-violet-600 dark:text-violet-400 font-medium">Tudo num só lugar</p>
              </div>
            </div>

            <div className="relative space-y-3 mb-6">
              {withLoop.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 py-2.5 px-3 rounded-xl bg-violet-50 dark:bg-violet-500/8 border border-violet-100 dark:border-violet-500/15"
                >
                  <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 flex-shrink-0" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{item}</span>
                </div>
              ))}
            </div>

            <div className="relative bg-violet-600 rounded-xl px-4 py-3 text-center">
              <p className="text-2xl font-extrabold text-white">R$ 19,90/mês</p>
              <p className="text-xs text-violet-300 mt-0.5">tudo integrado · 1 login · 1 fatura</p>
            </div>
          </div>
        </div>

        <p className="text-center mt-8 text-sm text-gray-400 dark:text-gray-600">
          Economize mais de{" "}
          <span className="text-violet-600 dark:text-violet-400 font-semibold">R$ 180/mês</span>
          {" "}e trabalhe com muito mais foco.
        </p>
      </div>
    </section>
  );
}
