import { redirect, notFound } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import ContentDetail from "@/components/ContentDetail";

export default async function ContentDetailPage({ params }: { params: { id: string } }) {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const content = await ctx.db.content.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { id: true, name: true, email: true } },
      collaborator: { select: { id: true, name: true } },
      comments: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!content) notFound();

  const role = ctx.role;
  const isAdmin = role === "ADMIN" || role === "DIRECTOR";
  const isCollaborator = role === "COLLABORATOR";
  const isOwner = content.userId === ctx.userId;

  if (!isAdmin && !isCollaborator && !isOwner) redirect("/dashboard");

  return (
    <ContentDetail
      content={content as any}
      currentUser={{ id: ctx.userId, role, name: ctx.session.user.name || "" }}
      isAdmin={isAdmin}
    />
  );
}
