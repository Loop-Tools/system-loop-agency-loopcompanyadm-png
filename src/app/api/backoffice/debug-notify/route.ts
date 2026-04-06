import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { whatsappClientBatch } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const { secret, userId } = await req.json();
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const log: string[] = [];

  // Step 1: Find user
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, phone: true },
  });
  log.push(`user=${JSON.stringify(user)}`);

  if (!user?.phone) {
    return NextResponse.json({ log, error: "No phone" });
  }

  // Step 2: Send WhatsApp
  try {
    const result = await whatsappClientBatch({
      clientPhone: user.phone,
      clientName: user.name,
      count: 1,
      firstContentTitle: "Debug Test",
      firstContentId: "test",
      scheduledDate: "10/04/2026",
      scheduledTime: "14:00",
    });
    log.push(`whatsapp_result=${result}`);
  } catch (e: any) {
    log.push(`whatsapp_error=${e.message}`);
  }

  return NextResponse.json({ log });
}
