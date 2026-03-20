import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";
import OperationalView from "@/components/OperationalView";
import OperationalClientPicker from "@/components/OperationalClientPicker";

export default async function OperationalPage({ searchParams }: { searchParams: { clientId?: string } }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!isAdminLevel((session.user as any).role)) redirect("/dashboard");

  const clientId = searchParams.clientId;

  const [internalUsers, client, allClients] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["ADMIN", "DIRECTOR", "COLLABORATOR"] } },
      select: { id: true, name: true, role: true, avatar: true },
      orderBy: { name: "asc" },
    }),
    clientId
      ? prisma.user.findFirst({
          where: { id: clientId, role: "CLIENT" },
          select: { id: true, name: true, email: true, avatar: true },
        })
      : Promise.resolve(null),
    !clientId
      ? prisma.user.findMany({
          where: { role: "CLIENT" },
          select: { id: true, name: true, email: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  if (!client) {
    return <OperationalClientPicker clients={allClients as any} />;
  }

  return (
    <OperationalView client={client as any} internalUsers={internalUsers as any} />
  );
}
