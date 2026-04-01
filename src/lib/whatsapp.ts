const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const API_URL = `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`;
const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

function isConfigured(): boolean {
  return !!(PHONE_NUMBER_ID && ACCESS_TOKEN);
}

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  return digits;
}

const LANG_CODES = ["pt_PT", "pt_BR", "pt", "por", "en_US"];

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

  console.log(`[WhatsApp] Enviando template "${templateName}" para ${phone} com params:`, params);

  for (const langCode of LANG_CODES) {
    try {
      const body = {
        messaging_product: "whatsapp",
        to: phone,
        type: "template",
        template: {
          name: templateName,
          language: { code: langCode },
          components: [
            {
              type: "body",
              parameters: params.map(text => ({ type: "text", text })),
            },
          ],
        },
      };

      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        console.log(`[WhatsApp] ✓ Template "${templateName}" enviado com lang="${langCode}" para ${phone}:`, data?.messages?.[0]?.id);
        return true;
      }

      // Se o erro é de template/idioma, tenta o próximo código
      if (data?.error?.code === 132001) {
        console.log(`[WhatsApp] Template "${templateName}" não existe em "${langCode}", tentando próximo...`);
        continue;
      }

      // Outro erro — não vale a pena tentar outro idioma
      console.error(`[WhatsApp] Erro ${res.status} no template "${templateName}" (lang="${langCode}"):`, JSON.stringify(data));
      return false;
    } catch (e) {
      console.error(`[WhatsApp] Falha ao enviar template "${templateName}" (lang="${langCode}"):`, e);
      return false;
    }
  }

  console.error(`[WhatsApp] Template "${templateName}" não encontrado em nenhum idioma:`, LANG_CODES);
  return false;
}

// ─── Notification: content ready for client approval ─────────────────────────
export async function whatsappClientReview(params: {
  contentTitle: string;
  contentId: string;
  clientPhone: string | null;
  clientName: string;
}) {
  if (!params.clientPhone) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  await sendTemplate(params.clientPhone, "notificacao_conteudo", [
    params.clientName,
    params.contentTitle,
    link,
  ]);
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
