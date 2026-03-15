import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { STATUS_LABELS, STATUS_COLORS } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const isAdmin = (session.user as any).role === "ADMIN";

  const where = isAdmin ? {} : { userId: session.user.id! };

  const [totalContent, pendingCount, approvedCount, rejectedCount, recentContent] =
    await Promise.all([
      prisma.content.count({ where }),
      prisma.content.count({ where: { ...where, status: "PENDING" } }),
      prisma.content.count({ where: { ...where, status: { in: ["APPROVED", "SCHEDULED", "PUBLISHED"] } } }),
      prisma.content.count({ where: { ...where, status: "REJECTED" } }),
      prisma.content.findMany({
        where,
        include: { user: { select: { name: true } } },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
    ]);

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-slate-800">
          Olá, {session.user.name?.split(" ")[0]}!
        </h1>
        <p className="text-slate-500 mt-1">Aqui está o resumo do seu conteúdo</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
        {[
          { label: "Total de Conteúdos", value: totalContent, color: "bg-slate-100 text-slate-700" },
          { label: "Em Análise", value: pendingCount, color: "bg-yellow-100 text-yellow-700" },
          { label: "Aprovados", value: approvedCount, color: "bg-green-100 text-green-700" },
          { label: "Reprovados", value: rejectedCount, color: "bg-red-100 text-red-700" },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
            <p className="text-sm text-slate-500">{stat.label}</p>
            <p className="text-3xl font-bold text-slate-800 mt-1">{stat.value}</p>
            <div className={`inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-medium ${stat.color}`}>
              conteúdos
            </div>
          </div>
        ))}
      </div>

      {/* Recent Content */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">Atividade Recente</h2>
          <Link href="/dashboard/content" className="text-sky-500 hover:text-sky-600 text-sm font-medium">
            Ver todos →
          </Link>
        </div>
        <div className="divide-y divide-slate-50">
          {recentContent.map((item) => (
            <Link
              key={item.id}
              href={`/dashboard/content/${item.id}`}
              className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 truncate">{item.title}</p>
                <p className="text-sm text-slate-500 mt-0.5">
                  {isAdmin && `${item.user.name} • `}
                  {format(new Date(item.date), "dd MMM yyyy", { locale: ptBR })}
                </p>
              </div>
              <span className={`ml-4 text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_COLORS[item.status]}`}>
                {STATUS_LABELS[item.status]}
              </span>
            </Link>
          ))}
          {recentContent.length === 0 && (
            <p className="text-slate-500 text-center py-8">Nenhum conteúdo ainda</p>
          )}
        </div>
      </div>
    </div>
  );
}
