-- AlterTable
ALTER TABLE "User" ADD COLUMN "magicToken" TEXT;
ALTER TABLE "User" ADD COLUMN "magicTokenExpiry" TIMESTAMP(3);
