// Stripe Webhook handler — processes subscription lifecycle events
import { NextRequest, NextResponse } from "next/server";
import { getStripe, getPlanFromPriceId, PLAN_CONFIG } from "@/lib/stripe";
import { prisma } from "@/lib/db";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e: any) {
    console.error("Webhook signature verification failed:", e.message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      // Checkout completed — trial started
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const organizationId = session.metadata?.organizationId;
        const plan = session.metadata?.plan;
        if (!organizationId || !plan) break;

        await prisma.tenant.update({
          where: { id: organizationId },
          data: {
            stripeSubscriptionId: session.subscription as string,
            plan,
            // Trial: don't update limits yet — wait for subscription active
          },
        });
        break;
      }

      // Subscription activated (after trial or first payment)
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const organizationId = subscription.metadata?.organizationId;
        if (!organizationId) break;

        const firstItem = subscription.items.data[0];
        const priceId = firstItem?.price.id;
        const planInfo = priceId ? getPlanFromPriceId(priceId) : null;

        if (subscription.status === "active" || subscription.status === "trialing") {
          const planConfig = planInfo ? PLAN_CONFIG[planInfo.plan] : null;
          const periodEnd = firstItem?.current_period_end;
          await prisma.tenant.update({
            where: { id: organizationId },
            data: {
              plan: planInfo?.plan || subscription.metadata?.plan || "STARTER",
              planExpiresAt: periodEnd
                ? new Date(periodEnd * 1000)
                : null,
              ...(planConfig && {
                maxUsers: planConfig.maxUsers,
                maxContents: planConfig.maxContents,
                maxStorageMb: planConfig.maxStorageMb,
              }),
            },
          });
        }

        // Subscription cancelled or past due
        if (subscription.status === "canceled" || subscription.status === "unpaid") {
          await prisma.tenant.update({
            where: { id: organizationId },
            data: {
              plan: "TRIAL",
              stripeSubscriptionId: null,
              maxUsers: 3,
              maxContents: 20,
              maxStorageMb: 100,
            },
          });
        }
        break;
      }

      // Subscription deleted
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const organizationId = subscription.metadata?.organizationId;
        if (!organizationId) break;

        await prisma.tenant.update({
          where: { id: organizationId },
          data: {
            plan: "TRIAL",
            stripeSubscriptionId: null,
            planExpiresAt: null,
            maxUsers: 3,
            maxContents: 20,
            maxStorageMb: 100,
          },
        });
        break;
      }

      // Invoice payment failed
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
        if (!customerId) break;

        const tenant = await prisma.tenant.findFirst({
          where: { stripeCustomerId: customerId },
        });
        if (tenant) {
          console.warn(`Payment failed for tenant ${tenant.id} (${tenant.name})`);
        }
        break;
      }
    }
  } catch (e) {
    console.error("Webhook handler error:", e);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
