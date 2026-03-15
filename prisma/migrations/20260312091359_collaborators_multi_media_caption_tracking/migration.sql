-- CreateTable
CREATE TABLE "ClientCollaborator" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "collaboratorId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClientCollaborator_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClientCollaborator_collaboratorId_fkey" FOREIGN KEY ("collaboratorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Content" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "lc" TEXT,
    "date" DATETIME NOT NULL,
    "title" TEXT NOT NULL,
    "pillar" TEXT,
    "type" TEXT,
    "networks" TEXT NOT NULL DEFAULT 'Instagram',
    "brief" TEXT,
    "notes" TEXT,
    "mediaUrl" TEXT,
    "mediaFiles" TEXT NOT NULL DEFAULT '[]',
    "caption" TEXT,
    "captionEditedById" TEXT,
    "captionEditedAt" DATETIME,
    "captionEditedRole" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "scheduledAt" DATETIME,
    "bufferId" TEXT,
    "reminderSent" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,
    "collaboratorId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Content_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Content_collaboratorId_fkey" FOREIGN KEY ("collaboratorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Content" ("brief", "bufferId", "caption", "createdAt", "date", "id", "lc", "mediaUrl", "networks", "notes", "pillar", "scheduledAt", "status", "title", "type", "updatedAt", "userId") SELECT "brief", "bufferId", "caption", "createdAt", "date", "id", "lc", "mediaUrl", "networks", "notes", "pillar", "scheduledAt", "status", "title", "type", "updatedAt", "userId" FROM "Content";
DROP TABLE "Content";
ALTER TABLE "new_Content" RENAME TO "Content";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "ClientCollaborator_clientId_collaboratorId_key" ON "ClientCollaborator"("clientId", "collaboratorId");
