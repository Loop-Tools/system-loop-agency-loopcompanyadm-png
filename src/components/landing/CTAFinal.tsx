import Link from "next/link";

export default function CTAFinal() {
  return (
    <section
      className="relative overflow-hidden bg-violet-600 dark:bg-violet-700 border-t border-violet-500/30"
      style={{ paddingTop: "clamp(80px, 10vw, 140px)", paddingBottom: "clamp(80px, 10vw, 140px)" }}
    >
      {/* Ambient background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/8 rounded-full blur-[80px]" />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-purple-500/30 rounded-full blur-[60px]" />
      </div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-200 mb-5">
          Comece hoje
        </p>
        <h2
          className="font-extrabold text-white leading-[1.06] mb-6"
          style={{ fontSize: "clamp(36px, 5vw, 60px)" }}
        >
          Pronto para simplificar
          <br />
          a sua agência?
        </h2>
        <p className="text-lg text-violet-200 mb-10 max-w-lg mx-auto">
          Junte-se a centenas de equipas que já trocaram 4 ferramentas por uma.
        </p>
        <Link
          href="/signup"
          className="inline-flex items-center gap-2 px-10 py-4 rounded-full font-bold text-violet-700 bg-white hover:bg-violet-50 shadow-2xl shadow-black/20 transition-all hover:scale-[1.02] text-base"
        >
          Comece grátis por 14 dias →
        </Link>
        <p className="mt-4 text-sm text-violet-300">
          Sem cartão de crédito · Cancele quando quiser
        </p>
      </div>
    </section>
  );
}
