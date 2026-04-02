import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import nodemailer from "nodemailer";
import crypto from "crypto";
import { rateLimit } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "unknown";
  if (!rateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Demasiadas tentativas. Aguarda 15 minutos." }, { status: 429 });
  }

  const { email } = await req.json();
  if (!email) return NextResponse.json({ error: "Email obrigatório" }, { status: 400 });

  const user = await prisma.user.findFirst({ where: { email: email as string } });
  if (!user) {
    // Don't reveal if email exists — return ok silently
    return NextResponse.json({ ok: true });
  }

  // Generate secure token valid for 1 hour
  const token = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
  const expiry = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: { resetToken: hashedToken, resetTokenExpiry: expiry },
  });

  const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const resetLink = `${appUrl}/reset-password?token=${token}`;

  // Send email synchronously so we catch errors
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    await transporter.verify();

    await transporter.sendMail({
      from: process.env.SMTP_FROM || `Loop <${process.env.SMTP_USER}>`,
      to: user.email,
      subject: "Loop — Redefinição de senha",
      html: `
        <div style="font-family:Arial,sans-serif;background:#f7f4fc;padding:32px;margin:0">
          <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(26,13,44,0.08)">
            <div style="background:#1a0d2c;padding:28px 32px;text-align:center">
              <span style="font-size:28px;font-weight:900;color:#ffffff;letter-spacing:4px">LOOP</span>
            </div>
            <div style="padding:32px">
              <h2 style="color:#1a0d2c;margin:0 0 8px;font-size:20px">Redefinição de senha</h2>
              <p style="color:#64748b;font-size:14px;margin:0 0 24px">Olá, <strong>${user.name}</strong>! Recebemos um pedido para redefinir a senha da tua conta.</p>
              <p style="color:#64748b;font-size:14px;margin:0 0 24px">Clica no botão abaixo para criar uma nova senha. Este link é válido por <strong>1 hora</strong>.</p>
              <div style="text-align:center;margin:28px 0">
                <a href="${resetLink}"
                  style="background:#e67efa;color:#1a0d2c;font-weight:900;font-size:15px;padding:14px 32px;border-radius:10px;text-decoration:none;display:inline-block;letter-spacing:0.5px">
                  Redefinir senha
                </a>
              </div>
              <p style="color:#94a3b8;font-size:12px;margin:0">Se não solicitaste esta ação, podes ignorar este email. A tua senha permanece a mesma.</p>
            </div>
            <div style="background:#f8f4ff;padding:16px 32px;text-align:center">
              <p style="color:#94a3b8;font-size:11px;margin:0">Loop · Plataforma de Aprovação de Conteúdo</p>
            </div>
          </div>
        </div>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error("Reset email error:", err);
    return NextResponse.json(
      { error: "Erro ao enviar email. Tenta novamente ou contacta o suporte." },
      { status: 500 }
    );
  }
}
