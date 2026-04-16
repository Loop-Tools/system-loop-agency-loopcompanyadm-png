import { prisma } from "@/lib/db";
import {
  sendRejectionEmail, sendReminderEmail, sendRevisedEmail,
  sendAdminReviewEmail, sendClientReviewEmail, sendCollaboratorRejectionEmail,
  sendClientApprovalEmail, sendClientRejectionUrgentEmail,
  sendClientBatchEmail,
} from "@/lib/email";
import { whatsappClientReview, whatsappContentResubmitted, whatsappClientBatch } from "@/lib/whatsapp";
import { generateMagicToken } from "@/lib/magic-token";
import { emitSSE } from "@/lib/sse";

// Helper: create notification and emit real-time event
async function createNotification(data: Parameters<typeof prisma.notification.create>[0]["data"]) {
  const notif = await prisma.notification.create({ data });
  emitSSE(data.organizationId as string, "notification", { userId: data.userId });
  return notif;
}

// Helper: filter recipient emails by the user's notifEmail preference.
// Users with notifEmail=false are removed from the list.
async function filterEmailRecipients(userIds: string[]): Promise<Set<string>> {
  if (userIds.length === 0) return new Set();
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, notifEmail: true },
  });
  return new Set(users.filter((u) => u.notifEmail).map((u) => u.id));
}

// Helper: check a single user's notifEmail preference.
async function userAllowsEmail(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { notifEmail: true },
  });
  return user?.notifEmail ?? true;
}

// ─── Rejection ────────────────────────────────────────────────────────────────
export async function notifyRejection(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  rejectReason: string;
  recipients: { id: string; email: string }[];
  organizationId: string;
}) {
  // In-app notifications
  for (const r of params.recipients) {
    await createNotification({
        userId: r.id,
        type: "REJECTION",
        title: `Conteúdo reprovado: ${params.contentTitle}`,
        message: `${params.clientName} reprovou. Motivo: ${params.rejectReason}`,
        contentId: params.contentId,
        organizationId: params.organizationId,
    });
  }

  // Email
  try {
    const allowed = await filterEmailRecipients(params.recipients.map((r) => r.id));
    const emails = params.recipients.filter((r) => allowed.has(r.id)).map((r) => r.email);
    if (emails.length > 0) {
      await sendRejectionEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientName: params.clientName,
        rejectReason: params.rejectReason,
        recipients: emails,
      });
    }
  } catch (e) {
    console.error("Rejection email error:", e);
  }

}

// ─── Revised ──────────────────────────────────────────────────────────────────
export async function notifyRevised(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
  organizationId: string;
}) {
  await createNotification({
      userId: params.client.id,
      type: "REVISED",
      title: `Conteúdo atualizado: ${params.contentTitle}`,
      message: "O conteúdo que você reprovou foi revisado e está pronto para aprovação.",
      contentId: params.contentId,
      organizationId: params.organizationId,
  });

  try {
    if (await userAllowsEmail(params.client.id)) {
      await sendRevisedEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientEmail: params.client.email,
        clientName: params.client.name,
      });
    }
  } catch (e) {
    console.error("Revised email error:", e);
  }

  // WhatsApp — notify client that revised content is ready
  try {
    const user = await prisma.user.findUnique({ where: { id: params.client.id }, select: { phone: true } });
    const magicToken = user?.phone ? await generateMagicToken(params.client.id) : null;
    await whatsappContentResubmitted({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientPhone: user?.phone ?? null,
      clientName: params.client.name,
      magicToken,
    });
  } catch (e) { console.error("Revised WhatsApp error:", e); }
}

// ─── Admin Review (collaborator submitted) ────────────────────────────────────
export async function notifyAdminReview(params: {
  contentId: string;
  contentTitle: string;
  collaboratorName: string;
  admins: { id: string; email: string }[];
  organizationId: string;
}) {
  for (const admin of params.admins) {
    await createNotification({
        userId: admin.id,
        type: "REVISED",
        title: `Conteúdo para revisão: ${params.contentTitle}`,
        message: `${params.collaboratorName} submeteu o conteúdo para a tua aprovação antes de ir ao cliente.`,
        contentId: params.contentId,
        organizationId: params.organizationId,
    });
  }
  try {
    const allowed = await filterEmailRecipients(params.admins.map((a) => a.id));
    const adminEmails = params.admins.filter((a) => allowed.has(a.id)).map((a) => a.email);
    if (adminEmails.length > 0) {
      await sendAdminReviewEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        collaboratorName: params.collaboratorName,
        adminEmails,
      });
    }
  } catch (e) { console.error("admin review email error:", e); }
}

// ─── Client Review (admin approved for client) ────────────────────────────────
export async function notifyClientReview(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
  scheduledAt?: Date | null;
  date?: Date | null;
  organizationId: string;
}) {
  await createNotification({
      userId: params.client.id,
      type: "REVISED",
      title: `Novo conteúdo para aprovar: ${params.contentTitle}`,
      message: "Tens um novo conteúdo pronto para a tua aprovação.",
      contentId: params.contentId,
      organizationId: params.organizationId,
  });
  try {
    if (await userAllowsEmail(params.client.id)) {
      await sendClientReviewEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientEmail: params.client.email,
        clientName: params.client.name,
      });
    }
  } catch (e) { console.error("client review email error:", e); }

  // WhatsApp
  try {
    const user = await prisma.user.findUnique({ where: { id: params.client.id }, select: { phone: true } });
    const magicToken = user?.phone ? await generateMagicToken(params.client.id) : null;
    const pubDate = params.scheduledAt || params.date;
    await whatsappClientReview({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientPhone: user?.phone ?? null,
      clientName: params.client.name,
      scheduledDate: pubDate ? pubDate.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" }) : null,
      scheduledTime: params.scheduledAt ? params.scheduledAt.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }) : null,
      magicToken,
    });
  } catch (e) { console.error("client review WhatsApp error:", e); }
}

// ─── Collaborator Rejection (admin rejected) ─────────────────────────────────
export async function notifyCollaboratorRejection(params: {
  contentId: string;
  contentTitle: string;
  feedback: string;
  collaborator: { id: string; email: string };
  organizationId: string;
}) {
  await createNotification({
      userId: params.collaborator.id,
      type: "REJECTION",
      title: `Conteúdo devolvido: ${params.contentTitle}`,
      message: `O admin devolveu o conteúdo com feedback: ${params.feedback}`,
      contentId: params.contentId,
      organizationId: params.organizationId,
  });
  try {
    if (await userAllowsEmail(params.collaborator.id)) {
      await sendCollaboratorRejectionEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        feedback: params.feedback,
        collaboratorEmail: params.collaborator.email,
      });
    }
  } catch (e) { console.error("collaborator rejection email error:", e); }
}

// ─── Client Approval (client approved) ───────────────────────────────────────
export async function notifyClientApproval(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  admins: { id: string; email: string }[];
  organizationId: string;
}) {
  for (const admin of params.admins) {
    await createNotification({
        userId: admin.id,
        type: "APPROVED",
        title: `Cliente aprovou: ${params.contentTitle}`,
        message: `${params.clientName} aprovou o conteúdo. Pronto para agendar.`,
        contentId: params.contentId,
        organizationId: params.organizationId,
    });
  }
  try {
    const allowed = await filterEmailRecipients(params.admins.map((a) => a.id));
    const adminEmails = params.admins.filter((a) => allowed.has(a.id)).map((a) => a.email);
    if (adminEmails.length > 0) {
      await sendClientApprovalEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientName: params.clientName,
        adminEmails,
      });
    }
  } catch (e) { console.error("client approval email error:", e); }
}

// ─── Client Rejection Urgent (client rejected) ────────────────────────────────
export async function notifyClientRejectionUrgent(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  reason: string;
  urgency: "LOW" | "MEDIUM" | "HIGH";
  deadline: Date | null;
  scheduledAt: Date | null;
  recipients: { id: string; email: string }[];
  organizationId: string;
}) {
  const urgencyLabel: Record<string, string> = { LOW: "Baixa Urgência", MEDIUM: "Urgência Média", HIGH: "URGENTE" };
  for (const r of params.recipients) {
    await createNotification({
        userId: r.id,
        type: "REJECTION",
        title: `[${urgencyLabel[params.urgency]}] Cliente reprovou: ${params.contentTitle}`,
        message: `${params.clientName} reprovou. Motivo: ${params.reason}`,
        contentId: params.contentId,
        organizationId: params.organizationId,
    });
  }
  try {
    const allowed = await filterEmailRecipients(params.recipients.map((r) => r.id));
    const recipientEmails = params.recipients.filter((r) => allowed.has(r.id)).map((r) => r.email);
    if (recipientEmails.length > 0) {
      await sendClientRejectionUrgentEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientName: params.clientName,
        reason: params.reason,
        urgency: params.urgency,
        deadline: params.deadline,
        scheduledAt: params.scheduledAt,
        recipientEmails,
      });
    }
  } catch (e) { console.error("client rejection urgent email error:", e); }

}

// ─── Batch Client Notification (admin manually triggers) ─────────────────────
export async function notifyClientBatch(params: {
  contents: { id: string; title: string; date: Date | null; scheduledAt: Date | null }[];
  client: { id: string; name: string; email: string };
  organizationId: string;
}) {
  const count = params.contents.length;
  const isSingle = count === 1;

  // Single in-app notification
  await createNotification({
      userId: params.client.id,
      type: "REVISED",
      title: isSingle
        ? `Novo conteúdo para aprovar: ${params.contents[0].title}`
        : `${count} novos conteúdos para aprovar`,
      message: isSingle
        ? "Tens um novo conteúdo pronto para a tua aprovação."
        : `Tens ${count} conteúdos prontos para a tua aprovação.`,
      contentId: isSingle ? params.contents[0].id : null,
      link: isSingle ? null : "/dashboard/content",
      organizationId: params.organizationId,
  });

  // Single email
  try {
    if (await userAllowsEmail(params.client.id)) {
      await sendClientBatchEmail({
        clientName: params.client.name,
        clientEmail: params.client.email,
        contents: params.contents.map(c => ({
          id: c.id,
          title: c.title,
        })),
      });
    }
  } catch (e) { console.error("batch email error:", e); }

  // Single WhatsApp
  try {
    const user = await prisma.user.findUnique({ where: { id: params.client.id }, select: { phone: true } });
    if (user?.phone) {
      const magicToken = await generateMagicToken(params.client.id);
      const first = params.contents[0];
      const pubDate = first.scheduledAt || first.date;
      await whatsappClientBatch({
        clientPhone: user.phone,
        clientName: params.client.name,
        count,
        firstContentTitle: first.title,
        firstContentId: first.id,
        scheduledDate: pubDate ? new Date(pubDate).toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" }) : null,
        scheduledTime: first.scheduledAt ? new Date(first.scheduledAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }) : null,
        magicToken,
      });
    }
  } catch (e) { console.error("batch WhatsApp error:", e); }
}

// ─── Reminder ─────────────────────────────────────────────────────────────────
export async function notifyReminder(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
  scheduledAt: Date;
  organizationId: string;
}) {
  await createNotification({
      userId: params.client.id,
      type: "REMINDER",
      title: `Aprovação pendente: ${params.contentTitle}`,
      message: `Publicação em menos de 48h. Verifique o conteúdo.`,
      contentId: params.contentId,
      organizationId: params.organizationId,
  });

  try {
    if (await userAllowsEmail(params.client.id)) {
      await sendReminderEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientEmail: params.client.email,
        clientName: params.client.name,
        scheduledAt: params.scheduledAt,
      });
    }
  } catch (e) {
    console.error("Reminder email error:", e);
  }
}
