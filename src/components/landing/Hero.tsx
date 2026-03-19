"use client";
import Link from "next/link";
import { CheckCircle2, Clock, MessageSquare, Star } from "lucide-react";

function MockApp() {
  return (
    <div className="relative w-full max-w-2xl mx-auto">
      {/* Glow */}
      <div className="absolute -inset-4 bg-gradient-to-r from-violet-600/20 to-purple-600/20 rounded-3xl blur-2xl" />

      <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
        {/* App header */}
        <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border-b border-gray-100">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-400" />
            <div className="w-3 h-3 rounded-full bg-yellow-400" />
            <div className="w-3 h-3 rounded-full bg-green-400" />
          </div>
          <div className="flex-1 mx-3 bg-white rounded-md border border-gray-200 px-3 py-1 text-xs text-gray-400">
            app.looptools.com/dashboard/content
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          {/* Header row */}
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-900 text-sm">Conteúdos da Semana</h3>
            <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-medium">8 pendentes</span>
          </div>

          {/* Content cards */}
          {[
            {
              title: "Post Instagram — Lançamento Produto",
              client: "TechCorp",
              status: "Aprovado pelo cliente",
              statusColor: "bg-emerald-100 text-emerald-700",
              date: "Hoje 14:00",
              icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />,
              avatar: "T",
              avatarColor: "bg-violet-500",
            },
            {
              title: "Reels — Campanha de Verão",
              client: "ModaBrand",
              status: "Em análise",
              statusColor: "bg-amber-100 text-amber-700",
              date: "Amanhã 10:00",
              icon: <Clock className="w-3.5 h-3.5 text-amber-500" />,
              avatar: "M",
              avatarColor: "bg-pink-500",
            },
            {
              title: "Carrossel — Dicas de Produtividade",
              client: "StartupXYZ",
              status: "Aguarda revisão",
              statusColor: "bg-blue-100 text-blue-700",
              date: "Sex 09:00",
              icon: <MessageSquare className="w-3.5 h-3.5 text-blue-500" />,
              avatar: "S",
              avatarColor: "bg-indigo-500",
            },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-violet-100 hover:bg-violet-50/30 transition-colors cursor-pointer">
              <div className={`w-8 h-8 rounded-lg ${item.avatarColor} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                {item.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-800 truncate">{item.title}</p>
                <p className="text-xs text-gray-400">{item.client} · {item.date}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {item.icon}
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.statusColor}`}>
                  {item.status}
                </span>
              </div>
            </div>
          ))}

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { label: "Publicados", value: "24", color: "text-emerald-600" },
              { label: "Em revisão", value: "8", color: "text-amber-600" },
              { label: "Agendados", value: "12", color: "text-violet-600" },
            ].map((stat) => (
              <div key={stat.label} className="bg-gray-50 rounded-lg p-2 text-center">
                <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-xs text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating badges */}
      <div className="absolute -top-4 -right-4 bg-white rounded-xl shadow-lg border border-gray-100 px-3 py-2 flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        <span className="text-xs font-semibold text-gray-700">Cliente aprovou!</span>
      </div>
      <div className="absolute -bottom-4 -left-4 bg-white rounded-xl shadow-lg border border-gray-100 px-3 py-2 flex items-center gap-2">
        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
        <span className="text-xs font-semibold text-gray-700">+500 equipas activas</span>
      </div>
    </div>
  );
}

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden bg-gradient-to-br from-slate-50 via-white to-violet-50">
      {/* Background decorations */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-violet-200/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-40 right-1/4 w-48 h-48 bg-pink-200/20 rounded-full blur-2xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Text */}
          <div>
            <div className="inline-flex items-center gap-2 bg-violet-50 border border-violet-100 rounded-full px-4 py-1.5 mb-6">
              <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
              <span className="text-sm text-violet-700 font-medium">Plataforma de Gestão de Conteúdo</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight mb-6">
              Crie, aprove e publique conteúdo{" "}
              <span className="bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                — tudo num só lugar.
              </span>
            </h1>

            <p className="text-lg text-gray-500 mb-8 leading-relaxed max-w-lg">
              O Loop Tools simplifica o fluxo de trabalho da sua equipa de conteúdo. Da ideia à publicação, sem emails perdidos nem aprovações esquecidas.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-10">
              <Link href="/login"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold text-white bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-700 hover:to-purple-800 shadow-lg shadow-violet-200 transition-all hover:scale-105 text-base">
                Comece grátis por 7 dias
              </Link>
              <button onClick={() => document.getElementById("como-funciona")?.scrollIntoView({ behavior: "smooth" })}
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-semibold text-gray-700 border-2 border-gray-200 hover:border-violet-300 hover:text-violet-700 transition-all text-base">
                Veja como funciona →
              </button>
            </div>

            <div className="flex items-center gap-6 text-sm text-gray-400">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> 7 dias grátis</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Sem cartão de crédito</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Cancele quando quiser</span>
            </div>
          </div>

          {/* Mock App */}
          <div className="lg:pl-8">
            <MockApp />
          </div>
        </div>
      </div>
    </section>
  );
}
