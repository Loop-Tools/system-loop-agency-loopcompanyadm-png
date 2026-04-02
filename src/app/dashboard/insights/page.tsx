import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import InsightsClient from "@/components/InsightsClient";

export default async function InsightsPage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const role = ctx.role;
  if (role === "COLLABORATOR") redirect("/dashboard");
  const isAdmin = role === "ADMIN" || role === "DIRECTOR";
  const isCollaborator = role === "COLLABORATOR";
  const isInternal = isAdmin || isCollaborator;

  let clients: { id: string; name: string }[] = [];
  if (isAdmin) {
    clients = await ctx.db.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  } else if (isCollaborator) {
    const assignments = await ctx.db.clientCollaborator.findMany({
      where: { collaboratorId: ctx.userId },
      include: { client: { select: { id: true, name: true } } },
    });
    clients = assignments.map((a) => a.client);
  } else {
    clients = [{ id: ctx.userId, name: ctx.session.user.name || "Minha conta" }];
  }

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto">
      <InsightsClient clients={clients} />
    </div>
  );
}
