import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasCrmAccess } from "@/lib/roles";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || !hasCrmAccess((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const interaction = await prisma.crmInteraction.create({
      data: {
        contactId: params.id,
        userId: session.user.id!,
        type: body.type || "NOTE",
        summary: body.summary,
        details: body.details || null,
      },
      include: { user: { select: { id: true, name: true, avatar: true } } },
    });

    return NextResponse.json(interaction, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
