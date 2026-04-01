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

  // Try known WABA IDs from Meta URL
  const possibleWabaIds = ["2003399053941503", "96790688566480"];
  let templates: any[] = [];
  let usedWabaId: string | null = null;

  for (const wabaId of possibleWabaIds) {
    try {
      const r = await fetch(`https://graph.facebook.com/v22.0/${wabaId}/message_templates?limit=50`, {
        headers: { "Authorization": `Bearer ${ACCESS_TOKEN}` },
      });
      const data = await r.json();
      if (data?.data?.length > 0) {
        templates = data.data.map((t: any) => ({ name: t.name, language: t.language, status: t.status }));
        usedWabaId = wabaId;
        break;
      }
    } catch {}
  }

  // Try sending notificacao_conteudo with discovered language
  const notificacao = templates.find((t: any) => t.name === "notificacao_conteudo");
  let sendResult: any = null;

  if (notificacao && digits) {
    try {
      const r = await fetch(`https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${ACCESS_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: digits,
          type: "template",
          template: {
            name: "notificacao_conteudo",
            language: { code: notificacao.language },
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
      sendResult = { status: r.status, data: await r.json().catch(() => ({})) };
    } catch (e: any) { sendResult = { error: e.message }; }
  }

  return NextResponse.json({
    usedWabaId,
    templates,
    notificacao_language: notificacao?.language || "NOT FOUND",
    sendResult,
  });
}
