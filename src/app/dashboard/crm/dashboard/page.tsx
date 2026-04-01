import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { hasCrmAccess } from "@/lib/roles";
import CrmDashboardClient from "@/components/crm/CrmDashboardClient";

export default async function CrmDashboardPage() {
  const session = await auth();
  if (!session?.user || !hasCrmAccess((session.user as any).role)) {
    redirect("/dashboard");
  }

  return <CrmDashboardClient />;
}
