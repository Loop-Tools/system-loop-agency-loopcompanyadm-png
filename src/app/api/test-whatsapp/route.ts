import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { phone } = await req.json();
  const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!PHONE_NUMBER_ID || !ACCESS_TOKEN) {
    return NextResponse.json({ error: "WhatsApp not configured", PHONE_NUMBER_ID: !!PHONE_NUMBER_ID, ACCESS_TOKEN: !!ACCESS_TOKEN }, { status: 500 });
  }

  const digits = phone.replace(/\D/g, "");

  // Step 1: Get WABA ID from phone number
  let wabaId: string | null = null;
  try {
    const phoneRes = await fetch(`https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}?fields=whatsapp_business_account`, {
      headers: { "Authorization": `Bearer ${ACCESS_TOKEN}` },
    });
    const phoneData = await phoneRes.json();
    wabaId = phoneData?.whatsapp_business_account?.id || null;
  } catch {}

  // Step 2: List templates to find correct language codes
  let templates: any[] = [];
  if (wabaId) {
    try {
      const tplRes = await fetch(`https://graph.facebook.com/v22.0/${wabaId}/message_templates?limit=50`, {
        headers: { "Authorization": `Bearer ${ACCESS_TOKEN}` },
      });
      const tplData = await tplRes.json();
      templates = (tplData?.data || []).map((t: any) => ({
        name: t.name,
        language: t.language,
        status: t.status,
        id: t.id,
      }));
    } catch {}
  }

  // Step 3: Try sending template with discovered language
  const notificacao = templates.find((t: any) => t.name === "notificacao_conteudo");
  let sendResult: any = null;

  if (notificacao && digits) {
    try {
      const res = await fetch(`https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: digits,
          type: "template",
          template: {
            name: "notificacao_conteudo",
            language: { code: notificacao.language },
            components: [
              {
                type: "body",
                parameters: [
                  { type: "text", text: "Teste" },
                  { type: "text", text: "Conteúdo de teste" },
                  { type: "text", text: "https://looptools.io" },
                ],
              },
            ],
          },
        }),
      });
      sendResult = { status: res.status, data: await res.json().catch(() => ({})) };
    } catch (e: any) {
      sendResult = { error: e.message };
    }
  }

  return NextResponse.json({
    wabaId,
    phone: digits,
    templates,
    notificacao_language: notificacao?.language || "NOT FOUND",
    sendResult,
  });
}
