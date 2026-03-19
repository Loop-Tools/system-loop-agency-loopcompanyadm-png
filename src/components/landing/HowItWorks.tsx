import { PenLine, Send, ThumbsUp, Rocket } from "lucide-react";

const steps = [
  {
    number: "01",
    icon: PenLine,
    title: "Crie o conteúdo",
    description: "Escreva o post, adicione imagens e vídeos, defina a data de publicação e o briefing criativo.",
    color: "from-violet-500 to-purple-600",
    highlight: "text-violet-600",
    bg: "bg-violet-50",
  },
  {
    number: "02",
    icon: Send,
    title: "Envie para revisão",
    description: "A equipa interna revê o conteúdo, deixa comentários e sugere melhorias antes de chegar ao cliente.",
    color: "from-pink-500 to-rose-600",
    highlight: "text-pink-600",
    bg: "bg-pink-50",
  },
  {
    number: "03",
    icon: ThumbsUp,
    title: "Obtenha aprovação",
    description: "O cliente recebe um link único, revê o conteúdo e aprova — ou pede alterações — com um clique.",
    color: "from-emerald-500 to-teal-600",
    highlight: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    number: "04",
    icon: Rocket,
    title: "Publique automaticamente",
    description: "O conteúdo vai ao ar na data e hora que escolheu, direto nas redes sociais. Zero trabalho manual.",
    color: "from-amber-500 to-orange-600",
    highlight: "text-amber-600",
    bg: "bg-amber-50",
  },
];

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block text-sm font-semibold text-violet-600 bg-violet-50 px-4 py-1.5 rounded-full mb-4 border border-violet-100">
            Como Funciona
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
            De zero a publicado em 4 passos
          </h2>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Um fluxo simples e estruturado que elimina o caos das aprovações por email.
          </p>
        </div>

        <div className="relative">
          {/* Connecting line (desktop) */}
          <div className="hidden lg:block absolute top-16 left-0 right-0 h-0.5 bg-gradient-to-r from-violet-200 via-pink-200 to-amber-200 mx-32" />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, i) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className="relative flex flex-col items-center text-center">
                  {/* Number badge */}
                  <div className="relative mb-6">
                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-lg z-10 relative`}>
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white border-2 border-gray-100 flex items-center justify-center text-xs font-bold text-gray-400 shadow-sm">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">{step.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
