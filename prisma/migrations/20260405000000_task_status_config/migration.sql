-- CreateTable
CREATE TABLE "TaskStatusConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "bg" TEXT NOT NULL DEFAULT '#C4C4C4',
    "text" TEXT NOT NULL DEFAULT '#FFFFFF',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskStatusConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TaskStatusConfig_tenantId_idx" ON "TaskStatusConfig"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskStatusConfig_tenantId_clientId_value_key" ON "TaskStatusConfig"("tenantId", "clientId", "value");

-- AddForeignKey
ALTER TABLE "TaskStatusConfig" ADD CONSTRAINT "TaskStatusConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskStatusConfig" ADD CONSTRAINT "TaskStatusConfig_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
