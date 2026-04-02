import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function GET() {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ count: 0 });

    const [count, mentionCount] = await Promise.all([
      ctx.db.notification.count({
        where: { userId: ctx.userId, read: false },
      }),
      ctx.db.notification.count({
        where: { userId: ctx.userId, read: false, type: "MENTION" },
      }),
    ]);

    return NextResponse.json({ count, mentionCount });
  } catch {
    return NextResponse.json({ count: 0 });
  }
}
