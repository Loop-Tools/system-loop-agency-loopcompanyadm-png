// Creates a Stripe Customer Portal session for managing subscriptions
import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || ctx.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: ctx.organizationId } });
    if (!tenant?.stripeCustomerId) {
      return NextResponse.json({ error: "Nenhuma assinatura encontrada" }, { status: 400 });
    }

    const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

    const session = await getStripe().billingPortal.sessions.create({
      customer: tenant.stripeCustomerId,
      return_url: `${appUrl}/dashboard`,
    });

    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("Stripe portal error:", e);
    return NextResponse.json({ error: "Erro ao abrir portal" }, { status: 500 });
  }
}
