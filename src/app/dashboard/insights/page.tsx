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
      <InsightsClient clients={clients} />
    </div>
  );
}

