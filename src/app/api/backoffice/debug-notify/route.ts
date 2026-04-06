import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { whatsappClientBatch } from "@/lib/whatsapp";

// Inline copy of sendTemplate for comparison
async function sendTemplateDirect(to: string, templateName: string, params: string[]) {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phone = to.replace(/\D/g, "");
  const apiUrl = `https://graph.facebook.com/v22.0/${phoneNumberId}/messages`;

  const res = await fetch(apiUrl, {
    method: "POST",
    headers: { "Authorization": `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: phone,
      type: "template",
      template: {
        name: templateName,
        language: { code: "pt_BR" },
        components: [{ type: "body", parameters: params.map(text => ({ type: "text", text })) }],
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, error: data?.error, msgId: data?.messages?.[0]?.id };
}

export async function POST(req: NextRequest) {
  const { secret, userId } = await req.json();
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, phone: true } });
  if (!user?.phone) return NextResponse.json({ error: "No phone" });

  const params = [user.name, "Debug", "https://www.looptools.io", "10/04/2026", "14:00"];

  // Test 1: Direct inline call
  const direct = await sendTemplateDirect(user.phone, "notificacao_conteudo", params);

  // Test 2: Via imported module
  let moduleResult: any;
  try {
    moduleResult = await whatsappClientBatch({
      clientPhone: user.phone,
      clientName: user.name,
      count: 1,
      firstContentTitle: "Via module",
      firstContentId: "test",
      scheduledDate: "10/04/2026",
      scheduledTime: "14:00",
    });
  } catch (e: any) {
    moduleResult = { error: e.message, stack: e.stack?.slice(0, 300) };
  }

  return NextResponse.json({ direct, moduleResult, phone: user.phone });
}
