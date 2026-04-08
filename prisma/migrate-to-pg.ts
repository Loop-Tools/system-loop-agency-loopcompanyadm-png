/**
 * Migration script: SQLite (dev.db) → PostgreSQL (Supabase)
 * Run: DATABASE_URL="postgresql://..." npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/migrate-to-pg.ts
 */
import Database from "better-sqlite3";
import { PrismaClient } from "@prisma/client";
import path from "path";

const sqlite = new Database(path.join(__dirname, "dev.db"), { readonly: true });
const pg = new PrismaClient();

function toDate(val: any): Date | null {
  if (!val) return null;
  return new Date(val);
}
function toBool(val: any): boolean {
  return val === 1 || val === true;
}
function toInt(val: any): number | null {
  if (val === null || val === undefined) return null;
  return Number(val);
}

async function main() {
  console.log("🚀 Iniciando migração SQLite → PostgreSQL...\n");

  // 1. Users
  const users = sqlite.prepare("SELECT * FROM User").all() as any[];
  console.log(`👤 Migrando ${users.length} usuários...`);
  for (const u of users) {
    await pg.user.upsert({
      where: { id: u.id },
      update: {},
      create: {
        id: u.id, email: u.email, name: u.name, password: u.password,
        role: u.role, avatar: u.avatar || null,
        resetToken: u.resetToken || null,
        resetTokenExpiry: toDate(u.resetTokenExpiry),
        createdAt: toDate(u.createdAt)!, updatedAt: toDate(u.updatedAt)!,
      },
    });
  }

  // 2. ClientCollaborator
  const cc = sqlite.prepare("SELECT * FROM ClientCollaborator").all() as any[];
  console.log(`🔗 Migrando ${cc.length} relações cliente-colaborador...`);
  for (const r of cc) {
    await pg.clientCollaborator.upsert({
      where: { id: r.id },
      update: {},
      create: {
        id: r.id, clientId: r.clientId, collaboratorId: r.collaboratorId,
        createdAt: toDate(r.createdAt)!,
      },
    });
  }

  // 3. Content
  const contents = sqlite.prepare("SELECT * FROM Content").all() as any[];
  console.log(`📄 Migrando ${contents.length} conteúdos...`);
  for (const c of contents) {
    await pg.content.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id, lc: c.lc || null, date: toDate(c.date)!, title: c.title,
        pillar: c.pillar || null, type: c.type || null,
        networks: c.networks || "Instagram",
        brief: c.brief || null, notes: c.notes || null,
        mediaUrl: c.mediaUrl || null, mediaFiles: c.mediaFiles || "[]",
        caption: c.caption || null,
        captionEditedById: c.captionEditedById || null,
        captionEditedAt: toDate(c.captionEditedAt),
        captionEditedRole: c.captionEditedRole || null,
        status: c.status || "PENDING",
        adminFeedback: c.adminFeedback || null,
        scheduledAt: toDate(c.scheduledAt),
        bufferId: c.bufferId || null,
        reminderSent: toBool(c.reminderSent),
        userId: c.userId, collaboratorId: c.collaboratorId || null,
        createdAt: toDate(c.createdAt)!, updatedAt: toDate(c.updatedAt)!,
      },
    });
  }

  // 4. Comment
  const comments = sqlite.prepare("SELECT * FROM Comment").all() as any[];
  console.log(`💬 Migrando ${comments.length} comentários de conteúdo...`);
  for (const c of comments) {
    await pg.comment.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id, text: c.text, contentId: c.contentId, userId: c.userId,
        attachmentUrl: c.attachmentUrl || null,
        attachmentType: c.attachmentType || null,
        createdAt: toDate(c.createdAt)!,
      },
    });
  }

  // 5. Notification
  const notifs = sqlite.prepare("SELECT * FROM Notification").all() as any[];
  console.log(`🔔 Migrando ${notifs.length} notificações...`);
  for (const n of notifs) {
    await pg.notification.upsert({
      where: { id: n.id },
      update: {},
      create: {
        id: n.id, userId: n.userId, type: n.type, title: n.title,
        message: n.message, contentId: n.contentId || null,
        taskId: n.taskId || null, link: n.link || null,
        read: toBool(n.read), createdAt: toDate(n.createdAt)!,
      },
    });
  }

  // 6. BufferIntegration
  const buffers = sqlite.prepare("SELECT * FROM BufferIntegration").all() as any[];
  console.log(`🔌 Migrando ${buffers.length} integrações Buffer...`);
  for (const b of buffers) {
    await pg.bufferIntegration.upsert({
      where: { id: b.id },
      update: {},
      create: {
        id: b.id, accessToken: b.accessToken, profileIds: b.profileIds || "[]",
        userId: b.userId, createdAt: toDate(b.createdAt)!, updatedAt: toDate(b.updatedAt)!,
      },
    });
  }

  // 7. TaskGroup
  const groups = sqlite.prepare("SELECT * FROM TaskGroup").all() as any[];
  console.log(`📁 Migrando ${groups.length} grupos de tarefas...`);
  for (const g of groups) {
    await pg.taskGroup.upsert({
      where: { id: g.id },
      update: {},
      create: {
        id: g.id, clientId: g.clientId, name: g.name,
        color: g.color || "#9D99FF", sortOrder: toInt(g.sortOrder) ?? 0,
        createdAt: toDate(g.createdAt)!, updatedAt: toDate(g.updatedAt)!,
      },
    });
  }

  // 8. Task
  const tasks = sqlite.prepare("SELECT * FROM Task").all() as any[];
  console.log(`✅ Migrando ${tasks.length} tarefas...`);
  for (const t of tasks) {
    await pg.task.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id, clientId: t.clientId, collaboratorId: t.collaboratorId || null,
        reviewerId: t.reviewerId || null, contentId: t.contentId || null,
        groupId: t.groupId || null, title: t.title,
        type: t.type || "OUTRO", status: t.status || "PENDING",
        sortOrder: toInt(t.sortOrder) ?? 0,
        startDate: toDate(t.startDate), endDate: toDate(t.endDate),
        notes: t.notes || null, address: t.address || null,
        videoCount: toInt(t.videoCount),
        briefFile: t.briefFile || null, contentFile: t.contentFile || null,
        contentUrl: t.contentUrl || null,
        createdAt: toDate(t.createdAt)!, updatedAt: toDate(t.updatedAt)!,
      },
    });
  }

  // 9. TaskComment
  const taskComments = sqlite.prepare("SELECT * FROM TaskComment").all() as any[];
  console.log(`💬 Migrando ${taskComments.length} comentários de tarefas...`);
  for (const c of taskComments) {
    await pg.taskComment.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id, taskId: c.taskId, userId: c.userId, text: c.text,
        attachmentUrl: c.attachmentUrl || null,
        attachmentType: c.attachmentType || null,
        createdAt: toDate(c.createdAt)!,
      },
    });
  }

  // 10. SubItem
  const subitems = sqlite.prepare("SELECT * FROM SubItem").all() as any[];
  console.log(`📌 Migrando ${subitems.length} subitens...`);
  for (const s of subitems) {
    await pg.subItem.upsert({
      where: { id: s.id },
      update: {},
      create: {
        id: s.id, taskId: s.taskId, name: s.name,
        assigneeId: s.assigneeId || null, reviewerId: s.reviewerId || null,
        status: s.status || "PENDING", dueDate: toDate(s.dueDate),
        sortOrder: toInt(s.sortOrder) ?? 0,
        createdAt: toDate(s.createdAt)!, updatedAt: toDate(s.updatedAt)!,
      },
    });
  }

  // 11. TaskActivityLog
  const logs = sqlite.prepare("SELECT * FROM TaskActivityLog").all() as any[];
  console.log(`📋 Migrando ${logs.length} logs de atividade...`);
  for (const l of logs) {
    await pg.taskActivityLog.upsert({
      where: { id: l.id },
      update: {},
      create: {
        id: l.id, taskId: l.taskId, userId: l.userId,
        action: l.action, details: l.details || "{}",
        createdAt: toDate(l.createdAt)!,
      },
    });
  }

  console.log("\n✅ Migração concluída com sucesso!");
  sqlite.close();
  await pg.$disconnect();
}

main().catch(e => { console.error("❌ Erro:", e); process.exit(1); });
