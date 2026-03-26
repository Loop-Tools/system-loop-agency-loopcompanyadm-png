import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";
import AdminClient from "@/components/AdminClient";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    redirect("/dashboard");
  }

  const clients = await prisma.user.findMany({
    where: { role: "CLIENT" },
    select: {
      id: true,
      name: true,
      email: true,
      whatsapp: true,
      createdAt: true,
      _count: { select: { contents: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Gerenciar Clientes</h1>
        <p className="text-slate-500 mt-1">Adicione e gerencie os clientes da agência</p>
      </div>
      <AdminClient clients={clients as any} />
    </div>
  );
}
