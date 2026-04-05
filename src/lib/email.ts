import nodemailer from "nodemailer";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

const FROM = process.env.SMTP_FROM || "Loop <noreply@loop.com.br>";
const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

function baseLayout(body: string) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f4f4f8;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f8;padding:32px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
        <!-- Header -->
        <tr>
          <td style="background:#1a0d2c;border-radius:12px 12px 0 0;padding:28px 32px;text-align:center;">
            <span style="font-size:28px;font-weight:800;color:#e67efa;letter-spacing:2px;">LOOP</span>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="background:#ffffff;padding:32px;border-radius:0 0 12px 12px;">
            ${body}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="padding:20px 0;text-align:center;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">Loop — Gestão de Conteúdo</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ─── Verificação de email ─────────────────────────────────────────────────────

export async function sendVerificationEmail(params: {
  name: string;
  email: string;
  verifyLink: string;
}) {
  if (!process.env.SMTP_HOST) return;

  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Verifique o seu email</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      Olá, <strong>${params.name}</strong>! Obrigado por criar a sua conta no Loop.
    </p>
    <p style="margin:0 0 24px;color:#6b7280;font-size:15px;">
      Clique no botão abaixo para confirmar o seu email e ativar a sua conta. Este link é válido por <strong>24 horas</strong>.
    </p>

    <div style="text-align:center;margin:28px 0;">
      <a href="${params.verifyLink}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 32px;border-radius:8px;text-decoration:none;">
        Verificar Email
      </a>
    </div>

    <p style="margin:0;color:#94a3b8;font-size:12px;">
      Se não criou esta conta, pode ignorar este email.
    </p>
  `);

  await createTransporter().sendMail({
    from: FROM,
    to: params.email,
    subject: "Loop — Verifique o seu email",
    html,
  });
}

// ─── 0. Email de boas-vindas com credenciais de acesso ────────────────────────

export async function sendWelcomeEmail(params: {
  name: string;
  email: string;
  password: string;
  role: "CLIENT" | "COLLABORATOR";
}) {
  if (!process.env.SMTP_HOST) return;

  const roleLabel = params.role === "COLLABORATOR" ? "Colaborador" : "Cliente";
  const link = `${APP_URL}/login`;

  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Bem-vindo(a) ao Loop!</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      Olá, <strong>${params.name}</strong>! Seu acesso como <strong>${roleLabel}</strong> foi criado.
    </p>

    <div style="background:#f9fafb;border-radius:8px;padding:20px 24px;margin-bottom:24px;">
      <p style="margin:0 0 10px;font-size:13px;color:#6b7280;font-weight:600;">DADOS DE ACESSO</p>
      <p style="margin:0 0 8px;font-size:15px;color:#374151;"><strong>Email:</strong> ${params.email}</p>
      <p style="margin:0;font-size:15px;color:#374151;"><strong>Senha:</strong> ${params.password}</p>
    </div>

    <p style="margin:0 0 20px;color:#6b7280;font-size:13px;">
      Por segurança, recomendamos alterar a senha após o primeiro acesso.
    </p>

    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Acessar Plataforma
    </a>
  `);

  await createTransporter().sendMail({
    from: FROM,
    to: params.email,
    subject: `Bem-vindo(a) ao Loop — seus dados de acesso`,
    html,
  });
}

// ─── 1. Notificação de reprovação → admin + colaborador ───────────────────────

export async function sendRejectionEmail(params: {
  contentTitle: string;
  contentId: string;
  clientName: string;
  rejectReason: string;
  recipients: string[]; // admin + collaborator emails
}) {
  if (!process.env.SMTP_HOST) return;

  const link = `${APP_URL}/dashboard/content/${params.contentId}`;

  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Conteúdo Reprovado</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      O cliente <strong>${params.clientName}</strong> reprovou um conteúdo e precisa de ajustes.
    </p>

    <div style="background:#fef2f2;border-left:4px solid #f87171;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#991b1b;font-weight:600;">CONTEÚDO</p>
      <p style="margin:0;font-size:15px;color:#1a0d2c;font-weight:600;">${params.contentTitle}</p>
    </div>

    <div style="background:#f9fafb;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#6b7280;font-weight:600;">MOTIVO DA REPROVAÇÃO</p>
      <p style="margin:0;font-size:15px;color:#374151;">${params.rejectReason}</p>
    </div>

    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Ver Conteúdo
    </a>
  `);

  await createTransporter().sendMail({
    from: FROM,
    to: params.recipients.join(", "),
    subject: `[Aviso] Conteúdo reprovado: ${params.contentTitle}`,
    html,
  });
}

// ─── 2. Lembrete 48h antes da publicação → cliente ───────────────────────────

export async function sendReminderEmail(params: {
  contentTitle: string;
  contentId: string;
  clientEmail: string;
  clientName: string;
  scheduledAt: Date;
}) {
  if (!process.env.SMTP_HOST) return;

  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const dateStr = format(params.scheduledAt, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR });

  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Aprovação Pendente</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      Olá, <strong>${params.clientName}</strong>! Você tem um conteúdo aguardando aprovação que será publicado em menos de 48 horas.
    </p>

    <div style="background:#fefce8;border-left:4px solid #fbbf24;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#92400e;font-weight:600;">PUBLICAÇÃO EM</p>
      <p style="margin:0;font-size:16px;color:#1a0d2c;font-weight:700;">${dateStr}</p>
    </div>

    <div style="background:#f9fafb;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 4px;font-size:13px;color:#6b7280;font-weight:600;">CONTEÚDO</p>
      <p style="margin:0;font-size:15px;color:#374151;font-weight:600;">${params.contentTitle}</p>
    </div>

    <p style="margin:0 0 20px;color:#6b7280;font-size:14px;">
      Caso não execute nenhuma ação, o conteúdo será publicado automaticamente na data agendada.
    </p>

    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Verificar Conteúdo
    </a>
  `);

  await createTransporter().sendMail({
    from: FROM,
    to: params.clientEmail,
    subject: `[Notificação] Aprovação pendente: ${params.contentTitle} — publicação em 48h`,
    html,
  });
}

// ─── 3a. Colaborador submeteu → notifica admin ───────────────────────────────

export async function sendAdminReviewEmail(params: {
  contentTitle: string;
  contentId: string;
  collaboratorName: string;
  adminEmails: string[];
}) {
  if (!process.env.SMTP_HOST) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Conteúdo Pronto para Revisão</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      O colaborador <strong>${params.collaboratorName}</strong> submeteu um conteúdo para a tua revisão antes de ir ao cliente.
    </p>
    <div style="background:#f0f9ff;border-left:4px solid #60a5fa;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#1d4ed8;font-weight:600;">CONTEÚDO</p>
      <p style="margin:0;font-size:15px;color:#1a0d2c;font-weight:600;">${params.contentTitle}</p>
    </div>
    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Rever Conteúdo
    </a>
  `);
  await createTransporter().sendMail({
    from: FROM,
    to: params.adminEmails.join(", "),
    subject: `[Notificação] Conteúdo para revisão: ${params.contentTitle}`,
    html,
  });
}

// ─── 3b. Admin aprovou → notifica cliente para rever ─────────────────────────

export async function sendClientReviewEmail(params: {
  contentTitle: string;
  contentId: string;
  clientEmail: string;
  clientName: string;
}) {
  if (!process.env.SMTP_HOST) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Novo Conteúdo para Aprovação</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      Olá, <strong>${params.clientName}</strong>! Tens um novo conteúdo pronto para a tua aprovação.
    </p>
    <div style="background:#f0fdf4;border-left:4px solid #4ade80;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#166534;font-weight:600;">CONTEÚDO</p>
      <p style="margin:0;font-size:15px;color:#1a0d2c;font-weight:600;">${params.contentTitle}</p>
    </div>
    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Ver e Aprovar
    </a>
  `);
  await createTransporter().sendMail({
    from: FROM,
    to: params.clientEmail,
    subject: `[Notificação] Novo conteúdo para aprovar: ${params.contentTitle}`,
    html,
  });
}

// ─── 3b-batch. Batch notification → client has multiple contents to review ───

export async function sendClientBatchEmail(params: {
  clientName: string;
  clientEmail: string;
  contents: { id: string; title: string }[];
}) {
  if (!process.env.SMTP_HOST) return;

  const count = params.contents.length;
  const isSingle = count === 1;

  const contentRows = params.contents.map(c => {
    const link = `${APP_URL}/dashboard/content/${c.id}`;
    return `
      <tr>
        <td style="padding:12px 20px;border-bottom:1px solid #f1f5f9;">
          <a href="${link}" style="font-size:15px;color:#1a0d2c;font-weight:600;text-decoration:none;">
            ${c.title}
          </a>
        </td>
        <td style="padding:12px 20px;border-bottom:1px solid #f1f5f9;text-align:right;">
          <a href="${link}" style="display:inline-block;font-size:12px;font-weight:700;color:#e67efa;text-decoration:none;padding:6px 14px;border-radius:6px;background:#1a0d2c;">
            Ver
          </a>
        </td>
      </tr>`;
  }).join("");

  const dashboardLink = `${APP_URL}/dashboard/content`;

  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">
      ${isSingle ? "Novo Conteúdo para Aprovação" : `${count} Novos Conteúdos para Aprovação`}
    </h2>
    <p style="margin:0 0 24px;color:#6b7280;font-size:15px;">
      Olá, <strong>${params.clientName}</strong>!
      ${isSingle
        ? "Tens um novo conteúdo pronto para a tua aprovação."
        : `Tens <strong>${count} conteúdos</strong> prontos para a tua aprovação.`}
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border-radius:12px;overflow:hidden;margin-bottom:24px;">
      <tr>
        <td style="padding:12px 20px;border-bottom:2px solid #e2e8f0;">
          <span style="font-size:12px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Conteúdo</span>
        </td>
        <td style="padding:12px 20px;border-bottom:2px solid #e2e8f0;text-align:right;">
          <span style="font-size:12px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;">Ação</span>
        </td>
      </tr>
      ${contentRows}
    </table>

    <div style="text-align:center;">
      <a href="${dashboardLink}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 32px;border-radius:8px;text-decoration:none;">
        Ver Todos os Conteúdos
      </a>
    </div>
  `);

  await createTransporter().sendMail({
    from: FROM,
    to: params.clientEmail,
    subject: isSingle
      ? `[Notificação] Novo conteúdo para aprovar: ${params.contents[0].title}`
      : `[Notificação] ${count} novos conteúdos para aprovar`,
    html,
  });
}

// ─── 3c. Admin reprovou → notifica colaborador ────────��───────────────────────

export async function sendCollaboratorRejectionEmail(params: {
  contentTitle: string;
  contentId: string;
  feedback: string;
  collaboratorEmail: string;
}) {
  if (!process.env.SMTP_HOST) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Conteúdo Devolvido para Ajuste</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      O admin devolveu um conteúdo com feedback para seres ajustado antes de ir ao cliente.
    </p>
    <div style="background:#fef2f2;border-left:4px solid #f87171;border-radius:8px;padding:16px 20px;margin-bottom:16px;">
      <p style="margin:0 0 6px;font-size:13px;color:#991b1b;font-weight:600;">CONTEÚDO</p>
      <p style="margin:0;font-size:15px;color:#1a0d2c;font-weight:600;">${params.contentTitle}</p>
    </div>
    <div style="background:#f9fafb;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#6b7280;font-weight:600;">FEEDBACK DO ADMIN</p>
      <p style="margin:0;font-size:15px;color:#374151;">${params.feedback}</p>
    </div>
    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Ver Conteúdo
    </a>
  `);
  await createTransporter().sendMail({
    from: FROM,
    to: params.collaboratorEmail,
    subject: `[Revisão] Conteúdo devolvido para ajuste: ${params.contentTitle}`,
    html,
  });
}

// ─── 3d. Cliente aprovou → notifica admin ─────────────────────────────────────

export async function sendClientApprovalEmail(params: {
  contentTitle: string;
  contentId: string;
  clientName: string;
  adminEmails: string[];
}) {
  if (!process.env.SMTP_HOST) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;
  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Conteúdo Aprovado pelo Cliente</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      O cliente <strong>${params.clientName}</strong> aprovou o conteúdo. Está pronto para agendar.
    </p>
    <div style="background:#f0fdf4;border-left:4px solid #4ade80;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#166534;font-weight:600;">CONTEÚDO APROVADO</p>
      <p style="margin:0;font-size:15px;color:#1a0d2c;font-weight:600;">${params.contentTitle}</p>
    </div>
    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Ver Conteúdo
    </a>
  `);
  await createTransporter().sendMail({
    from: FROM,
    to: params.adminEmails.join(", "),
    subject: `[Aprovado] Cliente aprovou: ${params.contentTitle}`,
    html,
  });
}

// ─── 3e. Cliente reprovou com urgência → admin + colaborador ─────────────────

export async function sendClientRejectionUrgentEmail(params: {
  contentTitle: string;
  contentId: string;
  clientName: string;
  reason: string;
  urgency: "LOW" | "MEDIUM" | "HIGH";
  deadline: Date | null;
  scheduledAt: Date | null;
  recipientEmails: string[];
}) {
  if (!process.env.SMTP_HOST) return;
  const link = `${APP_URL}/dashboard/content/${params.contentId}`;

  const urgencyColors: Record<string, string> = { LOW: "#16a34a", MEDIUM: "#d97706", HIGH: "#dc2626" };
  const urgencyLabels: Record<string, string> = { LOW: "Baixa Urgência", MEDIUM: "Urgência Média", HIGH: "URGENTE" };
  const urgencyBg: Record<string, string> = { LOW: "#f0fdf4", MEDIUM: "#fffbeb", HIGH: "#fef2f2" };
  const urgencyBorder: Record<string, string> = { LOW: "#4ade80", MEDIUM: "#fbbf24", HIGH: "#f87171" };

  const deadlineStr = params.deadline
    ? format(params.deadline, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR })
    : "o mais rápido possível";
  const scheduledStr = params.scheduledAt
    ? format(params.scheduledAt, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR })
    : "não definida";

  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Conteúdo Reprovado pelo Cliente</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      O cliente <strong>${params.clientName}</strong> reprovou um conteúdo.
    </p>

    <div style="background:${urgencyBg[params.urgency]};border-left:4px solid ${urgencyBorder[params.urgency]};border-radius:8px;padding:16px 20px;margin-bottom:16px;">
      <p style="margin:0;font-size:16px;font-weight:700;color:${urgencyColors[params.urgency]};">
        ${urgencyLabels[params.urgency]}
      </p>
      <p style="margin:4px 0 0;font-size:13px;color:#6b7280;">
        Publicação: ${scheduledStr} · Prazo de entrega: ${deadlineStr}
      </p>
    </div>

    <div style="background:#f9fafb;border-radius:8px;padding:16px 20px;margin-bottom:16px;">
      <p style="margin:0 0 6px;font-size:13px;color:#6b7280;font-weight:600;">CONTEÚDO</p>
      <p style="margin:0;font-size:15px;color:#1a0d2c;font-weight:600;">${params.contentTitle}</p>
    </div>

    <div style="background:#f9fafb;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#6b7280;font-weight:600;">MOTIVO DA REPROVAÇÃO</p>
      <p style="margin:0;font-size:15px;color:#374151;">${params.reason}</p>
    </div>

    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Ver Conteúdo
    </a>
  `);

  const urgencyPrefixMap: Record<string, string> = { LOW: "[Aprovado]", MEDIUM: "[Revisão]", HIGH: "[Rejeitado]" };
  await createTransporter().sendMail({
    from: FROM,
    to: params.recipientEmails.join(", "),
    subject: `${urgencyPrefixMap[params.urgency]} Reprovado pelo cliente: ${params.contentTitle}`,
    html,
  });
}

// ─── 3. Conteúdo revisado → notifica cliente ─────────────────────────────────

export async function sendRevisedEmail(params: {
  contentTitle: string;
  contentId: string;
  clientEmail: string;
  clientName: string;
}) {
  if (!process.env.SMTP_HOST) return;

  const link = `${APP_URL}/dashboard/content/${params.contentId}`;

  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Conteúdo Atualizado</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      Olá, <strong>${params.clientName}</strong>! O conteúdo que você reprovou foi revisado e está pronto para uma nova avaliação.
    </p>

    <div style="background:#f0fdf4;border-left:4px solid #4ade80;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#166534;font-weight:600;">CONTEÚDO REVISADO</p>
      <p style="margin:0;font-size:15px;color:#1a0d2c;font-weight:600;">${params.contentTitle}</p>
    </div>

    <a href="${link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Revisar e Aprovar
    </a>
  `);

  await createTransporter().sendMail({
    from: FROM,
    to: params.clientEmail,
    subject: `[Aprovado] Conteúdo revisado: ${params.contentTitle}`,
    html,
  });
}

// ─── 4. Menção em comentário → notifica utilizador mencionado ────────────────

export async function sendMentionEmail(params: {
  recipientEmail: string;
  recipientName: string;
  mentionerName: string;
  commentText: string;
  taskTitle?: string;
  contentTitle?: string;
  link: string;
}) {
  if (!process.env.SMTP_HOST) return;

  const context = params.taskTitle || params.contentTitle || "um comentário";

  const html = baseLayout(`
    <h2 style="margin:0 0 8px;color:#1a0d2c;font-size:20px;">Você foi mencionado(a)</h2>
    <p style="margin:0 0 20px;color:#6b7280;font-size:15px;">
      Olá, <strong>${params.recipientName}</strong>! <strong>${params.mentionerName}</strong> mencionou você em <strong>${context}</strong>.
    </p>

    <div style="background:#faf5ff;border-left:4px solid #e67efa;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#7c3aed;font-weight:600;">COMENTÁRIO</p>
      <p style="margin:0;font-size:15px;color:#1a0d2c;">${params.commentText.slice(0, 200)}${params.commentText.length > 200 ? "…" : ""}</p>
    </div>

    <a href="${params.link}" style="display:inline-block;background:#e67efa;color:#1a0d2c;font-weight:700;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
      Ver Comentário
    </a>
  `);

  await createTransporter().sendMail({
    from: FROM,
    to: params.recipientEmail,
    subject: `${params.mentionerName} mencionou-te em ${context}`,
    html,
  });
}
