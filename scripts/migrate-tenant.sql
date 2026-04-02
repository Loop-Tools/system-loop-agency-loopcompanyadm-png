-- ============================================================
-- Multi-Tenant Migration Script
-- Run this AFTER `prisma db push` with tenantId as nullable
-- ============================================================

-- Step 1: Create the default tenant (Loop Company)
INSERT INTO "Tenant" (
  id, name, slug, "primaryColor", "darkBg",
  "whatsappPhoneNumberId", "whatsappAccessToken", "whatsappLangCode",
  plan, "maxUsers", "maxContents", "maxStorageMb",
  "onboardingComplete", active, "createdAt", "updatedAt"
) VALUES (
  'tenant_loop_company', 'Loop Company', 'loop-company', '#e67efa', '#1a0d2c',
  '971585349381319', 'EAAOPIpbVxJ4BRO7zSX5El6EpRGZA509ujzDqVmgaFxXJxxiLisN3xyN4LGZBHwgZCZC1Jqi8AUxOUa7byG9BZAlNltyJgW7gz8mLZChxuEVaNlyLxyx03bh22qXwHN3cIpKqBe1OZC9IkEZB5pVE4j2DgZAvQKFCDuaUAdcr0oX3xORHJGgltNu5ZB0gnet30BUAZDZD', 'pt_BR',
  'ENTERPRISE', 999, 99999, 99999,
  true, true, NOW(), NOW()
) ON CONFLICT (slug) DO NOTHING;

-- Step 2: Backfill tenantId on ALL tables
UPDATE "User"               SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "ClientFolder"       SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "ClientCollaborator" SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "Content"            SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "Comment"            SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "Notification"       SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "BufferIntegration"  SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "Task"               SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "TaskGroup"          SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "TaskComment"        SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "SubItem"            SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "TaskAssignee"       SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "TaskActivityLog"    SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "TaskAutomation"     SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "CrmContact"         SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;
UPDATE "CrmInteraction"     SET "tenantId" = 'tenant_loop_company' WHERE "tenantId" IS NULL;

-- Done! All existing data now belongs to the Loop Company tenant.
