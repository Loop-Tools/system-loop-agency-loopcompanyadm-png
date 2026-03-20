const steps = [
  {
    number: "01",
    title: "Organize a operação",
    description: "Crie grupos, adicione tarefas, atribua à equipa e acompanhe tudo no quadro operacional.",
  },
  {
    number: "02",
    title: "Crie o conteúdo",
    description: "Adicione textos, imagens e vídeos para cada cliente, com data de publicação e rede social definidos.",
  },
  {
    number: "03",
    title: "Obtenha aprovação",
    description: "Revisão interna da equipa, depois o cliente aprova com um link único — sem criar conta.",
  },
  {
    number: "04",
    title: "Publique automaticamente",
    description: "O conteúdo vai ao ar na data e hora programados, direto nas redes sociais.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="como-funciona"
      className="bg-white dark:bg-[#09090B] border-t border-gray-100 dark:border-white/6"
      style={{ paddingTop: "clamp(80px, 10vw, 140px)", paddingBottom: "clamp(80px, 10vw, 140px)" }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-16 lg:mb-20">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400 mb-4">
            Como Funciona
          </p>
          <h2
            className="font-extrabold text-gray-950 dark:text-white leading-[1.06]"
            style={{ fontSize: "clamp(36px, 5vw, 60px)" }}
          >
            De zero a publicado
            <br />
            em 4 passos.
          </h2>
        </div>

        {/* Steps */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-0">
          {steps.map((step, i) => (
            <div
              key={step.number}
              className={`relative py-8 ${i < steps.length - 1 ? "lg:pr-8 lg:border-r border-gray-100 dark:border-white/6" : ""} ${i > 0 ? "lg:pl-8" : ""} ${i > 0 && i < 2 ? "sm:border-t border-gray-100 dark:border-white/6 sm:border-t-0" : ""}`}
            >
              {/* Big step number */}
              <div
                className="font-extrabold text-gray-900/6 dark:text-white/5 leading-none mb-4 select-none"
                style={{ fontSize: "clamp(64px, 9vw, 100px)" }}
                aria-hidden
              >
                {step.number}
              </div>

              {/* Step dot */}
              <div className="flex items-center gap-3 mb-4 -mt-6">
                <div className="w-8 h-8 rounded-full bg-violet-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {i + 1}
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden lg:block flex-1 h-px bg-gray-200 dark:bg-white/10" />
                )}
              </div>

              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">{step.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
