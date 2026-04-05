import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/superadmin";
import BackofficeClient from "@/components/BackofficeClient";
import { prisma } from "@/lib/db";

export default async function BackofficePage() {
  const session = await requireSuperAdmin();
  if (!session) redirect("/login");

  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { users: true, contents: true } },
      users: {
        where: { role: "ADMIN" },
        select: { name: true, email: true },
        take: 1,
      },
    },
  });

  return (
    <div className="min-h-screen" style={{ background: "#f7f4fc" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>Backoffice Loop Tools</h1>
            <p className="text-sm text-slate-500 mt-1">{tenants.length} tenant{tenants.length !== 1 ? "s" : ""} registado{tenants.length !== 1 ? "s" : ""}</p>
          </div>
          <a href="/dashboard" className="text-sm font-medium px-4 py-2 rounded-lg transition-colors hover:bg-slate-100" style={{ color: "#b870fc" }}>
            Voltar ao Dashboard
          </a>
        </div>
        <BackofficeClient tenants={JSON.parse(JSON.stringify(tenants))} />
      </div>
    </div>
  );
}
