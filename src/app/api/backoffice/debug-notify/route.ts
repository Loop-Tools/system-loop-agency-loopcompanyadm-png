import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { secret, userId } = await req.json();
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const log: any[] = [];

  // Step 1: Check env vars
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  log.push({ env: { hasPhoneNumberId: !!phoneNumberId, hasAccessToken: !!accessToken, phoneNumberId } });

  // Step 2: Find user
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, phone: true },
  });
  log.push({ user });

  if (!user?.phone || !phoneNumberId || !accessToken) {
    return NextResponse.json({ log, error: "Missing phone or config" });
  }

  // Step 3: Send directly (bypass module)
  const digits = user.phone.replace(/\D/g, "");
  const apiUrl = `https://graph.facebook.com/v22.0/${phoneNumberId}/messages`;

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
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
              { type: "text", text: user.name },
              { type: "text", text: "Debug direto" },
              { type: "text", text: "https://www.looptools.io" },
              { type: "text", text: "10/04/2026" },
              { type: "text", text: "14:00" },
            ],
          }],
        },
      }),
    });
    const data = await res.json().catch(() => ({}));
    log.push({ directSend: { status: res.status, ok: res.ok, data } });
  } catch (e: any) {
    log.push({ directSendError: e.message });
  }

  // Step 4: Now test via whatsappClientBatch
  try {
    const { whatsappClientBatch } = require("@/lib/whatsapp");
    const result = await whatsappClientBatch({
      clientPhone: user.phone,
      clientName: user.name,
      count: 1,
      firstContentTitle: "Via module",
      firstContentId: "test",
      scheduledDate: "10/04/2026",
      scheduledTime: "14:00",
    });
    log.push({ moduleSend: result });
  } catch (e: any) {
    log.push({ moduleSendError: e.message });
  }

  return NextResponse.json({ log });
}
