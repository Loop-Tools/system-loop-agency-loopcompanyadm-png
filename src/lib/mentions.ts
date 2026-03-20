import { prisma } from "@/lib/db";

/**
 * Parses @Name mentions from comment text, finds matching users, and creates MENTION notifications.
 */
export async function processMentions({
  text,
  mentionerId,
  mentionerName,
  taskId,
  contentId,
}: {
  text: string;
  mentionerId: string;
  mentionerName: string;
  taskId?: string | null;
  contentId?: string | null;
}) {
  if (!text?.trim()) return;

  // Extract all @word patterns (allow spaces within quotes — simple: match @Word or @First_Last)
  const mentionPattern = /@([\w\u00C0-\u024F][\w\u00C0-\u024F\s]*?)(?=\s|$|[^\w\u00C0-\u024F\s])/g;
  const matches = Array.from(text.matchAll(mentionPattern)).map(m => m[1].trim().toLowerCase());

  if (matches.length === 0) return;

  const mentionedUserIds = new Set<string>();

  for (const match of matches) {
    // FIX 12: Query DB with filter instead of loading all users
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

  await prisma.notification.createMany({
    data: Array.from(mentionedUserIds).map(userId => ({
      userId,
      type: "MENTION",
      title: `${mentionerName} mencionou-te`,
      message: `"${text.slice(0, 100)}${text.length > 100 ? "…" : ""}"`,
      taskId: taskId || null,
      contentId: contentId || null,
    })),
  });
}
