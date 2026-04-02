import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";
import CollaboratorsClient from "@/components/CollaboratorsClient";

export default async function CollaboratorsPage() {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    redirect("/dashboard");
  }

  const [collaborators, clients] = await Promise.all([
    ctx.db.user.findMany({
      where: { role: { in: ["COLLABORATOR", "DIRECTOR", "ADMIN", "COMERCIAL"] } },
      select: {
        id: true, name: true, email: true, role: true, createdAt: true,
        collaboratorOf: {
          include: { client: { select: { id: true, name: true } } },
        },
      },
      orderBy: { name: "asc" },
    }),
    ctx.db.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#1a0d2c]">Colaboradores</h1>
        <p className="text-slate-500 mt-1">Crie colaboradores e associe-os aos clientes</p>
      </div>
      <CollaboratorsClient collaborators={collaborators as any} clients={clients} />
    </div>
  );
}
