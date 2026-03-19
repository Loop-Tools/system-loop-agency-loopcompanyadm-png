import Link from "next/link";

export default function CTAFinal() {
  return (
    <section className="py-24 bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-800 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=60 height=60 viewBox=0 0 60 60 xmlns=http://www.w3.org/2000/svg%3E%3Cg fill=none fill-rule=evenodd%3E%3Cg fill=%23ffffff fill-opacity=0.04%3E%3Cpath d=M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')]" />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl sm:text-5xl font-extrabold text-white mb-6 leading-tight">
          Pronto para simplificar o seu fluxo de conteúdo?
        </h2>
        <p className="text-xl text-violet-200 mb-10 max-w-2xl mx-auto">
          Junte-se a centenas de equipas que já usam o Loop Tools para criar, aprovar e publicar conteúdo sem esforço.
        </p>
        <Link href="/login"
          className="inline-flex items-center gap-2 px-10 py-5 rounded-xl font-bold text-violet-700 bg-white hover:bg-violet-50 shadow-2xl shadow-black/20 transition-all hover:scale-105 text-lg">
          Comece grátis por 7 dias →
        </Link>
        <p className="mt-4 text-sm text-violet-300">Sem cartão de crédito · Cancele quando quiser</p>
      </div>
    </section>
  );
}
