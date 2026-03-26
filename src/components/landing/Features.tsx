"use client";
import { useEffect, useRef, useState } from "react";

// ── Mini visual components ────────────────────────────────────────────────────

function KanbanVisual() {
  const cols = [
    { label: "A Fazer", color: "#b870fc", tasks: ["Criar post IG", "Briefing cliente"] },
    { label: "Em Progresso", color: "#f59e0b", tasks: ["Vídeo tutorial"] },
    { label: "Concluído", color: "#10b981", tasks: ["Relatório mensal", "Arte FB"] },
  ];
  return (
    <div
      className="rounded-2xl p-5 w-full max-w-sm mx-auto"
      style={{
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "16px",
        boxShadow: "0 0 80px rgba(184,112,252,0.2)",
      }}
    >
      <div className="flex items-center gap-1.5 mb-4">
        <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
        <span className="ml-2 text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>
          Loop Tools — Operacional
        </span>
      </div>
      <div className="flex gap-2">
        {cols.map((col) => (
          <div key={col.label} className="flex-1 min-w-0">
            <div className="flex items-center gap-1 mb-2">
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: col.color }} />
              <span className="text-[9px] font-semibold truncate" style={{ color: "rgba(255,255,255,0.55)" }}>
                {col.label}
              </span>
            </div>
            <div className="space-y-1.5">
              {col.tasks.map((task) => (
                <div
                  key={task}
                  className="rounded-lg p-2"
                  style={{ background: "rgba(255,255,255,0.08)" }}
                >
                  <p className="text-[10px] font-medium leading-tight" style={{ color: "rgba(255,255,255,0.85)" }}>
                    {task}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5">
                    <div className="w-3.5 h-3.5 rounded-full" style={{ background: "rgba(184,112,252,0.6)" }} />
                    <div className="flex-1 h-1 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ContentListVisual() {
  const items = [
    { title: "Reels — CarSpot", net: "IG", status: "Aprovado", sc: "#10b981" },
    { title: "Carousel — ModaBrand", net: "FB", status: "Em Revisão", sc: "#f59e0b" },
    { title: "Post — TechCorp", net: "LI", status: "Pendente", sc: "#9ca3af" },
  ];
  return (
    <div
      className="rounded-2xl p-5 w-full max-w-sm mx-auto"
      style={{
        background: "#f9f9fb",
        border: "1px solid rgba(0,0,0,0.07)",
        borderRadius: "16px",
        boxShadow: "0 8px 40px rgba(0,0,0,0.06)",
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
          <span className="ml-2 text-[11px]" style={{ color: "rgba(0,0,0,0.35)" }}>
            Loop Tools — Conteúdos
          </span>
        </div>
        <span
          className="text-[10px] font-semibold px-2 py-0.5 rounded-md"
          style={{ background: "#b870fc", color: "#fff" }}
        >
          + Novo
        </span>
      </div>
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.title}
            className="flex items-center gap-2 p-2 rounded-lg"
            style={{ background: "#ffffff", border: "1px solid rgba(0,0,0,0.06)" }}
          >
            <div
              className="w-9 h-9 rounded-lg flex-shrink-0"
              style={{ background: "linear-gradient(135deg, rgba(184,112,252,0.2), rgba(184,112,252,0.05))" }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold truncate" style={{ color: "#000" }}>
                {item.title}
              </p>
              <span
                className="text-[9px] px-1.5 py-0.5 rounded"
                style={{ background: "rgba(0,0,0,0.06)", color: "rgba(0,0,0,0.45)" }}
              >
                {item.net}
              </span>
            </div>
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
              style={{ color: item.sc, background: `${item.sc}20` }}
            >
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewVisual() {
  return (
    <div
      className="rounded-2xl p-5 w-full max-w-sm mx-auto"
      style={{
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "16px",
        boxShadow: "0 0 80px rgba(184,112,252,0.15)",
      }}
    >
      <div className="flex items-center gap-1.5 mb-4">
        <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
        <span className="ml-2 text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>
          Loop Tools — Revisão Interna
        </span>
      </div>
      <div className="rounded-xl mb-3 p-3" style={{ background: "rgba(255,255,255,0.06)" }}>
        <p className="text-[11px] font-semibold mb-1" style={{ color: "rgba(255,255,255,0.9)" }}>
          Post — CarSpot Novembro
        </p>
        <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.5)" }}>
          Criado por Ana · há 2h
        </p>
      </div>
      <div className="space-y-2 mb-3">
        {[
          { name: "Ana", comment: "Texto revisado, ok!", avatar: "#b870fc" },
          { name: "João", comment: "Imagem aprovada ✓", avatar: "#10b981" },
        ].map((c) => (
          <div key={c.name} className="flex items-start gap-2">
            <div
              className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[9px] font-bold text-white"
              style={{ background: c.avatar }}
            >
              {c.name[0]}
            </div>
            <div className="flex-1 rounded-lg px-2.5 py-1.5" style={{ background: "rgba(255,255,255,0.07)" }}>
              <p className="text-[10px] font-semibold" style={{ color: "rgba(255,255,255,0.85)" }}>
                {c.name}
              </p>
              <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.5)" }}>
                {c.comment}
              </p>
            </div>
          </div>
        ))}
      </div>
      <button
        className="w-full py-2 rounded-lg text-xs font-bold text-white"
        style={{ background: "#b870fc" }}
      >
        Enviar para cliente
      </button>
    </div>
  );
}

function ApprovalVisual() {
  return (
    <div
      className="rounded-2xl p-5 w-full max-w-sm mx-auto"
      style={{
        background: "#f9f9fb",
        border: "1px solid rgba(0,0,0,0.07)",
        borderRadius: "16px",
        boxShadow: "0 8px 40px rgba(0,0,0,0.06)",
      }}
    >
      <div className="flex items-center gap-1.5 mb-4">
        <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
        <span className="ml-2 text-[11px]" style={{ color: "rgba(0,0,0,0.35)" }}>
          Loop Tools — Aprovação
        </span>
      </div>
      <div
        className="rounded-xl mb-3 h-24 flex items-center justify-center relative"
        style={{ background: "linear-gradient(135deg, #1a0d2c, #2d1654)" }}
      >
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.2)" }}
        >
          <svg className="w-5 h-5 text-white ml-0.5" fill="white" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
        <div
          className="absolute top-2 right-2 text-[9px] font-bold px-2 py-0.5 rounded-full"
          style={{ background: "#f59e0b", color: "#000" }}
        >
          Aguardando aprovação
        </div>
      </div>
      <p className="text-[11px] font-semibold mb-3" style={{ color: "#000" }}>
        Reels Novembro — CarSpot
      </p>
      <div className="flex gap-2">
        <button
          className="flex-1 py-2 rounded-lg text-xs font-bold text-white"
          style={{ background: "#10b981" }}
        >
          Aprovar
        </button>
        <button
          className="flex-1 py-2 rounded-lg text-xs font-bold"
          style={{ border: "1px solid rgba(239,68,68,0.5)", color: "#ef4444" }}
        >
          Pedir alterações
        </button>
      </div>
    </div>
  );
}

function PublishVisual() {
  const socials = [
    { name: "IG", color: "#e1306c" },
    { name: "FB", color: "#1877f2" },
    { name: "TT", color: "#010101" },
    { name: "LI", color: "#0a66c2" },
  ];
  const marked = [3, 7, 12, 15, 20, 22];
  return (
    <div
      className="rounded-2xl p-5 w-full max-w-sm mx-auto"
      style={{
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "16px",
        boxShadow: "0 0 80px rgba(184,112,252,0.15)",
      }}
    >
      <div className="flex items-center gap-1.5 mb-4">
        <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
        <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
        <span className="ml-2 text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>
          Loop Tools — Publicação
        </span>
      </div>
      <div className="flex gap-2 mb-4 justify-center">
        {socials.map((s) => (
          <div
            key={s.name}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
            style={{ background: s.color }}
          >
            {s.name}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5 mb-2">
        {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
          <div
            key={d}
            className="h-7 rounded flex items-center justify-center text-[9px] font-medium"
            style={{
              background: marked.includes(d) ? "#b870fc" : "transparent",
              color: marked.includes(d) ? "#fff" : "rgba(255,255,255,0.35)",
              fontWeight: marked.includes(d) ? 700 : 400,
            }}
          >
            {d}
          </div>
        ))}
      </div>
      <p className="text-[10px] text-center" style={{ color: "rgba(255,255,255,0.5)" }}>
        3 posts agendados para hoje
      </p>
    </div>
  );
}

// ── Block component ───────────────────────────────────────────────────────────

interface Block {
  dark: boolean;
  reverse: boolean;
  badge?: string;
  title: string;
  description: string;
  link?: string;
  visual: React.ReactNode;
}

const blocks: Block[] = [
  {
    dark: true,
    reverse: false,
    badge: "Exclusivo",
    title: "Gerencie toda a operação da agência",
    description:
      "Kanban, tarefas, prazos, calendário e visão por cliente. Tudo o que o Monday e o ClickUp fazem, mas dentro da mesma ferramenta onde você gere o conteúdo.",
    link: "Saiba mais →",
    visual: <KanbanVisual />,
  },
  {
    dark: false,
    reverse: true,
    title: "Crie e organize todo o conteúdo",
    description:
      "Posts, reels, stories, carrosseis. Organize por cliente, por rede social ou por data de publicação. Nada se perde, nada se duplica.",
    visual: <ContentListVisual />,
  },
  {
    dark: true,
    reverse: false,
    title: "Revisão interna antes de enviar ao cliente",
    description:
      "Toda a equipa revisa antes do cliente ver. Comentários, anotações e aprovação interna num só lugar.",
    visual: <ReviewVisual />,
  },
  {
    dark: false,
    reverse: true,
    title: "O cliente aprova com um clique",
    description:
      "O cliente recebe um link, vê a prévia, e aprova ou pede alterações. Sem login, sem apps, sem complicações.",
    visual: <ApprovalVisual />,
  },
  {
    dark: true,
    reverse: false,
    title: "Publique direto nas redes sociais",
    description:
      "Agende publicações e deixe o Loop Tools fazer o resto. Instagram, Facebook, TikTok, LinkedIn e mais.",
    visual: <PublishVisual />,
  },
];

function BlockSection({ block, index }: { block: Block; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const textColor = block.dark ? "#ffffff" : "#000000";
  const subColor = block.dark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)";
  const bg = block.dark ? "#1a0d2c" : "#ffffff";

  return (
    <div style={{ background: bg }} className="py-20 sm:py-24">
      <div
        ref={ref}
        className={`max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12 lg:gap-20 lg:items-center transition-all duration-700 ease-out ${
          visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        } ${block.reverse ? "lg:flex-row-reverse" : "lg:flex-row"}`}
      >
        {/* Text */}
        <div className="flex-1 min-w-0">
          {block.badge && (
            <span
              className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-5"
              style={{
                background: "rgba(184,112,252,0.15)",
                color: "#b870fc",
                border: "1px solid rgba(184,112,252,0.3)",
              }}
            >
              {block.badge}
            </span>
          )}
          <h3
            className="font-bold leading-tight mb-5"
            style={{ fontSize: "clamp(28px, 3.5vw, 36px)", color: textColor }}
          >
            {block.title}
          </h3>
          <p className="leading-relaxed mb-6 max-w-md" style={{ fontSize: "16px", color: subColor }}>
            {block.description}
          </p>
          {block.link && (
            <a
              href="#"
              className="text-sm font-semibold transition-all hover:underline"
              style={{ color: "#b870fc" }}
            >
              {block.link}
            </a>
          )}
        </div>

        {/* Visual */}
        <div className="flex-1 flex justify-center">
          {block.visual}
        </div>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export default function Features() {
  return (
    <section id="funcionalidades">
      {/* Header */}
      <div className="py-24 text-center" style={{ background: "#1a0d2c" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <span
            className="inline-block text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-6"
            style={{
              background: "rgba(184,112,252,0.15)",
              color: "#b870fc",
              border: "1px solid rgba(184,112,252,0.3)",
            }}
          >
            Funcionalidades
          </span>
          <h2
            className="font-bold leading-tight mb-5 text-white"
            style={{ fontSize: "clamp(36px, 4.5vw, 52px)" }}
          >
            Uma plataforma. Zero ferramentas extras.
          </h2>
          <p className="text-lg" style={{ color: "rgba(255,255,255,0.6)" }}>
            Do operacional à publicação, tudo acontece aqui dentro.
          </p>
        </div>
      </div>

      {/* Alternating blocks */}
      {blocks.map((block, i) => (
        <BlockSection key={i} block={block} index={i} />
      ))}
    </section>
  );
}
