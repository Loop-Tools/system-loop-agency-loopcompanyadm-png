import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { hasCrmAccess } from "@/lib/roles";
import CrmPipelineClient from "@/components/crm/CrmPipelineClient";

export default async function CrmPage() {
  const session = await auth();
  if (!session?.user || !hasCrmAccess((session.user as any).role)) {
    redirect("/dashboard");
  }

  return <CrmPipelineClient />;
}
