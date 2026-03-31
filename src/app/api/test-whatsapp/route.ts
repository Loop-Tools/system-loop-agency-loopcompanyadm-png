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

  // Test 1: Try template message (hello_world - always available on test numbers)
  try {
    const templateRes = await fetch(`https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: digits,
        type: "template",
        template: { name: "hello_world", language: { code: "en_US" } },
      }),
    });
    const templateData = await templateRes.json();

    // Test 2: Try text message
    const textRes = await fetch(`https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: digits,
        type: "text",
        text: { body: "✅ Teste do Loop Tools - WhatsApp está funcionando!" },
      }),
    });
    const textData = await textRes.json();

    return NextResponse.json({
      phone: digits,
      template_result: { status: templateRes.status, data: templateData },
      text_result: { status: textRes.status, data: textData },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
