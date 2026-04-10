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
  emitSSE(data.tenantId as string, "notification", { userId: data.userId });
  return notif;
}

// ─── Rejection ────────────────────────────────────────────────────────────────
export async function notifyRejection(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  rejectReason: string;
  recipients: { id: string; email: string }[];
  tenantId: string;
}) {
  // In-app notifications
  for (const r of params.recipients) {
    await createNotification({
        userId: r.id,
        type: "REJECTION",
        title: `Conteúdo reprovado: ${params.contentTitle}`,
        message: `${params.clientName} reprovou. Motivo: ${params.rejectReason}`,
        contentId: params.contentId,
        tenantId: params.tenantId,
    });
  }

  // Email
  try {
    await sendRejectionEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientName: params.clientName,
      rejectReason: params.rejectReason,
      recipients: params.recipients.map((r) => r.email),
    });
  } catch (e) {
    console.error("Rejection email error:", e);
  }

}

// ─── Revised ──────────────────────────────────────────────────────────────────
export async function notifyRevised(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
  tenantId: string;
}) {
  await createNotification({
      userId: params.client.id,
      type: "REVISED",
      title: `Conteúdo atualizado: ${params.contentTitle}`,
      message: "O conteúdo que você reprovou foi revisado e está pronto para aprovação.",
      contentId: params.contentId,
      tenantId: params.tenantId,
  });

  try {
    await sendRevisedEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientEmail: params.client.email,
      clientName: params.client.name,
    });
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
  tenantId: string;
}) {
  for (const admin of params.admins) {
    await createNotification({
        userId: admin.id,
        type: "REVISED",
        title: `Conteúdo para revisão: ${params.contentTitle}`,
        message: `${params.collaboratorName} submeteu o conteúdo para a tua aprovação antes de ir ao cliente.`,
        contentId: params.contentId,
        tenantId: params.tenantId,
    });
  }
  try {
    await sendAdminReviewEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      collaboratorName: params.collaboratorName,
      adminEmails: params.admins.map((a) => a.email),
    });
  } catch (e) { console.error("admin review email error:", e); }
}

// ─── Client Review (admin approved for client) ────────────────────────────────
export async function notifyClientReview(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
  scheduledAt?: Date | null;
  date?: Date | null;
  tenantId: string;
}) {
  await createNotification({
      userId: params.client.id,
      type: "REVISED",
      title: `Novo conteúdo para aprovar: ${params.contentTitle}`,
      message: "Tens um novo conteúdo pronto para a tua aprovação.",
      contentId: params.contentId,
      tenantId: params.tenantId,
  });
  try {
    await sendClientReviewEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientEmail: params.client.email,
      clientName: params.client.name,
    });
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
  tenantId: string;
}) {
  await createNotification({
      userId: params.collaborator.id,
      type: "REJECTION",
      title: `Conteúdo devolvido: ${params.contentTitle}`,
      message: `O admin devolveu o conteúdo com feedback: ${params.feedback}`,
      contentId: params.contentId,
      tenantId: params.tenantId,
  });
  try {
    await sendCollaboratorRejectionEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      feedback: params.feedback,
      collaboratorEmail: params.collaborator.email,
    });
  } catch (e) { console.error("collaborator rejection email error:", e); }
}

// ─── Client Approval (client approved) ───────────────────────────────────────
export async function notifyClientApproval(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  admins: { id: string; email: string }[];
  tenantId: string;
}) {
  for (const admin of params.admins) {
    await createNotification({
        userId: admin.id,
        type: "APPROVED",
        title: `Cliente aprovou: ${params.contentTitle}`,
        message: `${params.clientName} aprovou o conteúdo. Pronto para agendar.`,
        contentId: params.contentId,
        tenantId: params.tenantId,
    });
  }
  try {
    await sendClientApprovalEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientName: params.clientName,
      adminEmails: params.admins.map((a) => a.email),
    });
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
  tenantId: string;
}) {
  const urgencyLabel: Record<string, string> = { LOW: "Baixa Urgência", MEDIUM: "Urgência Média", HIGH: "URGENTE" };
  for (const r of params.recipients) {
    await createNotification({
        userId: r.id,
        type: "REJECTION",
        title: `[${urgencyLabel[params.urgency]}] Cliente reprovou: ${params.contentTitle}`,
        message: `${params.clientName} reprovou. Motivo: ${params.reason}`,
        contentId: params.contentId,
        tenantId: params.tenantId,
    });
  }
  try {
    await sendClientRejectionUrgentEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientName: params.clientName,
      reason: params.reason,
      urgency: params.urgency,
      deadline: params.deadline,
      scheduledAt: params.scheduledAt,
      recipientEmails: params.recipients.map((r) => r.email),
    });
  } catch (e) { console.error("client rejection urgent email error:", e); }

}

// ─── Batch Client Notification (admin manually triggers) ─────────────────────
export async function notifyClientBatch(params: {
  contents: { id: string; title: string; date: Date | null; scheduledAt: Date | null }[];
  client: { id: string; name: string; email: string };
  tenantId: string;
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
      tenantId: params.tenantId,
  });

  // Single email
  try {
    await sendClientBatchEmail({
      clientName: params.client.name,
      clientEmail: params.client.email,
      contents: params.contents.map(c => ({
        id: c.id,
        title: c.title,
      })),
    });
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
  tenantId: string;
}) {
  await createNotification({
      userId: params.client.id,
      type: "REMINDER",
      title: `Aprovação pendente: ${params.contentTitle}`,
      message: `Publicação em menos de 48h. Verifique o conteúdo.`,
      contentId: params.contentId,
      tenantId: params.tenantId,
  });

  try {
    await sendReminderEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientEmail: params.client.email,
      clientName: params.client.name,
      scheduledAt: params.scheduledAt,
    });
  } catch (e) {
    console.error("Reminder email error:", e);
  }
}
