import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import crypto from "crypto";
import { rateLimit } from "@/lib/rateLimit";
import { sendVerificationEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "unknown";
    if (!rateLimit(`resend-verify:${ip}`, 3, 5 * 60 * 1000)) {
      return NextResponse.json({ error: "Aguarde alguns minutos antes de tentar novamente." }, { status: 429 });
    }

    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: "Email obrigatório" }, { status: 400 });

    const user = await prisma.user.findFirst({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user || (user as any).emailVerified !== false) {
      return NextResponse.json({ ok: true });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { verificationToken: hashedToken, verificationTokenExpiry: expiry },
    });

    const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const verifyLink = `${appUrl}/verify-email?token=${token}`;

    await sendVerificationEmail({ name: user.name, email: user.email, verifyLink });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Resend verification error:", e);
    return NextResponse.json({ ok: true });
  }
}
