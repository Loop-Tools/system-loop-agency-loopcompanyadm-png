import { prisma } from "@/lib/db";
import {
  sendRejectionEmail, sendReminderEmail, sendRevisedEmail,
  sendAdminReviewEmail, sendClientReviewEmail, sendCollaboratorRejectionEmail,
  sendClientApprovalEmail, sendClientRejectionUrgentEmail,
} from "@/lib/email";
import {
  whatsappAdminReview, whatsappClientReview, whatsappContentRejected,
  whatsappContentApproved, whatsappCollaboratorRejection, whatsappReminder,
} from "@/lib/whatsapp";

// ─── Rejection ────────────────────────────────────────────────────────────────
export async function notifyRejection(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  rejectReason: string;
  recipients: { id: string; email: string }[];
}) {
  // In-app notifications
  for (const r of params.recipients) {
    await prisma.notification.create({
      data: {
        userId: r.id,
        type: "REJECTION",
        title: `Conteúdo reprovado: ${params.contentTitle}`,
        message: `${params.clientName} reprovou. Motivo: ${params.rejectReason}`,
        contentId: params.contentId,
      },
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

  // WhatsApp
  try {
    const users = await prisma.user.findMany({
      where: { id: { in: params.recipients.map(r => r.id) } },
      select: { phone: true },
    });
    await whatsappContentRejected({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      reason: params.rejectReason,
      recipients: users,
    });
  } catch (e) { console.error("Rejection WhatsApp error:", e); }
}

// ─── Revised ──────────────────────────────────────────────────────────────────
export async function notifyRevised(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
}) {
  await prisma.notification.create({
    data: {
      userId: params.client.id,
      type: "REVISED",
      title: `Conteúdo atualizado: ${params.contentTitle}`,
      message: "O conteúdo que você reprovou foi revisado e está pronto para aprovação.",
      contentId: params.contentId,
    },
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
    await whatsappClientReview({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientPhone: user?.phone ?? null,
      clientName: params.client.name,
    });
  } catch (e) { console.error("Revised WhatsApp error:", e); }
}

// ─── Admin Review (collaborator submitted) ────────────────────────────────────
export async function notifyAdminReview(params: {
  contentId: string;
  contentTitle: string;
  collaboratorName: string;
  admins: { id: string; email: string }[];
}) {
  for (const admin of params.admins) {
    await prisma.notification.create({
      data: {
        userId: admin.id,
        type: "REVISED",
        title: `Conteúdo para revisão: ${params.contentTitle}`,
        message: `${params.collaboratorName} submeteu o conteúdo para a tua aprovação antes de ir ao cliente.`,
        contentId: params.contentId,
      },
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

  // WhatsApp
  try {
    const users = await prisma.user.findMany({
      where: { id: { in: params.admins.map(a => a.id) } },
      select: { phone: true },
    });
    await whatsappAdminReview({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      collaboratorName: params.collaboratorName,
      recipients: users,
    });
  } catch (e) { console.error("admin review WhatsApp error:", e); }
}

// ─── Client Review (admin approved for client) ────────────────────────────────
export async function notifyClientReview(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
}) {
  await prisma.notification.create({
    data: {
      userId: params.client.id,
      type: "REVISED",
      title: `Novo conteúdo para aprovar: ${params.contentTitle}`,
      message: "Tens um novo conteúdo pronto para a tua aprovação.",
      contentId: params.contentId,
    },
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
    await whatsappClientReview({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientPhone: user?.phone ?? null,
      clientName: params.client.name,
    });
  } catch (e) { console.error("client review WhatsApp error:", e); }
}

// ─── Collaborator Rejection (admin rejected) ─────────────────────────────────
export async function notifyCollaboratorRejection(params: {
  contentId: string;
  contentTitle: string;
  feedback: string;
  collaborator: { id: string; email: string };
}) {
  await prisma.notification.create({
    data: {
      userId: params.collaborator.id,
      type: "REJECTION",
      title: `Conteúdo devolvido: ${params.contentTitle}`,
      message: `O admin devolveu o conteúdo com feedback: ${params.feedback}`,
      contentId: params.contentId,
    },
  });
  try {
    await sendCollaboratorRejectionEmail({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      feedback: params.feedback,
      collaboratorEmail: params.collaborator.email,
    });
  } catch (e) { console.error("collaborator rejection email error:", e); }

  // WhatsApp
  try {
    const user = await prisma.user.findUnique({ where: { id: params.collaborator.id }, select: { phone: true } });
    await whatsappCollaboratorRejection({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      feedback: params.feedback,
      collaboratorPhone: user?.phone ?? null,
    });
  } catch (e) { console.error("collaborator rejection WhatsApp error:", e); }
}

// ─── Client Approval (client approved) ───────────────────────────────────────
export async function notifyClientApproval(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  admins: { id: string; email: string }[];
}) {
  for (const admin of params.admins) {
    await prisma.notification.create({
      data: {
        userId: admin.id,
        type: "APPROVED",
        title: `Cliente aprovou: ${params.contentTitle}`,
        message: `${params.clientName} aprovou o conteúdo. Pronto para agendar.`,
        contentId: params.contentId,
      },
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

  // WhatsApp
  try {
    const users = await prisma.user.findMany({
      where: { id: { in: params.admins.map(a => a.id) } },
      select: { phone: true },
    });
    await whatsappContentApproved({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientName: params.clientName,
      recipients: users,
    });
  } catch (e) { console.error("client approval WhatsApp error:", e); }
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
}) {
  const urgencyLabel: Record<string, string> = { LOW: "Baixa Urgência", MEDIUM: "Urgência Média", HIGH: "URGENTE" };
  for (const r of params.recipients) {
    await prisma.notification.create({
      data: {
        userId: r.id,
        type: "REJECTION",
        title: `[${urgencyLabel[params.urgency]}] Cliente reprovou: ${params.contentTitle}`,
        message: `${params.clientName} reprovou. Motivo: ${params.reason}`,
        contentId: params.contentId,
      },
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

  // WhatsApp
  try {
    const users = await prisma.user.findMany({
      where: { id: { in: params.recipients.map(r => r.id) } },
      select: { phone: true },
    });
    await whatsappContentRejected({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      reason: `[${urgencyLabel[params.urgency]}] ${params.reason}`,
      recipients: users,
    });
  } catch (e) { console.error("client rejection urgent WhatsApp error:", e); }
}

// ─── Reminder ─────────────────────────────────────────────────────────────────
export async function notifyReminder(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
  scheduledAt: Date;
}) {
  await prisma.notification.create({
    data: {
      userId: params.client.id,
      type: "REMINDER",
      title: `Aprovação pendente: ${params.contentTitle}`,
      message: `Publicação em menos de 48h. Verifique o conteúdo.`,
      contentId: params.contentId,
    },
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

  // WhatsApp
  try {
    const user = await prisma.user.findUnique({ where: { id: params.client.id }, select: { phone: true } });
    await whatsappReminder({
      contentTitle: params.contentTitle,
      contentId: params.contentId,
      clientPhone: user?.phone ?? null,
      clientName: params.client.name,
      scheduledAt: params.scheduledAt,
    });
  } catch (e) { console.error("Reminder WhatsApp error:", e); }
}
