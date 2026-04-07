import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

// Returns all users that can be mentioned in comments — accessible to any authenticated user
export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const users = await ctx.db.user.findMany({
    where: { role: { not: "CLIENT" } },
    select: { id: true, name: true, email: true, avatar: true },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(users);
}

