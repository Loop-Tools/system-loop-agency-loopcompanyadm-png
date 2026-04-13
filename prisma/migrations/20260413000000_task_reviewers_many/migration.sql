-- CreateTable
CREATE TABLE "TaskReviewer" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "TaskReviewer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TaskReviewer_taskId_userId_key" ON "TaskReviewer"("taskId", "userId");

-- CreateIndex
CREATE INDEX "TaskReviewer_tenantId_idx" ON "TaskReviewer"("tenantId");

-- AddForeignKey
ALTER TABLE "TaskReviewer" ADD CONSTRAINT "TaskReviewer_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskReviewer" ADD CONSTRAINT "TaskReviewer_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskReviewer" ADD CONSTRAINT "TaskReviewer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill existing single reviewerId values into the join table
INSERT INTO "TaskReviewer" ("id", "tenantId", "taskId", "userId")
SELECT
    'trv_' || substr(md5(random()::text || clock_timestamp()::text), 1, 24),
    "tenantId",
    "id",
    "reviewerId"
FROM "Task"
WHERE "reviewerId" IS NOT NULL;

-- Drop old FK + column
ALTER TABLE "Task" DROP CONSTRAINT IF EXISTS "Task_reviewerId_fkey";
ALTER TABLE "Task" DROP COLUMN "reviewerId";
