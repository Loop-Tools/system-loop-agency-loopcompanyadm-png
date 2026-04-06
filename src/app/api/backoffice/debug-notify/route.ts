import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { whatsappClientBatch } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const { secret, userId } = await req.json();
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, phone: true } });
  if (!user?.phone) return NextResponse.json({ error: "No phone" });

  // Capture console output
  const logs: string[] = [];
  const origLog = console.log;
  const origWarn = console.warn;
  const origError = console.error;
  console.log = (...args: any[]) => { logs.push(`LOG: ${args.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join(' ')}`); origLog(...args); };
  console.warn = (...args: any[]) => { logs.push(`WARN: ${args.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join(' ')}`); origWarn(...args); };
  console.error = (...args: any[]) => { logs.push(`ERROR: ${args.map(a => typeof a === 'string' ? a : JSON.stringify(a)).join(' ')}`); origError(...args); };

  let moduleResult: any;
  try {
    moduleResult = await whatsappClientBatch({
      clientPhone: user.phone,
      clientName: user.name,
      count: 1,
      firstContentTitle: "Debug Module Test",
      firstContentId: "test123",
      scheduledDate: "10/04/2026",
      scheduledTime: "14:00",
    });
  } catch (e: any) {
    moduleResult = { error: e.message };
  }

  // Restore console
  console.log = origLog;
  console.warn = origWarn;
  console.error = origError;

  return NextResponse.json({ moduleResult, logs, phone: user.phone });
}
