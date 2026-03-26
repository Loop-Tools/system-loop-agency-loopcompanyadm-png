import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ProfileClient from "@/components/ProfileClient";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id! },
    select: { id: true, name: true, email: true, role: true, avatar: true, notifyEmail: true, notifyWhatsapp: true, notifyApp: true },
  });

  if (!user) redirect("/login");

  return <ProfileClient profile={user} />;
}
