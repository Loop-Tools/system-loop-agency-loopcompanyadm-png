import { getTenantContext } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { hasCrmAccess } from "@/lib/roles";
import CrmPipelineClient from "@/components/crm/CrmPipelineClient";

export default async function CrmPage() {
  const ctx = await getTenantContext();
  if (!ctx || !hasCrmAccess(ctx.role)) {
    redirect("/dashboard");
  }

  return <CrmPipelineClient />;
}
