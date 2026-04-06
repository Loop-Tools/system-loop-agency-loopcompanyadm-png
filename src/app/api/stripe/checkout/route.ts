// Creates a Stripe Checkout Session with 14-day trial — uses REST API directly
import { NextRequest, NextResponse } from "next/server";
import { getPriceId, type PlanKey, type BillingInterval } from "@/lib/stripe";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/db";

async function stripePost(endpoint: string, params: Record<string, string>) {
  const res = await fetch(`https://api.stripe.com/v1/${endpoint}`, {
    method: "POST",
    cache: "no-store",
    headers: {
      "Authorization": `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params).toString(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || "Stripe error");
  return data;
}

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

    // Reuse or create Stripe customer
    let customerId = tenant.stripeCustomerId;
    if (!customerId) {
      const customer = await stripePost("customers", {
        email: ctx.session.user.email!,
        name: tenant.name,
        "metadata[tenantId]": tenant.id,
      });
      customerId = customer.id;
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const appUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

    const session = await stripePost("checkout/sessions", {
      customer: customerId as string,
      mode: "subscription",
      "payment_method_types[0]": "card",
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": "1",
      "subscription_data[trial_period_days]": "14",
      "subscription_data[metadata][tenantId]": tenant.id,
      "subscription_data[metadata][plan]": plan,
      "subscription_data[metadata][interval]": interval,
      success_url: `${appUrl}/dashboard?checkout=success`,
      cancel_url: `${appUrl}/dashboard?checkout=cancelled`,
      "metadata[tenantId]": tenant.id,
      "metadata[plan]": plan,
      "metadata[interval]": interval,
    });

    if (!session.url) {
      return NextResponse.json({ error: "Stripe não retornou URL", debug: { id: session.id, url: session.url } }, { status: 500 });
    }

    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error("Stripe checkout error:", e);
    return NextResponse.json({ error: e.message || "Erro ao criar sessão de pagamento" }, { status: 500 });
  }
}
