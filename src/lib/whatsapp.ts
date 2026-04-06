const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const API_URL = `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`;
const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";
const LANG_CODE = "pt_BR";

function isConfigured(): boolean {
  return !!(PHONE_NUMBER_ID && ACCESS_TOKEN);
}

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  return digits;
}

async function sendTemplate(to: string, templateName: string, params: string[]): Promise<boolean> {
  if (!isConfigured()) {
    console.warn(`[WhatsApp] Não configurado — PHONE_NUMBER_ID: ${!!PHONE_NUMBER_ID}, ACCESS_TOKEN: ${!!ACCESS_TOKEN}`);
    return false;
  }

  const phone = formatPhone(to);
  if (!phone || phone.length < 10) {
    console.warn(`[WhatsApp] Número inválido: "${to}" → "${phone}"`);
    return false;
  }

  console.log(`[WhatsApp] Enviando template "${templateName}" para ${phone}`);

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
        type: "template",
        template: {
          name: templateName,
          language: { code: LANG_CODE },
          components: [
            {
              type: "body",
              parameters: params.map(text => ({ type: "text", text })),
            },
          ],
        },
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      console.error(`[WhatsApp] Erro ${res.status} no template "${templateName}":`, JSON.stringify(data));
      return false;
    }

    console.log(`[WhatsApp] ✓ Template "${templateName}" enviado para ${phone}:`, data?.messages?.[0]?.id);
    return true;
  } catch (e) {
    console.error(`[WhatsApp] Falha ao enviar template "${templateName}":`, e);
    return false;
  }
}

// ─── Notification: content ready for client approval ─────────────────────────
export async function whatsappClientReview(params: {
  contentTitle: string;
  contentId: string;
  clientPhone: string | null;
  clientName: string;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
}) {
  if (!params.clientPhone) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const date = params.scheduledDate || "a definir";
  const time = params.scheduledTime || "a definir";
  await sendTemplate(params.clientPhone, "notificacao_conteudo", [
    params.clientName,
    params.contentTitle,
    link,
    date,
    time,
  ]);
}

// ─── Notification: batch contents ready for client approval ─────────────────
export async function whatsappClientBatch(params: {
  clientPhone: string;
  clientName: string;
  count: number;
  firstContentTitle: string;
  firstContentId?: string;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
}) {
  const title = params.count === 1
    ? params.firstContentTitle
    : `${params.count} conteúdos`;

  // Try batch template first, fallback to single content template
  const batchSent = await sendTemplate(params.clientPhone, "notificacao_conteudo_lote", [
    params.clientName,
    title,
    `${APP_URL}/dashboard/content`,
  ]);

  if (!batchSent) {
    // Fallback: use existing approved template
    const contentLink = params.firstContentId
      ? `${APP_URL}/dashboard/content/${params.firstContentId}`
      : `${APP_URL}/dashboard/content`;
    await sendTemplate(params.clientPhone, "notificacao_conteudo", [
      params.clientName,
      title,
      contentLink,
      params.scheduledDate || "a definir",
      params.scheduledTime || "a definir",
    ]);
  }
}

// ─── Notification: content resubmitted after client rejection ────────────────
export async function whatsappContentResubmitted(params: {
  contentTitle: string;
  contentId: string;
  clientPhone: string | null;
  clientName: string;
}) {
  if (!params.clientPhone) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  await sendTemplate(params.clientPhone, "content_resubmitted", [
    params.clientName,
    params.contentTitle,
    link,
  ]);
}
