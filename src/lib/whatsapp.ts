// WhatsApp notification service
// TODO: Substituir por integração com Z-API, Twilio ou WhatsApp Business API para envio automático

/**
 * Generates a wa.me link for sending a WhatsApp message.
 * Currently uses the wa.me URL scheme (manual send by admin).
 */
export function generateWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, "");
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}

/**
 * Generates the default notification message for content review.
 */
export function buildContentReviewMessage(params: {
  clientName: string;
  contentTitle: string;
  contentId: string;
  baseUrl?: string;
}): string {
  const url = `${params.baseUrl || process.env.NEXTAUTH_URL || "https://app.looptools.com.br"}/dashboard/content/${params.contentId}`;
  return `Olá ${params.clientName}! Tem um novo conteúdo para aprovar no Loop Tools: ${params.contentTitle}. Acesse aqui: ${url}`;
}

/**
 * Send WhatsApp notification (currently generates wa.me link).
 * Returns the wa.me URL to be opened by the admin.
 * In the future, replace with API call for automatic sending.
 */
export async function sendWhatsAppNotification(phone: string, message: string): Promise<{ url: string; sent: boolean }> {
  // TODO: Substituir por integração com Z-API, Twilio ou WhatsApp Business API para envio automático
  const url = generateWhatsAppLink(phone, message);
  return { url, sent: false }; // sent=false because admin needs to manually open the link
}

/**
 * Validates a WhatsApp phone number (basic validation).
 */
export function isValidWhatsAppNumber(phone: string): boolean {
  const clean = phone.replace(/\D/g, "");
  return clean.length >= 10 && clean.length <= 15;
}
