import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { createFolder } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

/** Roles allowed to create folders (not CLIENT) */
const MUTATING_ROLES = new Set(["ADMIN", "DIRECTOR", "COLLABORATOR", "COMERCIAL"]);

/**
 * POST /api/drive/folders
 * Body: { name: string; parentId?: string }
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!MUTATING_ROLES.has(ctx.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { name, parentId } = (await req.json()) as { name?: string; parentId?: string };
    if (!name?.trim()) {
      return NextResponse.json({ error: "Nome da pasta é obrigatório" }, { status: 400 });
    }

    const folder = await createFolder(ctx.organizationId, name.trim(), parentId);
    return NextResponse.json({ folder });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive create folder error:", error);
    return NextResponse.json({ error: err.message || "Erro ao criar pasta" }, { status: 500 });
  }
}
