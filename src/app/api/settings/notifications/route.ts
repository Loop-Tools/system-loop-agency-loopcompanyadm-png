import { NextRequest, NextResponse } from "next/server";
import { getTenantContext } from "@/lib/tenant";

const DEFAULT_PREFS = {
  approval: true,
  rejection: true,
  mention: true,
  reminder: true,
  taskApproval: true,
  emailNotifs: true,
};

// Notification preferences are stored client-side in localStorage
// These endpoints serve as a fallback / sync mechanism
export async function GET() {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(DEFAULT_PREFS);
}

export async function PUT(req: NextRequest) {
  const ctx = await getTenantContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const prefs = {
    approval: body.approval ?? true,
    rejection: body.rejection ?? true,
    mention: body.mention ?? true,
    reminder: body.reminder ?? true,
    taskApproval: body.taskApproval ?? true,
    emailNotifs: body.emailNotifs ?? true,
  };
  return NextResponse.json(prefs);
}
