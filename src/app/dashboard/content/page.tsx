import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ContentList from "@/components/ContentList";
import Link from "next/link";
import { Plus } from "lucide-react";

export default async function ContentPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const role = (session.user as any).role as string;
  if (role === "COLLABORATOR") redirect("/dashboard");
  const isAdmin = role === "ADMIN" || role === "DIRECTOR";
  const isCollaborator = false;
  const isInternal = isAdmin || isCollaborator;

  let assignedClientIds: string[] = [];
  if (isCollaborator) {
    const assignments = await prisma.clientCollaborator.findMany({
      where: { collaboratorId: session.user.id! },
      select: { clientId: true },
    });
    assignedClientIds = assignments.map((a) => a.clientId);
  }

  // Statuses visible to the client: only after reviewer approves (CLIENT_REVIEW onwards)
  const CLIENT_VISIBLE_STATUSES = ["CLIENT_REVIEW", "CLIENT_APPROVED", "APPROVED", "SCHEDULED", "PUBLISHED", "REJECTED"];

  let where: any = {};
  if (isAdmin) { where = {}; }
  else if (isCollaborator) { where = assignedClientIds.length > 0 ? { userId: { in: assignedClientIds } } : { id: "none" }; }
  else { where = { userId: session.user.id!, status: { in: CLIENT_VISIBLE_STATUSES } }; }

  const contents = await prisma.content.findMany({
    where,
    include: {
      user: { select: { id: true, name: true } },
      comments: { select: { id: true } },
    },
    orderBy: { date: "asc" },
  });

  let clients: { id: string; name: string }[] = [];
  if (isAdmin) {
    clients = await prisma.user.findMany({ where: { role: "CLIENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  } else if (isCollaborator && assignedClientIds.length > 0) {
    clients = await prisma.user.findMany({ where: { id: { in: assignedClientIds }, role: "CLIENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 sm:mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1a0d2c]">Conteúdos</h1>
          <p className="text-slate-500 mt-1">Gerencie e aprove os conteúdos do calendário</p>
        </div>
        {isInternal && (
          <Link href="/dashboard/admin/content/new"
            className="flex items-center gap-2 font-medium px-4 py-2 rounded-lg text-sm transition-opacity hover:opacity-90"
            style={{ background: "#e67efa", color: "#1a0d2c" }}>
            <Plus className="w-4 h-4" /> Novo Conteúdo
          </Link>
        )}
      </div>
      <Suspense fallback={<div className="text-slate-400 text-sm py-8 text-center">A carregar...</div>}>
        <ContentList contents={contents as any} isAdmin={isAdmin} isCollaborator={isCollaborator} clients={clients} />
      </Suspense>
    </div>
  );
}
