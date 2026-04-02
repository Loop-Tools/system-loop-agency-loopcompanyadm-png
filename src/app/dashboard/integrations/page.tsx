import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import IntegrationsClient from "@/components/IntegrationsClient";

export default async function IntegrationsPage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");
  if (ctx.role === "COLLABORATOR") redirect("/dashboard");

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Integrações</h1>
        <p className="text-slate-500 mt-1">Conecte sua conta do Buffer para agendamento automático</p>
      </div>
      <IntegrationsClient />
    </div>
  );
}
