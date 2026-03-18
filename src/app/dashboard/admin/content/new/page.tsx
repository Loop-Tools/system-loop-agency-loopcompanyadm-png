import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";
import ContentForm from "@/components/ContentForm";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default async function NewContentPage() {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    redirect("/dashboard");
  }

  const clients = await prisma.user.findMany({
    where: { role: "CLIENT" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  if (clients.length === 0) {
    redirect("/dashboard/admin");
  }

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto">
      <Link
        href="/dashboard/content"
        className="flex items-center gap-2 text-slate-400 hover:text-slate-600 mb-6 text-sm"
      >
        <ChevronLeft className="w-4 h-4" />
        Voltar para conteúdos
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Novo Conteúdo</h1>
        <p className="text-slate-500 mt-1">
          Adicione o link do Google Drive para que o cliente visualize direto no app
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
        <ContentForm clients={clients} />
      </div>
    </div>
  );
}
