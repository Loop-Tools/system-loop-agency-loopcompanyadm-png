import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasCrmAccess, isAdminLevel } from "@/lib/roles";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const role = (session?.user as any)?.role;
    if (!session?.user || !hasCrmAccess(role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const stage = searchParams.get("stage");
    const search = searchParams.get("search");

    const where: any = {};

    // COMERCIAL only sees own contacts
    if (!isAdminLevel(role)) {
      where.ownerId = session.user.id;
    }

    if (stage) where.stage = stage;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { company: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const contacts = await prisma.crmContact.findMany({
      where,
      include: {
        owner: { select: { id: true, name: true, avatar: true } },
        _count: { select: { interactions: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    });

    return NextResponse.json(contacts);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const role = (session?.user as any)?.role;
    if (!session?.user || !hasCrmAccess(role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const contact = await prisma.crmContact.create({
      data: {
        name: body.name,
        company: body.company || null,
        email: body.email || null,
        phone: body.phone || null,
        notes: body.notes || null,
        leadSource: body.leadSource || null,
        contractValue: body.contractValue || 0,
        paidTrafficInvestment: body.paidTrafficInvestment || 0,
        stage: body.stage || "LEAD",
        ownerId: body.ownerId || session.user.id!,
      },
      include: {
        owner: { select: { id: true, name: true, avatar: true } },
        _count: { select: { interactions: true } },
      },
    });

    return NextResponse.json(contact, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
