import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";
import AdminClient from "@/components/AdminClient";

export default async function AdminPage() {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    redirect("/dashboard");
  }

  const clients = await ctx.db.user.findMany({
    where: { role: "CLIENT" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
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
