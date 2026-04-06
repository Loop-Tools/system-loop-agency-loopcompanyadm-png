// List social posts for a content
import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

export async function GET(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const contentId = req.nextUrl.searchParams.get("contentId");
  if (!contentId) return NextResponse.json({ error: "contentId required" }, { status: 400 });

  try {
    const posts = await ctx.db.socialPost.findMany({
      where: { contentId },
      include: {
        socialAccount: {
          select: { platform: true, accountName: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(posts);
  } catch {
    // Table may not exist yet (pre-migration)
    return NextResponse.json([]);
  }
}
