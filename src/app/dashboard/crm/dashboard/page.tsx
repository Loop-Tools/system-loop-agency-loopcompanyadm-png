import { getTenantContext } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { hasCrmAccess } from "@/lib/roles";
import CrmDashboardClient from "@/components/crm/CrmDashboardClient";

export default async function CrmDashboardPage() {
  const ctx = await getTenantContext();
  if (!ctx || !hasCrmAccess(ctx.role)) {
    redirect("/dashboard");
  }

  return <CrmDashboardClient />;
}
