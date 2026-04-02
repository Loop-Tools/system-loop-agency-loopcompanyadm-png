import { redirect } from "next/navigation";
import { getTenantContext } from "@/lib/tenant";
import { isAdminLevel } from "@/lib/roles";
import CampaignCalculator from "@/components/CampaignCalculator";

export default async function CalculadoraPage() {
  const ctx = await getTenantContext();
  if (!ctx || !isAdminLevel(ctx.role)) {
    redirect("/dashboard");
  }

  return <CampaignCalculator />;
}
