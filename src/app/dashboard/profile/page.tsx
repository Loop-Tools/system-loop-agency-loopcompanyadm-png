import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import ProfileClient from "@/components/ProfileClient";

export default async function ProfilePage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  return (
    <ProfileClient
      profile={{
        id: ctx.userId,
        name: ctx.session.user.name ?? "",
        email: ctx.session.user.email ?? "",
        role: ctx.role,
        avatar: (ctx.session.user as any).avatar ?? null,
      }}
    />
  );
}
