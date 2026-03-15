import { prisma } from "@/lib/db";
import { sendRejectionEmail, sendReminderEmail, sendRevisedEmail } from "@/lib/email";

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
}
