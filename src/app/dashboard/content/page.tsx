import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ContentList from "@/components/ContentList";
import ContentListV2 from "@/components/ContentListV2";
import { isRedesign } from "@/lib/feature-flags";
import Link from "next/link";
import { Plus } from "lucide-react";

const PAGE_SIZE = 50;

export default async function ContentPage({ searchParams }: { searchParams: { page?: string } }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const role = (session.user as any).role as string;
  const email = (session.user as any).email as string | undefined;
  if (role === "COLLABORATOR") redirect("/dashboard");
  const isAdmin = role === "ADMIN" || role === "DIRECTOR";
  const isInternal = isAdmin;

  const CLIENT_VISIBLE_STATUSES = ["CLIENT_REVIEW", "CLIENT_APPROVED", "APPROVED", "SCHEDULED", "PUBLISHED", "REJECTED"];
  const where: any = isAdmin ? {} : { userId: session.user.id!, status: { in: CLIENT_VISIBLE_STATUSES } };

  const page = Math.max(1, parseInt(searchParams.page || "1", 10));
  const skip = (page - 1) * PAGE_SIZE;

  const [contents, total] = await Promise.all([
    prisma.content.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        comments: { select: { id: true } },
      },
      orderBy: { date: "asc" },
      take: PAGE_SIZE,
      skip,
    }),
    prisma.content.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  let clients: { id: string; name: string }[] = [];
  if (isAdmin) {
    clients = await prisma.user.findMany({ where: { role: "CLIENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } });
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
        {isRedesign(email) ? (
          <ContentListV2
            contents={contents as any}
            isAdmin={isAdmin}
            isCollaborator={false}
            clients={clients}
            page={page}
            totalPages={totalPages}
            total={total}
          />
        ) : (
          <ContentList
            contents={contents as any}
            isAdmin={isAdmin}
            isCollaborator={false}
            clients={clients}
            page={page}
            totalPages={totalPages}
            total={total}
          />
        )}
      </Suspense>
    </div>
  );
}
