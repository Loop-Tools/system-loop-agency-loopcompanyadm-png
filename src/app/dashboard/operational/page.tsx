import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";
import OperationalView from "@/components/OperationalView";
import { Briefcase } from "lucide-react";

export default async function OperationalPage({ searchParams }: { searchParams: { clientId?: string } }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!isAdminLevel((session.user as any).role)) redirect("/dashboard");

  const clientId = searchParams.clientId;

  const [internalUsers, client] = await Promise.all([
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
  ]);

  if (!client) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400 h-full">
        <Briefcase className="w-12 h-12 mb-4 opacity-25" />
        <p className="text-base text-center px-8">
          Selecione um cliente na barra lateral para ver os elementos operacionais.
        </p>
      </div>
    );
  }

  return (
    <OperationalView client={client as any} internalUsers={internalUsers as any} />
  );
}
