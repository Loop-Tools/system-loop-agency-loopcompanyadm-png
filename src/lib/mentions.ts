import { prisma } from "@/lib/db";

/**
 * Parses @Name mentions from comment text, finds matching users, and creates MENTION notifications.
 * Now includes direct link and respects notifyApp preference.
 */
export async function processMentions({
  text,
  mentionerId,
  mentionerName,
  taskId,
  contentId,
  channelId,
}: {
  text: string;
  mentionerId: string;
  mentionerName: string;
  taskId?: string | null;
  contentId?: string | null;
  channelId?: string | null;
}) {
  if (!text?.trim()) return;

  // Extract all @word patterns (allow spaces within quotes — simple: match @Word or @First_Last)
  const mentionPattern = /@([\w\u00C0-\u024F][\w\u00C0-\u024F\s]*?)(?=\s|$|[^\w\u00C0-\u024F\s])/g;
  const matches = Array.from(text.matchAll(mentionPattern)).map(m => m[1].trim().toLowerCase());

  if (matches.length === 0) return;

  const mentionedUserIds = new Set<string>();

  for (const match of matches) {
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: match, mode: "insensitive" } },
          { email: { contains: match, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, email: true },
      take: 10,
    });

    for (const user of users) {
      if (user.id === mentionerId) continue; // Don't notify yourself
      mentionedUserIds.add(user.id);
    }
  }

  if (mentionedUserIds.size === 0) return;

  // Build direct link
  let link: string | null = null;
  if (channelId) {
    link = `/dashboard/chat?channel=${channelId}`;
  } else if (contentId) {
    link = `/dashboard/content/${contentId}`;
  } else if (taskId) {
    link = `/dashboard/operational`;
  }

  // Check notifyApp preference for each user
  const users = await prisma.user.findMany({
    where: { id: { in: Array.from(mentionedUserIds) } },
    select: { id: true, notifyApp: true },
  });

  const notifiableUserIds = users.filter(u => u.notifyApp).map(u => u.id);
  if (notifiableUserIds.length === 0) return;

  await prisma.notification.createMany({
    data: notifiableUserIds.map(userId => ({
      userId,
      type: "MENTION",
      title: `${mentionerName} mencionou-te`,
      message: `"${text.slice(0, 100)}${text.length > 100 ? "…" : ""}"`,
      taskId: taskId || null,
      contentId: contentId || null,
      link,
    })),
  });
}
