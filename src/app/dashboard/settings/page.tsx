import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import SettingsClient from "@/components/SettingsClient";

export default async function SettingsPage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const user = await ctx.db.user.findUnique({
    where: { id: ctx.userId },
    select: { id: true, name: true, email: true, role: true, avatar: true },
  });

  if (!user) redirect("/login");

  const isAdmin = ctx.role === "ADMIN" || ctx.role === "DIRECTOR";

  return <SettingsClient profile={user} isAdmin={isAdmin} />;
}
