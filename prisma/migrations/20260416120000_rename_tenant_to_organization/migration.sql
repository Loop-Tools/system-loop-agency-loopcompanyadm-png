-- Rename tenantId -> organizationId on every tenant-scoped table.
-- Indexes and unique constraints are renamed defensively with IF EXISTS
-- because Prisma's auto-generated names may differ across instances
-- (db push vs migrate dev history).

ALTER TABLE "ClientFolder"       RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "User"               RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "TaskAssignee"       RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "TaskReviewer"       RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "ClientCollaborator" RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "Content"            RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "Comment"            RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "Notification"       RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "BufferIntegration"  RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "SocialAccount"      RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "SocialPost"         RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "Task"               RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "TaskGroup"          RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "TaskComment"        RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "SubItem"            RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "TaskStatusConfig"   RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "TaskAutomation"     RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "TaskActivityLog"    RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "CrmContact"         RENAME COLUMN "tenantId" TO "organizationId";
ALTER TABLE "CrmInteraction"     RENAME COLUMN "tenantId" TO "organizationId";

-- Rename indexes. Uses DO block so the migration stays idempotent even
-- if some indexes were created under slightly different names.
DO $$
DECLARE
  r record;
  new_name text;
BEGIN
  FOR r IN
    SELECT indexname, tablename
    FROM pg_indexes
    WHERE schemaname = 'public' AND indexname LIKE '%_tenantId_%'
  LOOP
    new_name := replace(r.indexname, '_tenantId_', '_organizationId_');
    EXECUTE format('ALTER INDEX %I RENAME TO %I', r.indexname, new_name);
  END LOOP;
END $$;
