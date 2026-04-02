import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import ProfileClient from "@/components/ProfileClient";

export default async function ProfilePage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const user = await ctx.db.user.findUnique({
    where: { id: ctx.userId },
    select: { id: true, name: true, email: true, role: true, avatar: true },
  });

  if (!user) redirect("/login");

  return <ProfileClient profile={user} />;
}
