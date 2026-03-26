import { prisma } from "@/lib/db";
import {
  sendRejectionEmail, sendReminderEmail, sendRevisedEmail,
  sendAdminReviewEmail, sendClientReviewEmail, sendCollaboratorRejectionEmail,
  sendClientApprovalEmail, sendClientRejectionUrgentEmail,
} from "@/lib/email";

// ─── Helper: fetch user notification preferences ──────────────────────────────
async function getUserPrefs(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, notifyEmail: true, notifyWhatsapp: true, notifyApp: true },
  });
  return user ?? { role: "CLIENT", notifyEmail: true, notifyWhatsapp: false, notifyApp: true };
}

// ─── Helper: create in-app notification if user wants it ─────────────────────
async function createAppNotification(data: {
  userId: string;
  type: string;
  title: string;
  message: string;
  contentId?: string;
  taskId?: string;
  link?: string;
}, forceApp = false) {
  if (!forceApp) {
    const prefs = await getUserPrefs(data.userId);
    if (!prefs.notifyApp) return;
  }
  await prisma.notification.create({ data: {
    userId: data.userId,
    type: data.type,
    title: data.title,
    message: data.message,
    contentId: data.contentId,
    taskId: data.taskId,
    link: data.link,
  }});
}

// ─── Helper: should send email? ──────────────────────────────────────────────
// Collaborators don't get email for normal notifications (only via forceEmail)
async function shouldSendEmail(userId: string, forceEmail = false): Promise<boolean> {
  const prefs = await getUserPrefs(userId);
  if (forceEmail) return prefs.notifyEmail; // respect toggle even when forced
  if (prefs.role === "COLLABORATOR") return false; // collaborators: no email by default
  return prefs.notifyEmail;
}

// ─── Rejection (old flow — admin rejects client content) ─────────────────────
export async function notifyRejection(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  rejectReason: string;
  recipients: { id: string; email: string }[];
}) {
  const emailRecipients: string[] = [];
  for (const r of params.recipients) {
    await createAppNotification({
      userId: r.id,
      type: "REJECTION",
      title: `Conteúdo reprovado: ${params.contentTitle}`,
      message: `${params.clientName} reprovou. Motivo: ${params.rejectReason}`,
      contentId: params.contentId,
    });
    if (await shouldSendEmail(r.id)) emailRecipients.push(r.email);
  }

  if (emailRecipients.length > 0) {
    try {
      await sendRejectionEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientName: params.clientName,
        rejectReason: params.rejectReason,
        recipients: emailRecipients,
      });
    } catch (e) { console.error("Rejection email error:", e); }
  }
}

// ─── Revised ──────────────────────────────────────────────────────────────────
export async function notifyRevised(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
}) {
  await createAppNotification({
    userId: params.client.id,
    type: "REVISED",
    title: `Conteúdo atualizado: ${params.contentTitle}`,
    message: "O conteúdo que você reprovou foi revisado e está pronto para aprovação.",
    contentId: params.contentId,
  });

  if (await shouldSendEmail(params.client.id)) {
    try {
      await sendRevisedEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientEmail: params.client.email,
        clientName: params.client.name,
      });
    } catch (e) { console.error("Revised email error:", e); }
  }
}

// ─── Admin Review (collaborator submitted) ────────────────────────────────────
export async function notifyAdminReview(params: {
  contentId: string;
  contentTitle: string;
  collaboratorName: string;
  admins: { id: string; email: string }[];
}) {
  const emailRecipients: string[] = [];
  for (const admin of params.admins) {
    await createAppNotification({
      userId: admin.id,
      type: "REVISED",
      title: `Conteúdo para revisão: ${params.contentTitle}`,
      message: `${params.collaboratorName} submeteu o conteúdo para a tua aprovação antes de ir ao cliente.`,
      contentId: params.contentId,
    });
    if (await shouldSendEmail(admin.id)) emailRecipients.push(admin.email);
  }

  if (emailRecipients.length > 0) {
    try {
      await sendAdminReviewEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        collaboratorName: params.collaboratorName,
        adminEmails: emailRecipients,
      });
    } catch (e) { console.error("admin review email error:", e); }
  }
}

// ─── Client Review (admin approved for client) ────────────────────────────────
export async function notifyClientReview(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
}) {
  await createAppNotification({
    userId: params.client.id,
    type: "REVISED",
    title: `Novo conteúdo para aprovar: ${params.contentTitle}`,
    message: "Tens um novo conteúdo pronto para a tua aprovação.",
    contentId: params.contentId,
  });

  if (await shouldSendEmail(params.client.id)) {
    try {
      await sendClientReviewEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientEmail: params.client.email,
        clientName: params.client.name,
      });
    } catch (e) { console.error("client review email error:", e); }
  }
}

// ─── Collaborator Rejection (admin rejected back to collaborator) ─────────────
export async function notifyCollaboratorRejection(params: {
  contentId: string;
  contentTitle: string;
  feedback: string;
  collaborator: { id: string; email: string };
}) {
  // Collaborator: app notification only (no email for admin rejections)
  await createAppNotification({
    userId: params.collaborator.id,
    type: "REJECTION",
    title: `Conteúdo devolvido: ${params.contentTitle}`,
    message: `O admin devolveu o conteúdo com feedback: ${params.feedback}`,
    contentId: params.contentId,
  });
  // No email for collaborator on admin rejection (only app)
}

// ─── Client Approval (client approved) ───────────────────────────────────────
export async function notifyClientApproval(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  admins: { id: string; email: string }[];
}) {
  const emailRecipients: string[] = [];
  for (const admin of params.admins) {
    await createAppNotification({
      userId: admin.id,
      type: "APPROVED",
      title: `Cliente aprovou: ${params.contentTitle}`,
      message: `${params.clientName} aprovou o conteúdo. Pronto para agendar.`,
      contentId: params.contentId,
    });
    if (await shouldSendEmail(admin.id)) emailRecipients.push(admin.email);
  }

  if (emailRecipients.length > 0) {
    try {
      await sendClientApprovalEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientName: params.clientName,
        adminEmails: emailRecipients,
      });
    } catch (e) { console.error("client approval email error:", e); }
  }
}

// ─── Client Rejection Urgent (client rejected content) ───────────────────────
// EXCEPTION: Collaborator gets email when CLIENT rejects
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
  const emailRecipients: string[] = [];

  for (const r of params.recipients) {
    // Always create app notification for client rejections
    await createAppNotification({
      userId: r.id,
      type: "REJECTION",
      title: `[${urgencyLabel[params.urgency]}] Cliente reprovou: ${params.contentTitle}`,
      message: `${params.clientName} reprovou. Motivo: ${params.reason}`,
      contentId: params.contentId,
    });
    // For client rejections, collaborators DO get email (forceEmail=true)
    if (await shouldSendEmail(r.id, true)) emailRecipients.push(r.email);
  }

  if (emailRecipients.length > 0) {
    try {
      await sendClientRejectionUrgentEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientName: params.clientName,
        reason: params.reason,
        urgency: params.urgency,
        deadline: params.deadline,
        scheduledAt: params.scheduledAt,
        recipientEmails: emailRecipients,
      });
    } catch (e) { console.error("client rejection urgent email error:", e); }
  }
}

// ─── Notify collaborator of client rejection (app + email) ───────────────────
// Special notification: collaborator always gets email when client rejects
export async function notifyCollaboratorClientRejection(params: {
  contentId: string;
  contentTitle: string;
  clientName: string;
  reason: string;
  collaborator: { id: string; email: string; name: string };
}) {
  // App notification
  await createAppNotification({
    userId: params.collaborator.id,
    type: "REJECTION",
    title: `Conteúdo reprovado pelo cliente: ${params.contentTitle}`,
    message: `${params.clientName} reprovou o conteúdo. Motivo: ${params.reason}`,
    contentId: params.contentId,
  });

  // Email — collaborator exception: always send email on client rejection
  const prefs = await getUserPrefs(params.collaborator.id);
  if (prefs.notifyEmail) {
    try {
      await sendCollaboratorRejectionEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        feedback: `Reprovado pelo cliente ${params.clientName}. Motivo: ${params.reason}`,
        collaboratorEmail: params.collaborator.email,
      });
    } catch (e) { console.error("collaborator client rejection email error:", e); }
  }
}

// ─── Reminder ─────────────────────────────────────────────────────────────────
export async function notifyReminder(params: {
  contentId: string;
  contentTitle: string;
  client: { id: string; name: string; email: string };
  scheduledAt: Date;
}) {
  await createAppNotification({
    userId: params.client.id,
    type: "REMINDER",
    title: `Aprovação pendente: ${params.contentTitle}`,
    message: `Publicação em menos de 48h. Verifique o conteúdo.`,
    contentId: params.contentId,
  });

  if (await shouldSendEmail(params.client.id)) {
    try {
      await sendReminderEmail({
        contentTitle: params.contentTitle,
        contentId: params.contentId,
        clientEmail: params.client.email,
        clientName: params.client.name,
        scheduledAt: params.scheduledAt,
      });
    } catch (e) { console.error("Reminder email error:", e); }
  }
}
