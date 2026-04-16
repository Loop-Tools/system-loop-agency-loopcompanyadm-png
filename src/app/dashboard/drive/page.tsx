import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";
import DriveClient from "@/components/drive/DriveClient";

export const dynamic = "force-dynamic";

type DriveTenantInfo = {
  googleDriveRefreshToken: string | null;
  googleDriveAccountEmail: string | null;
  googleDriveConnectedAt: Date | null;
  googleDriveConnectedBy: string | null;
};

export default async function DrivePage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  let tenant: DriveTenantInfo | null = null;
  let migrationMissing = false;
  try {
    tenant = await prisma.tenant.findUnique({
      where: { id: ctx.organizationId },
      select: {
        googleDriveRefreshToken: true,
        googleDriveAccountEmail: true,
        googleDriveConnectedAt: true,
        googleDriveConnectedBy: true,
      },
    });
  } catch (err) {
    // Most likely cause: migration 20260409000000_add_google_drive_to_tenant
    // hasn't been applied to this database yet. Render a friendly message
    // instead of crashing the whole page.
    console.error("Drive page: failed to read tenant drive columns", err);
    migrationMissing = true;
  }

  if (migrationMissing) {
    return (
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Google Drive</h1>
        </div>
        <div className="max-w-2xl bg-amber-50 border border-amber-200 rounded-2xl p-6">
          <h2 className="font-semibold text-amber-900 mb-2">Migration pendente</h2>
          <p className="text-sm text-amber-800 mb-3">
            As colunas do Google Drive ainda não existem neste banco. Aplica a migration
            <code className="mx-1 px-1.5 py-0.5 bg-amber-100 rounded text-xs">20260409000000_add_google_drive_to_tenant</code>
            e recarrega esta página.
          </p>
          <pre className="text-xs bg-amber-100 rounded p-3 overflow-x-auto text-amber-900">
{`psql "$DATABASE_URL" -f prisma/migrations/20260409000000_add_google_drive_to_tenant/migration.sql

# ou, se usares o Prisma CLI:
npx prisma migrate deploy`}
          </pre>
        </div>
      </div>
    );
  }

  const connected = !!tenant?.googleDriveRefreshToken;
  let connectedByName: string | null = null;
  if (tenant?.googleDriveConnectedBy) {
    const u = await prisma.user.findUnique({
      where: { id: tenant.googleDriveConnectedBy },
      select: { name: true },
    });
    connectedByName = u?.name || null;
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Google Drive</h1>
        <p className="text-slate-500 mt-1">
          Gerencie pastas e arquivos diretamente do seu Google Drive
        </p>
      </div>

      <Suspense fallback={<div className="text-slate-400">Carregando…</div>}>
        <DriveClient
          role={ctx.role}
          initialStatus={{
            connected,
            accountEmail: tenant?.googleDriveAccountEmail || null,
            connectedAt: tenant?.googleDriveConnectedAt?.toISOString() || null,
            connectedByName,
          }}
        />
      </Suspense>
    </div>
  );
}
