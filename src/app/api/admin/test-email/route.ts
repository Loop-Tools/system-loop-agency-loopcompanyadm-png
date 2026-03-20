import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminLevel } from "@/lib/roles";
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const smtpVars = {
    SMTP_HOST: process.env.SMTP_HOST || null,
    SMTP_PORT: process.env.SMTP_PORT || null,
    SMTP_SECURE: process.env.SMTP_SECURE || null,
    SMTP_USER: process.env.SMTP_USER || null,
    SMTP_PASS: process.env.SMTP_PASS ? "***configurado***" : null,
    SMTP_FROM: process.env.SMTP_FROM || null,
  };

  const missing = Object.entries(smtpVars)
    .filter(([, v]) => !v)
    .map(([k]) => k);

  if (missing.length > 0) {
    return NextResponse.json({
      ok: false,
      error: `Variáveis de ambiente SMTP em falta: ${missing.join(", ")}`,
      vars: smtpVars,
    }, { status: 400 });
  }

  const { email } = await req.json();
  if (!email) return NextResponse.json({ error: "email obrigatório" }, { status: 400 });

  try {
    await sendWelcomeEmail({ name: "Teste SMTP", email, password: "senha-de-teste-123", role: "CLIENT" });
    return NextResponse.json({ ok: true, message: `Email enviado para ${email}`, vars: smtpVars });
  } catch (e: any) {
    return NextResponse.json({
      ok: false,
      error: e?.message || "Erro desconhecido ao enviar email",
      vars: smtpVars,
    }, { status: 500 });
  }
}
