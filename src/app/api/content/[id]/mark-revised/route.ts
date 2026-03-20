import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyRevised } from "@/lib/notify";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const role = (session.user as any).role;
    if (role !== "ADMIN" && role !== "DIRECTOR" && role !== "COLLABORATOR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const content = await prisma.content.findUnique({
      where: { id: params.id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (!["REJECTED", "CLIENT_REJECTED", "ADMIN_REVIEW_REJECTED"].includes(content.status)) {
      return NextResponse.json({ error: "Content is not rejected" }, { status: 400 });
    }

    // Set back to PENDING so client can re-approve
    await prisma.content.update({
      where: { id: params.id },
      data: { status: "PENDING" },
    });

    await notifyRevised({
      contentId: content.id,
      contentTitle: content.title,
      client: content.user,
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
