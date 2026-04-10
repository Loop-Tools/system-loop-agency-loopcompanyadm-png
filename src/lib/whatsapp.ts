const LANG_CODE = "pt_BR";

function getConfig() {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  return {
    phoneNumberId,
    accessToken,
    apiUrl: `https://graph.facebook.com/v22.0/${phoneNumberId}/messages`,
    appUrl,
    configured: !!(phoneNumberId && accessToken),
  };
}

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  return digits;
}

function sanitizeParam(text: string): string {
  // If it looks like a URL, remove all whitespace
  if (text.startsWith("http://") || text.startsWith("https://")) {
    return text.replace(/\s+/g, "").trim();
  }
  return text.replace(/[\n\r\t]/g, " ").replace(/\s{4,}/g, "   ").trim();
}

function buildMagicLink(contentId: string | null, magicToken?: string | null): string {
  const { appUrl } = getConfig();
  const redirect = contentId
    ? `/dashboard/content/${contentId}`
    : `/dashboard/content`;
  if (magicToken) {
    return `${appUrl}/api/auth/magic?token=${magicToken}&redirect=${encodeURIComponent(redirect)}`;
  }
  return `${appUrl}${redirect}`;
}

async function sendTemplate(to: string, templateName: string, params: string[]): Promise<boolean> {
  const config = getConfig();
  if (!config.configured) {
    console.warn(`[WhatsApp] Não configurado — PHONE_NUMBER_ID: ${!!config.phoneNumberId}, ACCESS_TOKEN: ${!!config.accessToken}`);
    return false;
  }

  const phone = formatPhone(to);
  if (!phone || phone.length < 10) {
    console.warn(`[WhatsApp] Número inválido: "${to}" → "${phone}"`);
    return false;
  }

  console.log(`[WhatsApp] Enviando template "${templateName}" para ${phone}`);

  try {
    const res = await fetch(config.apiUrl, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Authorization": `Bearer ${config.accessToken}`,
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
              parameters: params.map(text => ({ type: "text", text: sanitizeParam(text) })),
            },
          ],
        },
      }),
    });

    const text = await res.text();
    let data: any = {};
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    if (!res.ok) {
      console.error(`[WhatsApp] Erro ${res.status} no template "${templateName}":`, JSON.stringify(data));
      return false;
    }

    console.log(`[WhatsApp] ✓ Template "${templateName}" enviado para ${phone}:`, data?.messages?.[0]?.id);
    return true;
  } catch (e: any) {
    console.error(`[WhatsApp] Falha ao enviar template "${templateName}":`, e?.message, e?.cause);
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
  magicToken?: string | null;
}) {
  if (!params.clientPhone) return;
  const link = buildMagicLink(params.contentId, params.magicToken);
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
  magicToken?: string | null;
}) {
  const title = params.count === 1
    ? params.firstContentTitle
    : `${params.count} conteúdos para aprovar`;

  // Batch (>1): link to content list; single: link to specific content
  const contentLink = params.count > 1
    ? buildMagicLink(null, params.magicToken)
    : params.firstContentId
      ? buildMagicLink(params.firstContentId, params.magicToken)
      : buildMagicLink(null, params.magicToken);

  if (params.count > 1) {
    return sendTemplate(params.clientPhone, "notificacao_conteudo_grupo", [
      params.clientName,
      title,
      contentLink,
    ]);
  }
  return sendTemplate(params.clientPhone, "notificacao_conteudo", [
    params.clientName,
    title,
    contentLink,
    params.scheduledDate || "a definir",
    params.scheduledTime || "a definir",
  ]);
}

// ─── Notification: content resubmitted after client rejection ────────────────
export async function whatsappContentResubmitted(params: {
  contentTitle: string;
  contentId: string;
  clientPhone: string | null;
  clientName: string;
  magicToken?: string | null;
}) {
  if (!params.clientPhone) return;
  const link = buildMagicLink(params.contentId, params.magicToken);
  await sendTemplate(params.clientPhone, "content_resubmitted", [
    params.clientName,
    params.contentTitle,
    link,
  ]);
}
