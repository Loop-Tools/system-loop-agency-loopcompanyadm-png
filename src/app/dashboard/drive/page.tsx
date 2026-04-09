import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";
import DriveClient from "@/components/drive/DriveClient";

export const dynamic = "force-dynamic";

export default async function DrivePage() {
  const ctx = await getTenantContext();
  if (!ctx) redirect("/login");

  const tenant = await prisma.tenant.findUnique({
    where: { id: ctx.tenantId },
    select: {
      googleDriveRefreshToken: true,
      googleDriveAccountEmail: true,
      googleDriveConnectedAt: true,
      googleDriveConnectedBy: true,
    },
  });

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

      <DriveClient
        role={ctx.role}
        initialStatus={{
          connected,
          accountEmail: tenant?.googleDriveAccountEmail || null,
          connectedAt: tenant?.googleDriveConnectedAt?.toISOString() || null,
          connectedByName,
        }}
      />
    </div>
  );
}
