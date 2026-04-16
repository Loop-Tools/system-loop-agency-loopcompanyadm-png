/**
 * Migration script: Convert single-tenant data to multi-tenant
 *
 * Run AFTER `prisma db push` with the new schema.
 * Usage: npx tsx scripts/migrate-to-multitenant.ts
 *
 * Steps:
 * 1. Creates the "Loop Company" tenant (Tenant #1)
 * 2. Backfills organizationId on ALL existing records
 * 3. Safe to run multiple times (idempotent)
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const TENANT_SLUG = "loop-company";
const TENANT_NAME = "Loop Company";

async function main() {
  console.log("🚀 Starting multi-tenant migration...\n");

  // Step 1: Create or find the default tenant
  let tenant = await prisma.tenant.findUnique({ where: { slug: TENANT_SLUG } });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: TENANT_NAME,
        slug: TENANT_SLUG,
        primaryColor: "#e67efa",
        darkBg: "#1a0d2c",
        whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || null,
        whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN || null,
        whatsappLangCode: "pt_BR",
        plan: "ENTERPRISE",
        maxUsers: 999,
        maxContents: 99999,
        maxStorageMb: 99999,
        onboardingComplete: true,
        active: true,
      },
    });
    console.log(`✅ Tenant criado: "${tenant.name}" (${tenant.id})`);
  } else {
    console.log(`ℹ️  Tenant já existe: "${tenant.name}" (${tenant.id})`);
  }

  const organizationId = tenant.id;

  // Step 2: Backfill organizationId on all models
  const models = [
    { name: "User", model: prisma.user },
    { name: "ClientFolder", model: prisma.clientFolder },
    { name: "ClientCollaborator", model: prisma.clientCollaborator },
    { name: "Content", model: prisma.content },
    { name: "Comment", model: prisma.comment },
    { name: "Notification", model: prisma.notification },
    { name: "BufferIntegration", model: prisma.bufferIntegration },
    { name: "Task", model: prisma.task },
    { name: "TaskGroup", model: prisma.taskGroup },
    { name: "TaskComment", model: prisma.taskComment },
    { name: "SubItem", model: prisma.subItem },
    { name: "TaskAssignee", model: prisma.taskAssignee },
    { name: "TaskActivityLog", model: prisma.taskActivityLog },
    { name: "TaskAutomation", model: prisma.taskAutomation },
    { name: "CrmContact", model: prisma.crmContact },
    { name: "CrmInteraction", model: prisma.crmInteraction },
  ];

  for (const { name, model } of models) {
    try {
      const result = await (model as any).updateMany({
        where: { organizationId: null as any },
        data: { organizationId },
      });
      if (result.count > 0) {
        console.log(`✅ ${name}: ${result.count} registos atualizados`);
      } else {
        console.log(`⏭️  ${name}: nenhum registo para atualizar`);
      }
    } catch (e: any) {
      // If organizationId column doesn't exist yet or is already NOT NULL
      if (e.message?.includes("null") || e.message?.includes("NOT NULL")) {
        console.log(`⏭️  ${name}: coluna já é NOT NULL, todos os registos já têm organizationId`);
      } else {
        console.error(`❌ ${name}: erro — ${e.message}`);
      }
    }
  }

  console.log("\n✅ Migração concluída!");
  console.log(`   Tenant ID: ${organizationId}`);
  console.log(`   Slug: ${TENANT_SLUG}`);
}

main()
  .catch((e) => {
    console.error("❌ Erro na migração:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
