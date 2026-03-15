import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getBufferProfiles } from "@/lib/buffer";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const integration = await prisma.bufferIntegration.findUnique({
    where: { userId: session.user.id! },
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
  const session = await auth();
  if (!session?.user) {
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

  const integration = await prisma.bufferIntegration.upsert({
    where: { userId: session.user.id! },
    update: {
      accessToken: body.accessToken,
      profileIds: JSON.stringify(profileIds),
    },
    create: {
      accessToken: body.accessToken,
      profileIds: JSON.stringify(profileIds),
      userId: session.user.id!,
    },
  });

  return NextResponse.json({ success: true, profiles });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.bufferIntegration.deleteMany({
    where: { userId: session.user.id! },
  });

  return NextResponse.json({ success: true });
}
