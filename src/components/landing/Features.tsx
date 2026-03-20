import OperationalMockup from "./mockups/OperationalMockup";
import ContentMockup from "./mockups/ContentMockup";
import ApprovalMockup from "./mockups/ApprovalMockup";
import { Users, CalendarClock } from "lucide-react";

const blocks = [
  {
    badge: "Exclusivo",
    badgeColor: "bg-violet-100 dark:bg-violet-500/15 text-violet-700 dark:text-violet-400",
    title: "Gerencie toda a\noperação da agência",
    description:
      "Kanban, tarefas, prazos, calendário e visão por cliente. Tudo o que o Monday e o ClickUp fazem, mas dentro da mesma ferramenta onde você gere o conteúdo. Zero contexto perdido.",
    highlights: ["Quadro kanban e lista", "Atribuição por pessoa", "Prazos e calendário", "Visão por cliente"],
    mockup: <OperationalMockup />,
    reverse: false,
  },
  {
    badge: "Organização",
    badgeColor: "bg-sky-100 dark:bg-sky-500/15 text-sky-700 dark:text-sky-400",
    title: "Crie e organize\ntodo o conteúdo",
    description:
      "Textos, imagens, vídeos — tudo organizado por cliente, com data de publicação e rede social definidos. Nada se perde, nada se duplica.",
    highlights: ["Texto, imagem e vídeo", "Organização por cliente", "Data e rede definidos", "Briefing criativo"],
    mockup: <ContentMockup />,
    reverse: true,
  },
  {
    badge: "Aprovação",
    badgeColor: "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    title: "O cliente aprova\ncom um clique",
    description:
      "O cliente recebe um link único, vê a prévia exatamente como vai ficar, e aprova ou pede alterações. Sem criar conta, sem instalar nada, sem emails com anexos.",
    highlights: ["Link único para o cliente", "Sem necessidade de login", "Prévia real do conteúdo", "Feedback estruturado"],
    mockup: <ApprovalMockup />,
    reverse: false,
  },
];

const extraFeatures = [
  {
    icon: Users,
    title: "Aprovação Interna",
    description:
      "A equipa revê, comenta e garante que está perfeito antes do cliente ver. Fluxo estruturado com notificações automáticas.",
  },
  {
    icon: CalendarClock,
    title: "Publique nas Redes Sociais",
    description:
      "Agende e publique no Instagram, Facebook, TikTok, LinkedIn e mais. Na data e hora que escolher. Zero trabalho manual.",
  },
];

export default function Features() {
  return (
    <section id="funcionalidades" className="bg-white dark:bg-[#09090B]">
      {/* Section header */}
      <div
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
        style={{ paddingTop: "clamp(80px, 10vw, 140px)", paddingBottom: "clamp(60px, 7vw, 100px)" }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400 mb-4">
          Funcionalidades
        </p>
        <h2
          className="font-extrabold text-gray-950 dark:text-white leading-[1.06] mb-5"
          style={{ fontSize: "clamp(36px, 5vw, 60px)" }}
        >
          Uma plataforma.
          <br />
          Zero ferramentas extras.
        </h2>
        <p className="text-lg text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
          Do operacional à publicação, tudo acontece aqui dentro.
        </p>
      </div>

      {/* Editorial blocks */}
      {blocks.map((block, i) => (
        <div
          key={i}
          className={`border-t border-gray-100 dark:border-white/6 ${
            i % 2 === 1 ? "bg-gray-50/50 dark:bg-white/2" : ""
          }`}
        >
          <div
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center ${
              block.reverse ? "lg:flex lg:flex-row-reverse" : ""
            }`}
            style={{ paddingTop: "clamp(60px, 8vw, 120px)", paddingBottom: "clamp(60px, 8vw, 120px)" }}
          >
            {/* Text */}
            <div className={block.reverse ? "lg:ml-8" : ""}>
              <span className={`inline-block text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-5 ${block.badgeColor}`}>
                {block.badge}
              </span>
              <h3
                className="font-extrabold text-gray-950 dark:text-white leading-[1.08] mb-5 whitespace-pre-line"
                style={{ fontSize: "clamp(28px, 4vw, 48px)" }}
              >
                {block.title}
              </h3>
              <p className="text-base text-gray-500 dark:text-gray-400 leading-relaxed mb-7 max-w-[440px]">
                {block.description}
              </p>
              <ul className="space-y-2.5">
                {block.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                    <span className="w-5 h-5 rounded-full bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center flex-shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-600 dark:bg-violet-400" />
                    </span>
                    {h}
                  </li>
                ))}
              </ul>
            </div>

            {/* Mockup */}
            <div className="relative">
              <div className="absolute -inset-4 bg-violet-600/8 rounded-3xl blur-3xl pointer-events-none" />
              <div className="relative">
                {block.mockup}
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Extra features row */}
      <div
        className="border-t border-gray-100 dark:border-white/6 bg-gray-50/50 dark:bg-white/2"
        style={{ paddingTop: "clamp(60px, 8vw, 100px)", paddingBottom: "clamp(60px, 8vw, 100px)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-6">
            {extraFeatures.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white dark:bg-white/4 rounded-2xl p-8 border border-gray-100 dark:border-white/8 hover:border-violet-200 dark:hover:border-violet-500/30 transition-all hover:-translate-y-0.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center mb-5">
                    <Icon className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{feat.title}</h3>
                  <p className="text-gray-500 dark:text-gray-400 leading-relaxed text-sm">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
