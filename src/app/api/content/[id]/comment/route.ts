import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (!body.text?.trim()) {
    return NextResponse.json({ error: "Comment text required" }, { status: 400 });
  }

  const comment = await prisma.comment.create({
    data: {
      text: body.text,
      contentId: params.id,
      userId: session.user.id!,
    },
    include: {
      user: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(comment, { status: 201 });
}
