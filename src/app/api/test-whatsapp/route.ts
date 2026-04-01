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
    return NextResponse.json({ error: "WhatsApp not configured" }, { status: 500 });
  }

  const digits = phone.replace(/\D/g, "");
  const API = `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`;

  // Try every possible Portuguese language code
  const langCodes = ["pt_PT", "pt_BR", "pt", "por", "PT", "PT_PT", "PT_BR", "POR", "portuguese"];
  const results: Record<string, any> = {};

  for (const lang of langCodes) {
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
            language: { code: lang },
            components: [{
              type: "body",
              parameters: [
                { type: "text", text: "Teste" },
                { type: "text", text: "Conteúdo de teste" },
                { type: "text", text: "https://looptools.io" },
              ],
            }],
          },
        }),
      });
      const data = await r.json().catch(() => ({}));
      results[lang] = { status: r.status, ok: r.ok, error: data?.error?.message || null, msgId: data?.messages?.[0]?.id || null };
      // Stop on first success
      if (r.ok) break;
    } catch (e: any) {
      results[lang] = { error: e.message };
    }
  }

  return NextResponse.json({ phone: digits, results });
}
