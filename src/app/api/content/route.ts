import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  let where: any = {};

  const roleC = (session.user as any).role;
  if (roleC === "ADMIN" || roleC === "DIRECTOR") {
    if (userId) where.userId = userId;
  } else {
    where.userId = session.user.id;
  }

  const contents = await prisma.content.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
      comments: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { date: "asc" },
  });

  return NextResponse.json(contents);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const rolePost = (session?.user as any)?.role;
  if (!session?.user || (rolePost !== "ADMIN" && rolePost !== "DIRECTOR")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  const content = await prisma.content.create({
    data: {
      lc: body.lc,
      date: new Date(body.date),
      title: body.title,
      pillar: body.pillar,
      type: body.type,
      networks: body.networks || "Instagram",
      brief: body.brief,
      notes: body.notes,
      mediaUrl: body.mediaUrl,
      mediaFiles: body.mediaFiles || "[]",
      caption: body.caption,
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
      userId: body.userId,
      collaboratorId: body.collaboratorId || null,
    },
  });

  return NextResponse.json(content, { status: 201 });
}
