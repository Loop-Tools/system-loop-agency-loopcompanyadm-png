import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { secret } = await req.json();
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sk = process.env.STRIPE_SECRET_KEY;
  const starterMonthly = process.env.STRIPE_PRICE_STARTER_MONTHLY;

  const info: any = {
    hasKey: !!sk,
    keyPrefix: sk?.slice(0, 10),
    priceId: starterMonthly,
    hasPriceId: !!starterMonthly,
  };

  // Try a simple Stripe API call
  try {
    const res = await fetch("https://api.stripe.com/v1/prices/" + starterMonthly, {
      headers: { "Authorization": `Bearer ${sk}` },
    });
    const data = await res.json();
    info.priceCheck = { status: res.status, currency: data.currency, active: data.active, error: data.error?.message };
  } catch (e: any) {
    info.priceCheck = { error: e.message };
  }

  // Try creating a checkout session
  try {
    const params = new URLSearchParams({
      mode: "subscription",
      "payment_method_types[0]": "card",
      "line_items[0][price]": starterMonthly || "",
      "line_items[0][quantity]": "1",
      "subscription_data[trial_period_days]": "14",
      success_url: "https://www.looptools.io/dashboard?checkout=success",
      cancel_url: "https://www.looptools.io/dashboard?checkout=cancelled",
    });

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${sk}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    const data = await res.json();
    info.sessionCheck = { status: res.status, hasUrl: !!data.url, url: data.url?.slice(0, 60), error: data.error?.message };
  } catch (e: any) {
    info.sessionCheck = { error: e.message };
  }

  return NextResponse.json(info);
}
