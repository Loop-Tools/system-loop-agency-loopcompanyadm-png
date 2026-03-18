-- CreateTable
CREATE TABLE "ClientFolder" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#579BFC',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientFolder_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "User" ADD COLUMN "folderId" TEXT;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "ClientFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
