import { FileText, Users, CheckSquare, CalendarClock } from "lucide-react";

const features = [
  {
    icon: FileText,
    color: "from-violet-500 to-purple-600",
    bgLight: "bg-violet-50",
    iconColor: "text-violet-600",
    title: "Criação de Conteúdo",
    description: "Organize ideias, escreva textos e anexe imagens e vídeos num só lugar. Mantenha tudo centralizado e acessível a toda a equipa.",
    highlights: ["Texto, imagem e vídeo", "Briefing criativo", "Histórico de versões"],
  },
  {
    icon: Users,
    color: "from-pink-500 to-rose-600",
    bgLight: "bg-pink-50",
    iconColor: "text-pink-600",
    title: "Aprovação Interna",
    description: "A sua equipa revê, comenta e aprova antes de enviar ao cliente. Fluxo estruturado com notificações automáticas.",
    highlights: ["Comentários em tempo real", "Notificações automáticas", "Controlo de acesso por função"],
  },
  {
    icon: CheckSquare,
    color: "from-emerald-500 to-teal-600",
    bgLight: "bg-emerald-50",
    iconColor: "text-emerald-600",
    title: "Aprovação pelo Cliente",
    description: "O cliente aprova ou pede alterações com um único clique. Sem emails, sem confusão. Tudo registado na plataforma.",
    highlights: ["Link único para o cliente", "Sem necessidade de login", "Feedback estruturado"],
  },
  {
    icon: CalendarClock,
    color: "from-amber-500 to-orange-600",
    bgLight: "bg-amber-50",
    iconColor: "text-amber-600",
    title: "Programação e Publicação",
    description: "Agende posts e publique direto no Instagram, Facebook, TikTok e mais. Automatize a publicação e poupe horas por semana.",
    highlights: ["Integração com Buffer", "Agendamento automático", "Múltiplas redes sociais"],
  },
];

export default function Features() {
  return (
    <section id="funcionalidades" className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block text-sm font-semibold text-violet-600 bg-violet-50 px-4 py-1.5 rounded-full mb-4 border border-violet-100">
            Funcionalidades
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
            Tudo o que precisa para gerir conteúdo
          </h2>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Do briefing à publicação, o Loop Tools cobre cada etapa do seu processo criativo.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title}
                className="bg-white rounded-2xl p-8 border border-gray-100 hover:border-violet-100 hover:shadow-lg hover:shadow-violet-50 transition-all group">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 shadow-md group-hover:scale-110 transition-transform`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-500 mb-5 leading-relaxed">{feature.description}</p>
                <ul className="space-y-2">
                  {feature.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-sm text-gray-600">
                      <span className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${feature.color} flex-shrink-0`} />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
