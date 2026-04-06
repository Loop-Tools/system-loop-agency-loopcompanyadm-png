import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { secret, phone } = await req.json();
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!PHONE_NUMBER_ID || !ACCESS_TOKEN) {
    return NextResponse.json({ error: "WhatsApp not configured", PHONE_NUMBER_ID: !!PHONE_NUMBER_ID, ACCESS_TOKEN: !!ACCESS_TOKEN });
  }

  const digits = phone.replace(/\D/g, "");
  const API = `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`;

  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "Authorization": `Bearer ${ACCESS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: digits,
        type: "template",
        template: {
          name: "notificacao_conteudo",
          language: { code: "pt_BR" },
          components: [{
            type: "body",
            parameters: [
              { type: "text", text: "Teste Debug" },
              { type: "text", text: "Conteúdo de teste" },
              { type: "text", text: "https://www.looptools.io" },
              { type: "text", text: "10/04/2026" },
              { type: "text", text: "14:00" },
            ],
          }],
        },
      }),
    });
    const data = await r.json().catch(() => ({}));
    return NextResponse.json({ status: r.status, ok: r.ok, data });
  } catch (e: any) {
    return NextResponse.json({ error: e.message });
  }
}
