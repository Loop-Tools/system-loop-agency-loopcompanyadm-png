import Stripe from "stripe";

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-03-25.dahlia",
  });
}

// Lazy initialization — only throws when actually used
export const stripe = new Proxy({} as Stripe, {
  get(_, prop) {
    return (getStripe() as any)[prop];
  },
});

// Price IDs — create these in Stripe Dashboard and add to .env
export const PLANS = {
  STARTER: {
    monthly: process.env.STRIPE_PRICE_STARTER_MONTHLY!,
    annual: process.env.STRIPE_PRICE_STARTER_ANNUAL!,
    name: "Starter",
    maxClients: 3,
    maxUsers: 50,
    maxContents: 100,
    maxStorageMb: 500,
  },
  AGENCIA: {
    monthly: process.env.STRIPE_PRICE_AGENCIA_MONTHLY!,
    annual: process.env.STRIPE_PRICE_AGENCIA_ANNUAL!,
    name: "Agência",
    maxClients: 10,
    maxUsers: 100,
    maxContents: 500,
    maxStorageMb: 2000,
  },
  SCALE: {
    monthly: process.env.STRIPE_PRICE_SCALE_MONTHLY!,
    annual: process.env.STRIPE_PRICE_SCALE_ANNUAL!,
    name: "Scale",
    maxClients: 9999,
    maxUsers: 9999,
    maxContents: 9999,
    maxStorageMb: 10000,
  },
} as const;

export type PlanKey = keyof typeof PLANS;
export type BillingInterval = "monthly" | "annual";

export function getPriceId(plan: PlanKey, interval: BillingInterval): string {
  return PLANS[plan][interval];
}

export function getPlanFromPriceId(priceId: string): { plan: PlanKey; interval: BillingInterval } | null {
  for (const [key, config] of Object.entries(PLANS)) {
    if (config.monthly === priceId) return { plan: key as PlanKey, interval: "monthly" };
    if (config.annual === priceId) return { plan: key as PlanKey, interval: "annual" };
  }
  return null;
}
