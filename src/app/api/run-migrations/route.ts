import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdminLevel } from "@/lib/roles";

export async function GET() {
  const session = await auth();
  if (!session?.user || !isAdminLevel((session.user as any).role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results: string[] = [];
  const errors: string[] = [];

  const steps: { name: string; sql: string }[] = [
    {
      name: "Create ClientFolder table",
      sql: `CREATE TABLE IF NOT EXISTS "ClientFolder" (
        "id" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "color" TEXT NOT NULL DEFAULT '#579BFC',
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "ClientFolder_pkey" PRIMARY KEY ("id")
      )`,
    },
    {
      name: "Add folderId to User",
      sql: `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "folderId" TEXT`,
    },
    {
      name: "Add User->ClientFolder FK",
      sql: `DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name = 'User_folderId_fkey'
        ) THEN
          ALTER TABLE "User" ADD CONSTRAINT "User_folderId_fkey"
            FOREIGN KEY ("folderId") REFERENCES "ClientFolder"("id")
            ON DELETE SET NULL ON UPDATE CASCADE;
        END IF;
      END $$`,
    },
    {
      name: "Create TaskAssignee table",
      sql: `CREATE TABLE IF NOT EXISTS "TaskAssignee" (
        "id" TEXT NOT NULL,
        "taskId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        CONSTRAINT "TaskAssignee_pkey" PRIMARY KEY ("id")
      )`,
    },
    {
      name: "Create TaskAssignee unique index",
      sql: `CREATE UNIQUE INDEX IF NOT EXISTS "TaskAssignee_taskId_userId_key" ON "TaskAssignee"("taskId", "userId")`,
    },
    {
      name: "Add TaskAssignee->Task FK",
      sql: `DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name = 'TaskAssignee_taskId_fkey'
        ) THEN
          ALTER TABLE "TaskAssignee" ADD CONSTRAINT "TaskAssignee_taskId_fkey"
            FOREIGN KEY ("taskId") REFERENCES "Task"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
        END IF;
      END $$`,
    },
    {
      name: "Add TaskAssignee->User FK",
      sql: `DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name = 'TaskAssignee_userId_fkey'
        ) THEN
          ALTER TABLE "TaskAssignee" ADD CONSTRAINT "TaskAssignee_userId_fkey"
            FOREIGN KEY ("userId") REFERENCES "User"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
        END IF;
      END $$`,
    },
    {
      name: "Create TaskAutomation table",
      sql: `CREATE TABLE IF NOT EXISTS "TaskAutomation" (
        "id" TEXT NOT NULL,
        "clientId" TEXT NOT NULL,
        "name" TEXT NOT NULL DEFAULT '',
        "active" BOOLEAN NOT NULL DEFAULT true,
        "triggerType" TEXT NOT NULL,
        "triggerValue" TEXT NOT NULL,
        "actionType" TEXT NOT NULL,
        "actionValue" TEXT NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "TaskAutomation_pkey" PRIMARY KEY ("id")
      )`,
    },
  ];

  for (const step of steps) {
    try {
      await prisma.$executeRawUnsafe(step.sql);
      results.push(`✅ ${step.name}`);
    } catch (e: any) {
      errors.push(`❌ ${step.name}: ${e.message}`);
    }
  }

  return NextResponse.json({ results, errors, done: errors.length === 0 });
}
