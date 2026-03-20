export default function SocialProof() {
  const stats = [
    { value: "+500", label: "Conteúdos aprovados" },
    { value: "+50", label: "Agências ativas" },
    { value: "4.9★", label: "Satisfação" },
    { value: "1", label: "Ferramenta para tudo" },
  ];

  return (
    <section className="py-16 bg-gray-50/80 dark:bg-white/3 border-y border-gray-100 dark:border-white/6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-gray-400 dark:text-gray-600 mb-10">
          Usado por agências e freelancers para gerir conteúdo de forma profissional
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p
                className="font-extrabold text-gray-900 dark:text-white mb-1"
                style={{ fontSize: "clamp(28px, 3.5vw, 40px)" }}
              >
                {stat.value}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
