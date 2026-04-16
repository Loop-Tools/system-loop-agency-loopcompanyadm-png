import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { getFileMetadata, renameItem, moveItem, deleteItem } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

/** Roles allowed to delete / rename / move items in the Drive */
const MUTATING_ROLES = new Set(["ADMIN", "DIRECTOR", "COLLABORATOR", "COMERCIAL"]);

/** GET /api/drive/files/[fileId] — metadata */
export async function GET(_req: NextRequest, { params }: { params: { fileId: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const file = await getFileMetadata(ctx.organizationId, params.fileId);
    return NextResponse.json({ file });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive metadata error:", error);
    return NextResponse.json({ error: err.message || "Erro ao buscar arquivo" }, { status: 500 });
  }
}

/**
 * PATCH /api/drive/files/[fileId]
 * Body: { name?: string; parentId?: string }
 * Renames and/or moves the item. Restricted to non-CLIENT roles.
 */
export async function PATCH(req: NextRequest, { params }: { params: { fileId: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!MUTATING_ROLES.has(ctx.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const body = (await req.json()) as { name?: string; parentId?: string };
    let latest = null;
    if (body.name) latest = await renameItem(ctx.organizationId, params.fileId, body.name);
    if (body.parentId) latest = await moveItem(ctx.organizationId, params.fileId, body.parentId);

    if (!latest) {
      return NextResponse.json({ error: "Nada para atualizar" }, { status: 400 });
    }
    return NextResponse.json({ file: latest });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive patch error:", error);
    return NextResponse.json({ error: err.message || "Erro ao atualizar" }, { status: 500 });
  }
}

/**
 * DELETE /api/drive/files/[fileId]?permanent=1
 * Trashes (default) or permanently deletes. Restricted to non-CLIENT roles.
 */
export async function DELETE(req: NextRequest, { params }: { params: { fileId: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!MUTATING_ROLES.has(ctx.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const permanent = req.nextUrl.searchParams.get("permanent") === "1";
    await deleteItem(ctx.organizationId, params.fileId, permanent);
    return NextResponse.json({ success: true });
  } catch (error) {
    const err = error as Error & { code?: string };
    if (err.code === "DRIVE_NOT_CONNECTED") {
      return NextResponse.json({ error: "drive_not_connected" }, { status: 412 });
    }
    console.error("Drive delete error:", error);
    return NextResponse.json({ error: err.message || "Erro ao deletar" }, { status: 500 });
  }
}
