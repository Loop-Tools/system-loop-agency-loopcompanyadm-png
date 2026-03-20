import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { scheduleBufferPost } from "@/lib/buffer";
import { notifyRejection } from "@/lib/notify";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const content = await prisma.content.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        collaborator: { select: { id: true, name: true } },
        comments: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const role = (session.user as any).role;
    const isInternal = role === "ADMIN" || role === "DIRECTOR" || role === "COLLABORATOR";
    if (!isInternal && content.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // FIX 6: Collaborator can only read their assigned content
    if (role === "COLLABORATOR" && content.collaboratorId !== session.user.id) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    return NextResponse.json(content);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const role = (session.user as any).role as string;
    const isAdmin = role === "ADMIN" || role === "DIRECTOR";
    const isCollaborator = role === "COLLABORATOR";
    const isInternal = isAdmin || isCollaborator;

    const content = await prisma.content.findUnique({
      where: { id: params.id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const isOwner = content.userId === session.user.id;
    if (!isInternal && !isOwner) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // Track caption changes
    let captionFields: any = {};
    if (body.caption !== undefined && body.caption !== content.caption) {
      captionFields = {
        captionEditedById: session.user.id,
        captionEditedAt: new Date(),
        captionEditedRole: role,
      };
    }

    // Schedule on Buffer if approving
    let bufferId = content.bufferId;
    let newStatus = body.status || content.status;

    if (body.status === "APPROVED" && content.scheduledAt) {
      try {
        const integration = await prisma.bufferIntegration.findUnique({
          where: { userId: content.userId },
        });
        if (integration?.accessToken) {
          const profileIds = JSON.parse(integration.profileIds);
          if (profileIds.length > 0) {
            const captionText = body.caption ?? content.caption ?? content.title;
            const result = await scheduleBufferPost(integration.accessToken, {
              profile_ids: profileIds,
              text: captionText,
              scheduled_at: content.scheduledAt.toISOString(),
              media: content.mediaUrl ? { photo: content.mediaUrl } : undefined,
            });
            bufferId = result.id;
            newStatus = "SCHEDULED";
          }
        }
      } catch (error) {
        console.error("Buffer scheduling error:", error);
      }
    }

    // FIX 9: Notify on rejection — awaited (not fire-and-forget)
    if (body.status === "REJECTED") {
      try {
        const admins = await prisma.user.findMany({
          where: { role: "ADMIN" },
          select: { id: true, email: true },
        });
        const recipients = [...admins];
        if (content.collaboratorId) {
          const collab = await prisma.user.findUnique({
            where: { id: content.collaboratorId },
            select: { id: true, email: true },
          });
          if (collab) recipients.push(collab);
        }
        await notifyRejection({
          contentId: content.id,
          contentTitle: content.title,
          clientName: content.user.name,
          rejectReason: body.rejectReason || "Motivo não informado",
          recipients,
        });
      } catch (err) {
        console.error("Rejection notify error:", err);
      }
    }

    const updated = await prisma.content.update({
      where: { id: params.id },
      data: {
        ...(isInternal && {
          title: body.title ?? content.title,
          pillar: body.pillar,
          type: body.type,
          networks: body.networks,
          brief: body.brief,
          notes: body.notes,
          mediaUrl: body.mediaUrl,
          mediaFiles: body.mediaFiles ?? content.mediaFiles,
          scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : content.scheduledAt,
          date: body.date ? new Date(body.date) : content.date,
          collaboratorId: body.collaboratorId,
        }),
        caption: body.caption ?? content.caption,
        ...captionFields,
        status: newStatus,
        bufferId,
      },
      include: {
        collaborator: { select: { id: true, name: true } },
        comments: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "asc" },
        },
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
    const roleD = (session?.user as any)?.role;
    if (!session?.user || (roleD !== "ADMIN" && roleD !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await prisma.content.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
