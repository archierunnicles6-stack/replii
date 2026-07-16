import { getStripe } from "@/lib/stripe";
import { resolveBillingOrigin } from "@/lib/billing-api-base";
import {
  normalizeBillingReturnUrl,
  safeBillingPageUrl,
} from "@/lib/billing-return-urls";
import {
  lifetimePriceDataLineItem,
  stripePriceIdForPlan,
  type StripeBillingInterval,
  type StripePlanId,
} from "@/lib/stripe-plans";
import { jsonWithCors, optionsResponse } from "@/lib/api-cors";
import { requireMatchingUser } from "@/lib/request-auth";
import { clientKey, rateLimit } from "@/lib/api-rate-limit";
import type Stripe from "stripe";

const PAID_PLANS = new Set<StripePlanId>(["pro", "lifetime"]);

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function POST(request: Request) {
  try {
    const limited = rateLimit(clientKey(request, "stripe-checkout"), 20, 60_000);
    if (!limited.ok) {
      return jsonWithCors(
        request,
        { error: "Too many requests" },
        {
          status: 429,
          headers: { "Retry-After": String(limited.retryAfterSec) },
        },
      );
    }

    const body = (await request.json()) as {
      plan?: string;
      interval?: string;
      userId?: string;
      email?: string;
      successUrl?: string;
      cancelUrl?: string;
    };

    const auth = await requireMatchingUser(request, body.userId);
    if (!auth.ok) {
      return jsonWithCors(request, { error: auth.error }, { status: auth.status });
    }

    const plan = body.plan as StripePlanId | undefined;
    if (!plan || !PAID_PLANS.has(plan)) {
      return jsonWithCors(request, { error: "Invalid plan" }, { status: 400 });
    }
    const interval: StripeBillingInterval =
      body.interval === "annual" ? "annual" : "monthly";
    const isLifetime = plan === "lifetime";

    const stripe = getStripe();
    if (!stripe) {
      return jsonWithCors(
        request,
        { error: "Stripe is not configured on the server" },
        { status: 503 },
      );
    }

    let lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];
    try {
      if (isLifetime) {
        const lifetimePriceId = stripePriceIdForPlan("lifetime");
        lineItems = lifetimePriceId
          ? [{ price: lifetimePriceId, quantity: 1 }]
          : [lifetimePriceDataLineItem()];
      } else {
        const priceId = stripePriceIdForPlan(plan, interval) ?? null;
        if (!priceId) {
          return jsonWithCors(
            request,
            { error: "Stripe is not configured on the server" },
            { status: 503 },
          );
        }
        lineItems = [{ price: priceId, quantity: 1 }];
      }
    } catch (err) {
      console.error("[stripe] price config error:", err);
      return jsonWithCors(
        request,
        { error: "Stripe is not configured on the server" },
        { status: 503 },
      );
    }

    const origin = resolveBillingOrigin(request);
    const userId = auth.user.id;
    const metadata = {
      userId,
      plan,
      ...(isLifetime ? {} : { interval }),
    };

    const session = await stripe.checkout.sessions.create({
      mode: isLifetime ? "payment" : "subscription",
      customer_email:
        body.email?.trim() || auth.user.email || undefined,
      line_items: lineItems,
      success_url: normalizeBillingReturnUrl(body.successUrl, origin, {
        plan,
        to: "dashboard",
      }),
      cancel_url: safeBillingPageUrl(body.cancelUrl, origin, "/billing/cancel"),
      client_reference_id: userId,
      metadata,
      ...(isLifetime
        ? {
            payment_intent_data: {
              metadata,
            },
          }
        : {
            subscription_data: {
              metadata,
            },
          }),
    });

    if (!session.url) {
      return jsonWithCors(
        request,
        { error: "Failed to create checkout session" },
        { status: 500 },
      );
    }

    return jsonWithCors(request, { url: session.url });
  } catch (err) {
    console.error("[stripe] checkout error:", err);
    return jsonWithCors(request, { error: "Checkout failed" }, { status: 500 });
  }
}
