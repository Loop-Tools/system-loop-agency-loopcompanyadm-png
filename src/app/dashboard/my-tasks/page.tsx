import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import CollaboratorTaskView from "@/components/CollaboratorTaskView";

export default async function MyTasksPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if ((session.user as any).role !== "COLLABORATOR") redirect("/dashboard");

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: "#1a0d2c" }}>Minhas Tarefas</h1>
        <p className="text-slate-500 text-sm mt-1">Tarefas atribuídas a ti, ordenadas por urgência</p>
      </div>
      <CollaboratorTaskView />
    </div>
  );
}
