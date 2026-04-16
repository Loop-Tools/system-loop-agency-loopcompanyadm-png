import { NextRequest, NextResponse } from "next/server";
import { getPriceId, type PlanKey, type BillingInterval } from "@/lib/stripe";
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
      return NextResponse.json({ error: "Plano inválido — priceId não encontrado" }, { status: 400 });
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json({ error: "STRIPE_SECRET_KEY não configurada" }, { status: 500 });
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: ctx.organizationId } });
    if (!tenant) {
      return NextResponse.json({ error: "Tenant não encontrado" }, { status: 404 });
    }

    const appUrl = process.env.NEXTAUTH_URL || "https://www.looptools.io";

    // Step 1: Get or create Stripe customer
    let customerId = tenant.stripeCustomerId;
    if (!customerId) {
      const custRes = await fetch("https://api.stripe.com/v1/customers", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          email: ctx.session.user.email!,
          name: tenant.name,
          "metadata[organizationId]": tenant.id,
        }).toString(),
      });
      const custData = await custRes.json();
      if (!custRes.ok) {
        return NextResponse.json({ error: custData?.error?.message || "Erro ao criar cliente Stripe" }, { status: 500 });
      }
      customerId = custData.id;
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { stripeCustomerId: customerId },
      });
    }

    // Step 2: Create checkout session
    const params = new URLSearchParams({
      customer: customerId as string,
      mode: "subscription",
      "payment_method_types[0]": "card",
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": "1",
      "subscription_data[trial_period_days]": "14",
      "subscription_data[metadata][organizationId]": tenant.id,
      "subscription_data[metadata][plan]": plan,
      "subscription_data[metadata][interval]": interval,
      success_url: `${appUrl}/dashboard?checkout=success`,
      cancel_url: `${appUrl}/dashboard?checkout=cancelled`,
    });

    const sessionRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const sessionData = await sessionRes.json();

    if (!sessionRes.ok) {
      return NextResponse.json({ error: sessionData?.error?.message || "Erro Stripe" }, { status: 500 });
    }

    if (!sessionData.url) {
      return NextResponse.json({ error: "Stripe não retornou URL de checkout" }, { status: 500 });
    }

    return NextResponse.json({ url: sessionData.url });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Erro interno" }, { status: 500 });
  }
}
