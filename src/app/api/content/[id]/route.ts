import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { scheduleBufferPost } from "@/lib/buffer";
import { notifyRejection } from "@/lib/notify";
import { emitSSE } from "@/lib/sse";
import { getProvider, type Platform } from "@/lib/social";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const content = await ctx.db.content.findUnique({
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

    const isInternal = ctx.role === "ADMIN" || ctx.role === "DIRECTOR" || ctx.role === "COLLABORATOR";
    if (!isInternal && content.userId !== ctx.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // FIX 6: Collaborator can only read their assigned content
    if (ctx.role === "COLLABORATOR" && content.collaboratorId !== ctx.userId) {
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
    const ctx = await getTenantContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const isAdmin = ctx.role === "ADMIN" || ctx.role === "DIRECTOR";
    const isCollaborator = ctx.role === "COLLABORATOR";
    const isInternal = isAdmin || isCollaborator;

    const content = await ctx.db.content.findUnique({
      where: { id: params.id },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!content) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const isOwner = content.userId === ctx.userId;
    if (!isInternal && !isOwner) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // Track caption changes
    let captionFields: any = {};
    if (body.caption !== undefined && body.caption !== content.caption) {
      captionFields = {
        captionEditedById: ctx.userId,
        captionEditedAt: new Date(),
        captionEditedRole: ctx.role,
      };
    }

    // Schedule on Buffer if approving (legacy)
    let bufferId = content.bufferId;
    let newStatus = body.status || content.status;

    if (body.status === "APPROVED" && content.scheduledAt) {
      try {
        const integration = await ctx.db.bufferIntegration.findUnique({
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

      // Publish to connected social accounts
      try {
        const socialAccounts = await ctx.db.socialAccount.findMany({
          where: { clientId: content.userId, active: true },
        });
        if (socialAccounts.length > 0) {
          const captionText = body.caption ?? content.caption ?? content.title;
          let mediaUrls: string[] = [];
          try {
            const files = JSON.parse(content.mediaFiles || "[]");
            mediaUrls = files.map((f: any) => f.url || f).filter(Boolean);
          } catch {}
          if (content.mediaUrl && mediaUrls.length === 0) mediaUrls = [content.mediaUrl];

          for (const account of socialAccounts) {
            try {
              const provider = getProvider(account.platform as Platform);
              const isVideo = mediaUrls.some(u => /\.(mp4|mov|avi|webm)$/i.test(u));
              const isCarousel = mediaUrls.length > 1 && !isVideo;
              const mediaType = isVideo ? "REEL" as const : (isCarousel ? "CAROUSEL" as const : "IMAGE" as const);

              const result = await provider.publish({
                accessToken: account.accessToken,
                platformPageId: account.platformPageId || undefined,
                caption: captionText,
                mediaUrls,
                mediaType,
                scheduledAt: content.scheduledAt || undefined,
              });

              await ctx.db.socialPost.create({
                data: {
                  organizationId: ctx.organizationId,
                  contentId: params.id,
                  socialAccountId: account.id,
                  platformPostId: result.platformPostId,
                  status: result.scheduledAt ? "SCHEDULED" : "PUBLISHED",
                  publishedAt: result.publishedAt || null,
                  scheduledAt: result.scheduledAt || null,
                },
              });
              newStatus = "SCHEDULED";
            } catch (err) {
              console.error(`Social publish error (${account.platform}):`, err);
              await ctx.db.socialPost.create({
                data: {
                  organizationId: ctx.organizationId,
                  contentId: params.id,
                  socialAccountId: account.id,
                  status: "FAILED",
                  errorMessage: (err as Error).message,
                },
              });
            }
          }
        }
      } catch (error) {
        console.error("Social publish error:", error);
      }
    }

    // FIX 9: Notify on rejection — awaited (not fire-and-forget)
    if (body.status === "REJECTED") {
      try {
        const admins = await ctx.db.user.findMany({
          where: { role: "ADMIN" },
          select: { id: true, email: true },
        });
        const recipients = [...admins];
        if (content.collaboratorId) {
          const collab = await ctx.db.user.findUnique({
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
          organizationId: ctx.organizationId,
        });
      } catch (err) {
        console.error("Rejection notify error:", err);
      }
    }

    const updated = await ctx.db.content.update({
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

    emitSSE(ctx.organizationId, "content-updated", { contentId: params.id, status: updated.status });

    return NextResponse.json(updated);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "DIRECTOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await ctx.db.content.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
