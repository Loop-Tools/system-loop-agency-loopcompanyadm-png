"use client";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import OperationalMockup from "./mockups/OperationalMockup";

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden bg-white dark:bg-[#09090B]">
      {/* Subtle dot grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle, #7C3AED 1px, transparent 1px)`,
          backgroundSize: "32px 32px",
          opacity: 0.04,
        }}
      />
      {/* Ambient glow */}
      <div className="absolute top-1/4 right-0 w-[600px] h-[600px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-purple-600/8 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32 w-full">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Text */}
          <div>
            {/* Tagline */}
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400 mb-5">
              A plataforma all-in-one para agências de conteúdo
            </p>

            {/* Headline */}
            <h1
              className="font-extrabold text-gray-950 dark:text-white leading-[1.04] mb-6"
              style={{ fontSize: "clamp(40px, 6vw, 72px)" }}
            >
              Operação, conteúdo
              <br />e aprovação.{" "}
              <span className="text-violet-600 dark:text-violet-400">
                Tudo
                <br />
                num só lugar.
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg text-gray-500 dark:text-gray-400 leading-relaxed mb-10 max-w-[520px]">
              Gerencie tarefas, crie conteúdo, obtenha aprovação do cliente e publique — sem precisar de Monday, ClickUp ou Planable. Uma só ferramenta para toda a agência.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center px-8 py-4 rounded-full font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-xl shadow-violet-500/30 transition-all hover:scale-[1.02] text-base"
              >
                Comece grátis por 14 dias
              </Link>
              <button
                onClick={() =>
                  document.getElementById("como-funciona")?.scrollIntoView({ behavior: "smooth" })
                }
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full font-semibold text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-white/12 hover:border-violet-400 dark:hover:border-violet-500 hover:text-violet-700 dark:hover:text-violet-400 transition-all text-base"
              >
                Veja como funciona ↓
              </button>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap items-center gap-5 text-sm text-gray-400 dark:text-gray-600">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> 14 dias grátis
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Sem cartão de crédito
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Cancele quando quiser
              </span>
            </div>
          </div>

          {/* Mockup */}
          <div className="relative">
            {/* Glow behind mockup */}
            <div className="absolute -inset-6 bg-violet-600/15 rounded-3xl blur-3xl pointer-events-none" />
            <div
              className="relative"
              style={{
                transform: "perspective(1200px) rotateY(-6deg) rotateX(2deg)",
                transformOrigin: "center center",
              }}
            >
              <OperationalMockup />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
