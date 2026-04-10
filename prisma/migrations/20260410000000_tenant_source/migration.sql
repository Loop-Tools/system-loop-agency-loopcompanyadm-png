-- AlterTable: add provisioning source to Tenant
ALTER TABLE "Tenant" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'ORGANIC';
