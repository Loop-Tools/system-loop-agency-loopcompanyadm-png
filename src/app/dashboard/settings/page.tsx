import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import SettingsClient from "@/components/SettingsClient";

export default async function SettingsPage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const isAdmin = ctx.role === "ADMIN" || ctx.role === "DIRECTOR";

  return (
    <SettingsClient
      profile={{ id: ctx.userId, name: ctx.session.user.name ?? "", email: ctx.session.user.email ?? "", role: ctx.role, avatar: (ctx.session.user as any).avatar ?? null }}
      isAdmin={isAdmin}
    />
  );
}
