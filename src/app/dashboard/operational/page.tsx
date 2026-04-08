import { getTenantContext } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { isAdminLevel, TASK_ASSIGNABLE_ROLES } from "@/lib/roles";
import OperationalView from "@/components/OperationalView";
import OperationalClientPicker from "@/components/OperationalClientPicker";

export default async function OperationalPage({ searchParams }: { searchParams: { clientId?: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");
  if (!isAdminLevel(ctx.role)) redirect("/dashboard");

  const clientId = searchParams.clientId;

  const [internalUsers, client, allClients] = await Promise.all([
    ctx.db.user.findMany({
      where: { role: { in: [...TASK_ASSIGNABLE_ROLES] } },
      select: { id: true, name: true, role: true, avatar: true },
      orderBy: { name: "asc" },
    }),
    clientId
      ? ctx.db.user.findFirst({
          where: { id: clientId, role: "CLIENT" },
          select: { id: true, name: true, email: true, avatar: true },
        })
      : Promise.resolve(null),
    ctx.db.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!client) {
    return <OperationalClientPicker clients={allClients as any} />;
  }

  return (
    <OperationalView client={client as any} internalUsers={internalUsers as any} allClients={allClients as any} />
  );
}
