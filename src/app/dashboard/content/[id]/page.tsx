import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ContentDetail from "@/components/ContentDetail";

export default async function ContentDetailPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const content = await prisma.content.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { id: true, name: true, email: true, whatsapp: true, notifyWhatsapp: true } },
      collaborator: { select: { id: true, name: true } },
      comments: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!content) notFound();

  const role = (session.user as any).role as string;
  const isAdmin = role === "ADMIN" || role === "DIRECTOR";
  const isCollaborator = role === "COLLABORATOR";
  const isOwner = content.userId === session.user.id;

  if (!isAdmin && !isCollaborator && !isOwner) redirect("/dashboard");

  return (
    <ContentDetail
      content={content as any}
      currentUser={{ id: session.user.id!, role, name: session.user.name || "" }}
      isAdmin={isAdmin}
    />
  );
}
