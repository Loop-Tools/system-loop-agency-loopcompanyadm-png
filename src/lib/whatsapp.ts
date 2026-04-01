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

async function sendTemplate(to: string, templateName: string, params: string[]): Promise<boolean> {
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
        type: "template",
        template: {
          name: templateName,
          language: { code: "pt_PT" },
          components: [
            {
              type: "body",
              parameters: params.map(text => ({ type: "text", text })),
            },
          ],
        },
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error(`WhatsApp template "${templateName}" error:`, err);
      return false;
    }
    return true;
  } catch (e) {
    console.error(`WhatsApp template "${templateName}" failed:`, e);
    return false;
  }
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
