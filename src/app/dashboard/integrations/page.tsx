import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import IntegrationsClient from "@/components/IntegrationsClient";

export default async function IntegrationsPage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");
  if (ctx.role === "COLLABORATOR") redirect("/dashboard");

  // Fetch clients for admin to pick which client to connect
  const clients = await ctx.db.user.findMany({
    where: { role: "CLIENT" },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Integrações — Redes Sociais</h1>
        <p className="text-slate-500 mt-1">Conecte as redes sociais dos seus clientes para publicação e insights</p>
      </div>
      <IntegrationsClient clients={clients} />
    </div>
  );
}
