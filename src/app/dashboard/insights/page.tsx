import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import InsightsClient from "@/components/InsightsClient";

export default async function InsightsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const role = (session.user as any).role as string;
  if (role === "COLLABORATOR") redirect("/dashboard");
  const isAdmin = role === "ADMIN" || role === "DIRECTOR";
  const isCollaborator = role === "COLLABORATOR";
  const isInternal = isAdmin || isCollaborator;

  let clients: { id: string; name: string }[] = [];
  if (isAdmin) {
    clients = await prisma.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  } else if (isCollaborator) {
    const assignments = await prisma.clientCollaborator.findMany({
      where: { collaboratorId: session.user.id! },
      include: { client: { select: { id: true, name: true } } },
    });
    clients = assignments.map((a) => a.client);
  } else {
    clients = [{ id: session.user.id!, name: (session.user as any).name || "Minha conta" }];
  }

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto">
      <div className="mb-6 sm:mb-8 flex items-center gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-[#1a0d2c]">Insights</h1>
          <p className="text-slate-500 mt-1">Desempenho nas redes sociais</p>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: "rgba(230,127,250,0.15)", color: "#e67efa" }}>
          Dados demonstrativos
        </span>
      </div>
      <InsightsClient clients={clients} isInternal={isInternal} />
    </div>
  );
}

