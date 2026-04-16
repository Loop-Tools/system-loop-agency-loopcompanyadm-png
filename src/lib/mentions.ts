import { prisma } from "@/lib/db";
import { sendMentionEmail } from "@/lib/email";

const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

/**
 * Parses @Name mentions from comment text, finds matching users, and creates MENTION notifications + sends emails.
 */
export async function processMentions({
  text,
  mentionerId,
  mentionerName,
  taskId,
  contentId,
  organizationId,
}: {
  text: string;
  mentionerId: string;
  mentionerName: string;
  taskId?: string | null;
  contentId?: string | null;
  organizationId: string;
}) {
  if (!text?.trim()) return;

  // Extract all @word patterns (allow spaces within quotes — simple: match @Word or @First_Last)
  const mentionPattern = /@([\w\u00C0-\u024F][\w\u00C0-\u024F\s]*?)(?=\s|$|[^\w\u00C0-\u024F\s])/g;
  const matches = Array.from(text.matchAll(mentionPattern)).map(m => m[1].trim().toLowerCase());

  if (matches.length === 0) return;

  const mentionedUsers = new Map<string, { id: string; name: string | null; email: string; notifEmail: boolean }>();

  for (const match of matches) {
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: match, mode: "insensitive" } },
          { email: { contains: match, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, email: true, notifEmail: true },
      take: 10,
    });

    for (const user of users) {
      if (user.id === mentionerId) continue; // Don't notify yourself
      mentionedUsers.set(user.id, user);
    }
  }

  if (mentionedUsers.size === 0) return;

  // Build link for the notification
  let link = `${APP_URL}/dashboard/notifications`;
  let taskTitle: string | undefined;
  let contentTitle: string | undefined;

  let clientName: string | undefined;

  if (taskId) {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { title: true, clientId: true, client: { select: { name: true } } },
    });
    if (task) {
      taskTitle = task.title;
      clientName = task.client.name || undefined;
      link = `${APP_URL}/dashboard/operational?clientId=${task.clientId}&taskId=${taskId}`;
    }
  } else if (contentId) {
    const content = await prisma.content.findUnique({
      where: { id: contentId },
      select: { title: true, user: { select: { name: true } } },
    });
    if (content) {
      contentTitle = content.title;
      clientName = content.user.name || undefined;
      link = `${APP_URL}/dashboard/content/${contentId}`;
    }
  }

  // Build notification title with task/content and client context
  const contextParts: string[] = [];
  if (taskTitle) contextParts.push(`na tarefa "${taskTitle}"`);
  else if (contentTitle) contextParts.push(`no conteúdo "${contentTitle}"`);
  if (clientName) contextParts.push(`do cliente ${clientName}`);

  const notifTitle = contextParts.length > 0
    ? `${mentionerName} mencionou-te ${contextParts.join(" ")}`
    : `${mentionerName} mencionou-te`;

  // Create in-app notifications
  await prisma.notification.createMany({
    data: Array.from(mentionedUsers.keys()).map((userId: string) => ({
      userId,
      type: "MENTION",
      title: notifTitle,
      message: `"${text.slice(0, 100)}${text.length > 100 ? "…" : ""}"`,
      taskId: taskId || null,
      contentId: contentId || null,
      organizationId,
    })),
  });

  // Send email to each mentioned user (respect their notifEmail preference)
  for (const user of Array.from(mentionedUsers.values())) {
    if (!user.notifEmail) continue;
    sendMentionEmail({
      recipientEmail: user.email,
      recipientName: user.name || user.email,
      mentionerName,
      commentText: text,
      taskTitle,
      contentTitle,
      link,
    }).catch(() => {}); // Fire-and-forget, don't block
  }
}
