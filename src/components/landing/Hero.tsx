"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Play } from "lucide-react";
import { useSignupModal } from "./LandingWrapper";

// ─── Card slot positions (front → back) ──────────────────────────────────────
const SLOTS = [
  { scale: 1,    y: 0,  rotate: 0,  opacity: 1,    z: 10 },
  { scale: 0.94, y: 24, rotate: 3,  opacity: 0.58, z: 9  },
  { scale: 0.88, y: 44, rotate: -4, opacity: 0.30, z: 8  },
  { scale: 0.82, y: 60, rotate: 5,  opacity: 0.12, z: 7  },
];

// ─── Mini browser chrome ──────────────────────────────────────────────────────
function Chrome({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-1.5 mb-3 flex-shrink-0">
      <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
      <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
      <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
      <span className="ml-2 text-[11px] text-white/50 font-medium">{label}</span>
    </div>
  );
}

// ─── Card 1: Kanban operacional ───────────────────────────────────────────────
function OperacionalCard() {
  const cols = [
    { label: "A Fazer",      color: "#b870fc", tasks: ["Criar post IG", "Briefing cliente"] },
    { label: "Em Progresso", color: "#f59e0b", tasks: ["Vídeo tutorial", "Story carrossel"] },
    { label: "Concluído",    color: "#10b981", tasks: ["Relatório mensal", "Arte Facebook"] },
  ];
  return (
    <>
      <Chrome label="Loop Tools — Operacional" />
      <div className="flex gap-2 flex-1 overflow-hidden min-h-0">
        {cols.map((col) => (
          <div key={col.label} className="flex-1 min-w-0 flex flex-col">
            <div className="flex items-center gap-1 mb-2 flex-shrink-0">
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: col.color }} />
              <span className="text-[10px] font-semibold text-white/60 truncate">{col.label}</span>
            </div>
            <div className="space-y-1.5">
              {col.tasks.map((task) => (
                <div key={task} className="bg-white/10 rounded-lg p-2">
                  <p className="text-[10px] font-medium text-white/85 leading-tight">{task}</p>
                  <div className="flex items-center gap-1 mt-1.5">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#b870fc]/60" />
                    <div className="flex-1 h-1 rounded-full bg-white/15" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ─── Card 2: Content list ─────────────────────────────────────────────────────
function ConteudoCard() {
  const items = [
    { title: "Reels — CarSpot",       net: "IG", status: "Aprovado",    sc: "#10b981" },
    { title: "Carousel — ModaBrand",  net: "FB", status: "Em Revisão",  sc: "#f59e0b" },
    { title: "Post — TechCorp",       net: "LI", status: "Pendente",    sc: "#9ca3af" },
  ];
  return (
    <>
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
          <span className="ml-2 text-[11px] text-white/50">Loop Tools — Conteúdos</span>
        </div>
        <span className="text-[10px] bg-white/20 text-white/80 px-2 py-0.5 rounded-md font-semibold">
          + Novo
        </span>
      </div>
      <div className="space-y-2 flex-1 overflow-hidden">
        {items.map((item) => (
          <div key={item.title} className="flex items-center gap-2 bg-white/10 rounded-lg p-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-white/20 to-white/5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold text-white/90 truncate">{item.title}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[9px] bg-white/15 text-white/60 px-1.5 py-0.5 rounded">{item.net}</span>
              </div>
            </div>
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
              style={{ color: item.sc, background: `${item.sc}25` }}
            >
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

// ─── Card 3: Approval ─────────────────────────────────────────────────────────
function AprovacaoCard() {
  return (
    <>
      <Chrome label="Loop Tools — Aprovação" />
      <div className="flex-1 bg-black/40 rounded-xl flex items-center justify-center relative mb-3 min-h-0">
        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
          <Play className="w-5 h-5 text-white ml-0.5" fill="white" />
        </div>
        <div className="absolute top-2 right-2 bg-yellow-400/90 text-yellow-900 text-[9px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
          Aguardando aprovação
        </div>
      </div>
      <div className="flex gap-2 flex-shrink-0">
        <button className="flex-1 py-2 rounded-lg bg-[#00b894] text-white text-xs font-bold">
          Aprovar
        </button>
        <button className="flex-1 py-2 rounded-lg border border-red-400/50 text-red-300 text-xs font-bold">
          Recusar
        </button>
      </div>
    </>
  );
}

// ─── Card 4: Publishing calendar ─────────────────────────────────────────────
function PublicacaoCard() {
  const allDays = Array.from({ length: 28 }, (_, i) => i + 1);
  const marked = [3, 7, 12, 15, 20, 22];
  return (
    <>
      <Chrome label="Loop Tools — Publicação" />
      <div className="grid grid-cols-7 gap-0.5 mb-2 flex-shrink-0">
        {allDays.map((d) => (
          <div
            key={d}
            className="h-7 rounded flex items-center justify-center text-[9px] font-medium"
            style={{
              background: marked.includes(d) ? "rgba(9,132,227,0.7)" : "transparent",
              color: marked.includes(d) ? "#fff" : "rgba(255,255,255,0.35)",
              fontWeight: marked.includes(d) ? 700 : 400,
            }}
          >
            {d}
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 pt-2 mt-auto flex-shrink-0">
        <p className="text-[10px] text-white/60 mb-1.5 font-medium">3 posts agendados para hoje</p>
        <div className="flex gap-1.5">
          {["IG", "FB", "TT", "LI"].map((n) => (
            <span
              key={n}
              className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center text-[8px] font-bold text-white/60"
            >
              {n}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

// ─── Card metadata ────────────────────────────────────────────────────────────
const CARDS = [
  { id: 0, gradientFrom: "#7c3aed", gradientTo: "#4c1d95", Content: OperacionalCard },
  { id: 1, gradientFrom: "#be185d", gradientTo: "#831843", Content: ConteudoCard   },
  { id: 2, gradientFrom: "#047857", gradientTo: "#064e3b", Content: AprovacaoCard  },
  { id: 3, gradientFrom: "#1d4ed8", gradientTo: "#1e3a8a", Content: PublicacaoCard },
];

// ─── Hero ─────────────────────────────────────────────────────────────────────
export default function Hero() {
  const openSignup = useSignupModal();
  const [active, setActive] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setActive((p) => (p + 1) % 4), 3500);
    return () => clearInterval(t);
  }, []);

  return (
    <section
      className="relative overflow-hidden flex flex-col justify-center"
      style={{
        minHeight: "100svh",
        background: "linear-gradient(160deg, #1a0d2c 0%, #0d0618 100%)",
      }}
    >
      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(184,112,252,0.5) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          opacity: 0.06,
        }}
      />
      {/* Center glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{
          width: "700px",
          height: "700px",
          background: "radial-gradient(circle, rgba(184,112,252,0.18) 0%, transparent 70%)",
        }}
      />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full">
        {/* ── Text ── */}
        <div className="text-center mb-12">
          {/* Tagline */}
          <p
            className="inline-block text-xs font-bold uppercase tracking-[0.25em] mb-6 px-4 py-1.5 rounded-full"
            style={{
              color: "#b870fc",
              background: "rgba(184,112,252,0.12)",
              border: "1px solid rgba(184,112,252,0.25)",
            }}
          >
            A plataforma all-in-one para agências
          </p>

          {/* Headline */}
          <h1
            className="font-extrabold text-white leading-[1.04] mb-6"
            style={{ fontSize: "clamp(36px, 5.5vw, 68px)" }}
          >
            Operação, conteúdo
            <br />e aprovação.{" "}
            <span style={{ color: "#b870fc" }}>
              Tudo
              <br />
              num só lugar.
            </span>
          </h1>

          {/* Subtitle */}
          <p
            className="leading-relaxed mb-10 mx-auto"
            style={{
              color: "rgba(255,255,255,0.6)",
              maxWidth: "540px",
              fontSize: "clamp(15px, 2vw, 18px)",
            }}
          >
            Substitua o Monday, o Planable e as planilhas. Uma só ferramenta para toda a agência.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-10">
            <button
              onClick={openSignup}
              className="inline-flex items-center justify-center px-8 py-4 rounded-full font-bold text-white transition-all hover:scale-[1.04] hover:brightness-110 text-base"
              style={{
                background: "#b870fc",
                boxShadow: "0 0 40px rgba(184,112,252,0.45)",
              }}
            >
              Comece grátis por 14 dias
            </button>
            <button
              onClick={() =>
                document.getElementById("como-funciona")?.scrollIntoView({ behavior: "smooth" })
              }
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full font-semibold transition-all text-base hover:underline"
              style={{ color: "#b870fc" }}
            >
              Veja como funciona ↓
            </button>
          </div>

          {/* Trust badges */}
          <div
            className="flex flex-wrap items-center justify-center gap-5 text-sm"
            style={{ color: "rgba(255,255,255,0.4)" }}
          >
            {["14 dias grátis", "Cancele quando quiser", "7 dias de garantia"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" style={{ color: "#b870fc" }} />
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* ── Card Deck ── */}
        <div
          className="relative mx-auto"
          style={{ height: "clamp(280px, 40vw, 380px)", maxWidth: "480px" }}
        >
          {CARDS.map((card, i) => {
            const slot = (i - active + 4) % 4;
            const s = SLOTS[slot];
            const { Content } = card;
            return (
              <motion.div
                key={card.id}
                animate={{ scale: s.scale, y: s.y, rotate: s.rotate, opacity: s.opacity }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                onClick={() => slot !== 0 && setActive(i)}
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: s.z,
                  cursor: slot !== 0 ? "pointer" : "default",
                  background: `linear-gradient(135deg, ${card.gradientFrom} 0%, ${card.gradientTo} 100%)`,
                  borderRadius: "18px",
                  border: "1px solid rgba(255,255,255,0.12)",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden",
                }}
              >
                <Content />
              </motion.div>
            );
          })}
        </div>

        {/* ── Dot indicators ── */}
        <div className="flex items-center justify-center gap-2.5 mt-8">
          {CARDS.map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className="rounded-full transition-all duration-300"
              style={{
                width: active === i ? "20px" : "8px",
                height: "8px",
                background: active === i ? "#b870fc" : "rgba(255,255,255,0.25)",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
