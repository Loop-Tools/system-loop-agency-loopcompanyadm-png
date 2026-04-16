import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function GET() {
  try {
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tasks = await ctx.db.task.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: "desc" },
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        deletedAt: true,
        deletedById: true,
        client: { select: { id: true, name: true } },
        collaborator: { select: { id: true, name: true } },
        group: { select: { id: true, name: true, color: true } },
      },
    });

    // Resolve deletedBy names in a single batched query
    const userIds = Array.from(new Set(tasks.map((t) => t.deletedById).filter((v): v is string => Boolean(v))));
    const users = userIds.length > 0
      ? await ctx.db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    return NextResponse.json(
      tasks.map((t) => ({ ...t, deletedByName: t.deletedById ? userMap.get(t.deletedById) ?? null : null })),
    );
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
