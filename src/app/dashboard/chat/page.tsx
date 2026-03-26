import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ChatClient from "@/components/ChatClient";

export default async function ChatPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const user = session.user as any;

  return <ChatClient currentUser={{ id: user.id, name: user.name, role: user.role, avatar: user.avatar }} />;
}
