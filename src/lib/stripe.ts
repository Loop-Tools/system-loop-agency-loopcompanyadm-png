import Stripe from "stripe";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2026-03-25.dahlia",
      timeout: 30000,
      maxNetworkRetries: 3,
    });
  }
  return _stripe;
}

// Keep backward compat — but use getStripe() directly in new code
export const stripe = { get instance() { return getStripe(); } };

export const PLAN_CONFIG = {
  STARTER: { name: "Starter", maxClients: 3, maxUsers: 50, maxContents: 100, maxStorageMb: 500 },
  AGENCIA: { name: "Agência", maxClients: 10, maxUsers: 100, maxContents: 500, maxStorageMb: 2000 },
  SCALE: { name: "Scale", maxClients: 9999, maxUsers: 9999, maxContents: 9999, maxStorageMb: 10000 },
} as const;

export type PlanKey = keyof typeof PLAN_CONFIG;
export type BillingInterval = "monthly" | "annual";

export function getPriceId(plan: PlanKey, interval: BillingInterval): string {
  const prices: Record<string, Record<string, string>> = {
    STARTER: { monthly: process.env.STRIPE_PRICE_STARTER_MONTHLY!, annual: process.env.STRIPE_PRICE_STARTER_ANNUAL! },
    AGENCIA: { monthly: process.env.STRIPE_PRICE_AGENCIA_MONTHLY!, annual: process.env.STRIPE_PRICE_AGENCIA_ANNUAL! },
    SCALE: { monthly: process.env.STRIPE_PRICE_SCALE_MONTHLY!, annual: process.env.STRIPE_PRICE_SCALE_ANNUAL! },
  };
  return prices[plan]?.[interval] || "";
}

export function getPlanFromPriceId(priceId: string): { plan: PlanKey; interval: BillingInterval } | null {
  const prices = [
    { plan: "STARTER" as PlanKey, monthly: process.env.STRIPE_PRICE_STARTER_MONTHLY, annual: process.env.STRIPE_PRICE_STARTER_ANNUAL },
    { plan: "AGENCIA" as PlanKey, monthly: process.env.STRIPE_PRICE_AGENCIA_MONTHLY, annual: process.env.STRIPE_PRICE_AGENCIA_ANNUAL },
    { plan: "SCALE" as PlanKey, monthly: process.env.STRIPE_PRICE_SCALE_MONTHLY, annual: process.env.STRIPE_PRICE_SCALE_ANNUAL },
  ];
  for (const p of prices) {
    if (p.monthly === priceId) return { plan: p.plan, interval: "monthly" };
    if (p.annual === priceId) return { plan: p.plan, interval: "annual" };
  }
  return null;
}
