import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasCrmAccess } from "@/lib/roles";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || !hasCrmAccess((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contact = await prisma.crmContact.findUnique({
      where: { id: params.id },
      include: {
        owner: { select: { id: true, name: true, avatar: true } },
        convertedUser: { select: { id: true, name: true, email: true } },
        interactions: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json(contact);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || !hasCrmAccess((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const data: any = {};

    if (body.name !== undefined) data.name = body.name;
    if (body.company !== undefined) data.company = body.company || null;
    if (body.email !== undefined) data.email = body.email || null;
    if (body.phone !== undefined) data.phone = body.phone || null;
    if (body.notes !== undefined) data.notes = body.notes || null;
    if (body.leadSource !== undefined) data.leadSource = body.leadSource || null;
    if (body.contractValue !== undefined) data.contractValue = body.contractValue;
    if (body.paidTrafficInvestment !== undefined) data.paidTrafficInvestment = body.paidTrafficInvestment;
    if (body.sortOrder !== undefined) data.sortOrder = body.sortOrder;
    if (body.ownerId !== undefined) data.ownerId = body.ownerId;

    if (body.stage !== undefined) {
      data.stage = body.stage;
      if (body.stage === "FECHADO_GANHO") data.wonAt = new Date();
      if (body.stage === "FECHADO_PERDIDO") data.lostReason = body.lostReason || null;
    }

    const updated = await prisma.crmContact.update({
      where: { id: params.id },
      data,
      include: {
        owner: { select: { id: true, name: true, avatar: true } },
        _count: { select: { interactions: true } },
      },
    });

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user || !hasCrmAccess((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await prisma.crmContact.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
