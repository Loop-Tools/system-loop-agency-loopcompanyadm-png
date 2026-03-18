import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import IntegrationsClient from "@/components/IntegrationsClient";

export default async function IntegrationsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const role = (session.user as any).role as string;
  if (role === "COLLABORATOR") redirect("/dashboard");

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
