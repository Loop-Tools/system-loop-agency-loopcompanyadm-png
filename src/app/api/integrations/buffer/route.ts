import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";
import { getBufferProfiles } from "@/lib/buffer";

export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const integration = await ctx.db.bufferIntegration.findUnique({
    where: { userId: ctx.userId },
  });

  if (!integration) {
    return NextResponse.json(null);
  }

  let profiles: any[] = [];
  try {
    profiles = await getBufferProfiles(integration.accessToken);
  } catch (e) {
    // Token might be invalid
  }

  return NextResponse.json({
    connected: true,
    profileIds: JSON.parse(integration.profileIds),
    profiles,
  });
}

export async function POST(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (!body.accessToken) {
    return NextResponse.json({ error: "Access token required" }, { status: 400 });
  }

  // Validate token by fetching profiles
  let profiles;
  try {
    profiles = await getBufferProfiles(body.accessToken);
  } catch (error) {
    return NextResponse.json({ error: "Token inválido" }, { status: 400 });
  }

  const profileIds = body.profileIds || profiles.map((p: any) => p.id);

  const integration = await ctx.db.bufferIntegration.upsert({
    where: { userId: ctx.userId },
    update: {
      accessToken: body.accessToken,
      profileIds: JSON.stringify(profileIds),
    },
    create: {
      accessToken: body.accessToken,
      profileIds: JSON.stringify(profileIds),
      userId: ctx.userId,
      organizationId: ctx.organizationId,
    },
  });

  return NextResponse.json({ success: true, profiles });
}

export async function DELETE() {
  const ctx = await getTenantContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ctx.db.bufferIntegration.deleteMany({
    where: { userId: ctx.userId },
  });

  return NextResponse.json({ success: true });
}
