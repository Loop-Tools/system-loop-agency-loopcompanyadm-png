-- AlterTable: add Google Drive integration fields to Tenant
ALTER TABLE "Tenant" ADD COLUMN "googleDriveRefreshToken" TEXT;
ALTER TABLE "Tenant" ADD COLUMN "googleDriveRootFolderId" TEXT;
ALTER TABLE "Tenant" ADD COLUMN "googleDriveAccountEmail" TEXT;
ALTER TABLE "Tenant" ADD COLUMN "googleDriveConnectedAt" TIMESTAMP(3);
ALTER TABLE "Tenant" ADD COLUMN "googleDriveConnectedBy" TEXT;
