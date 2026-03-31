const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const API_URL = `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`;
const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

function isConfigured(): boolean {
  return !!(PHONE_NUMBER_ID && ACCESS_TOKEN);
}

/** Formats phone to WhatsApp format: digits only, with country code */
function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  // If starts with 00, remove it
  if (digits.startsWith("00")) return digits.slice(2);
  return digits;
}

async function sendMessage(to: string, text: string): Promise<boolean> {
  if (!isConfigured()) return false;

  const phone = formatPhone(to);
  if (!phone || phone.length < 10) return false;

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phone,
        type: "text",
        text: { body: text },
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("WhatsApp send error:", err);
      return false;
    }
    return true;
  } catch (e) {
    console.error("WhatsApp send failed:", e);
    return false;
  }
}

// ─── Notification functions ──────────────────────────────────────────────────

export async function whatsappAdminReview(params: {
  contentTitle: string;
  contentId: string;
  collaboratorName: string;
  recipients: { phone: string | null }[];
}) {
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const text =
    `📝 *Conteúdo para revisão*\n\n` +
    `${params.collaboratorName} submeteu o conteúdo *${params.contentTitle}* para a tua aprovação.\n\n` +
    `👉 ${link}`;

  for (const r of params.recipients) {
    if (r.phone) await sendMessage(r.phone, text);
  }
}

export async function whatsappClientReview(params: {
  contentTitle: string;
  contentId: string;
  clientPhone: string | null;
  clientName: string;
}) {
  if (!params.clientPhone) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const text =
    `✅ *Novo conteúdo para aprovar*\n\n` +
    `Olá ${params.clientName}, tens um novo conteúdo pronto para a tua aprovação: *${params.contentTitle}*\n\n` +
    `👉 ${link}`;

  await sendMessage(params.clientPhone, text);
}

export async function whatsappContentRejected(params: {
  contentTitle: string;
  contentId: string;
  reason: string;
  recipients: { phone: string | null }[];
}) {
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const text =
    `❌ *Conteúdo reprovado*\n\n` +
    `O conteúdo *${params.contentTitle}* foi reprovado.\n` +
    `Motivo: ${params.reason}\n\n` +
    `👉 ${link}`;

  for (const r of params.recipients) {
    if (r.phone) await sendMessage(r.phone, text);
  }
}

export async function whatsappContentApproved(params: {
  contentTitle: string;
  contentId: string;
  clientName: string;
  recipients: { phone: string | null }[];
}) {
  const text =
    `🎉 *Conteúdo aprovado*\n\n` +
    `${params.clientName} aprovou o conteúdo *${params.contentTitle}*. Pronto para agendar!`;

  for (const r of params.recipients) {
    if (r.phone) await sendMessage(r.phone, text);
  }
}

export async function whatsappCollaboratorRejection(params: {
  contentTitle: string;
  contentId: string;
  feedback: string;
  collaboratorPhone: string | null;
}) {
  if (!params.collaboratorPhone) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const text =
    `🔄 *Conteúdo devolvido*\n\n` +
    `O conteúdo *${params.contentTitle}* foi devolvido com feedback:\n` +
    `"${params.feedback}"\n\n` +
    `👉 ${link}`;

  await sendMessage(params.collaboratorPhone, text);
}

export async function whatsappTaskAssigned(params: {
  taskTitle: string;
  clientName: string;
  assigneePhone: string | null;
}) {
  if (!params.assigneePhone) return;
  const text =
    `📋 *Nova tarefa atribuída*\n\n` +
    `Tarefa: *${params.taskTitle}*\n` +
    `Cliente: ${params.clientName}`;

  await sendMessage(params.assigneePhone, text);
}

export async function whatsappReminder(params: {
  contentTitle: string;
  contentId: string;
  clientPhone: string | null;
  clientName: string;
  scheduledAt: Date;
}) {
  if (!params.clientPhone) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const text =
    `⏰ *Aprovação pendente*\n\n` +
    `Olá ${params.clientName}, o conteúdo *${params.contentTitle}* está agendado para publicação em menos de 48h e ainda aguarda a tua aprovação.\n\n` +
    `👉 ${link}`;

  await sendMessage(params.clientPhone, text);
}
