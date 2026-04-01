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

  // Debug 1: Check phone number ID is valid
  let phoneInfo: any = null;
  try {
    const r = await fetch(`https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}?fields=display_phone_number,verified_name,whatsapp_business_account`, {
      headers: { "Authorization": `Bearer ${ACCESS_TOKEN}` },
    });
    phoneInfo = await r.json();
  } catch (e: any) { phoneInfo = { error: e.message }; }

  // Debug 2: Try to list templates using WABA ID from URL (from your Meta screenshot)
  // The asset_id in your Meta URL is the WABA ID
  const wabaId = phoneInfo?.whatsapp_business_account?.id;
  let templates: any = null;
  if (wabaId) {
    try {
      const r = await fetch(`https://graph.facebook.com/v22.0/${wabaId}/message_templates?limit=50`, {
        headers: { "Authorization": `Bearer ${ACCESS_TOKEN}` },
      });
      templates = await r.json();
    } catch (e: any) { templates = { error: e.message }; }
  }

  // Debug 3: Try sending with hello_world (always exists in en_US)
  let helloResult: any = null;
  if (digits) {
    try {
      const r = await fetch(`https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${ACCESS_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: digits,
          type: "template",
          template: { name: "hello_world", language: { code: "en_US" } },
        }),
      });
      helloResult = { status: r.status, data: await r.json().catch(() => ({})) };
    } catch (e: any) { helloResult = { error: e.message }; }
  }

  return NextResponse.json({
    phoneNumberId: PHONE_NUMBER_ID,
    tokenPrefix: ACCESS_TOKEN.slice(0, 10) + "...",
    phoneInfo,
    wabaId,
    templates: templates?.data?.map((t: any) => ({ name: t.name, language: t.language, status: t.status })) || templates,
    helloWorldTest: helloResult,
  });
}
