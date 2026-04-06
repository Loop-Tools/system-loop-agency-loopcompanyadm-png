// Creates a Stripe Checkout Session with 14-day trial
import { NextRequest, NextResponse } from "next/server";
import { getStripe, getPriceId, type PlanKey, type BillingInterval } from "@/lib/stripe";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const ctx = await getTenantContext();
    if (!ctx || ctx.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { plan, interval } = await req.json() as { plan: PlanKey; interval: BillingInterval };
    if (!plan || !interval) {
      return NextResponse.json({ error: "plan e interval são obrigatórios" }, { status: 400 });
    }

    const priceId = getPriceId(plan, interval);
    if (!priceId) {
      return NextResponse.json({ error: "Plano inválido" }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: ctx.tenantId } });
    if (!tenant) {
      return NextResponse.json({ error: "Tenant não encontrado" }, { status: 404 });
    }

    const stripe = getStripe();

    // Reuse or create Stripe customer
    let customerId = tenant.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: ctx.session.user.email!,
        name: tenant.name,
        metadata: { tenantId: tenant.id },
      });
      customerId = customer.id;
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        trial_period_days: 14,
        metadata: { tenantId: tenant.id, plan, interval },
      },
      success_url: `${appUrl}/dashboard?checkout=success`,
      cancel_url: `${appUrl}/dashboard?checkout=cancelled`,
      metadata: { tenantId: tenant.id, plan, interval },
    });

    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error("Stripe checkout error:", e);
    return NextResponse.json({ error: e.message || "Erro ao criar sessão de pagamento" }, { status: 500 });
  }
}
