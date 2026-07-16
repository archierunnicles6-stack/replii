import {
  stripeLifetimePriceId,
  stripeProAnnualPriceId,
  stripeProMonthlyPriceId,
} from "@/lib/stripe-ids";
import { LIFETIME_PLAN_PRICING } from "@/lib/pricing";

export type StripePlanId = "pro" | "lifetime";
export type StripeBillingInterval = "monthly" | "annual";

const PRO_PRICE_IDS = (): string[] =>
  [stripeProMonthlyPriceId(), stripeProAnnualPriceId()].filter(Boolean);

const LIFETIME_PRICE_IDS = (): string[] =>
  [stripeLifetimePriceId()].filter(Boolean);

export function stripePriceIdForPlan(
  plan: StripePlanId,
  interval: StripeBillingInterval = "monthly",
): string | undefined {
  if (plan === "lifetime") {
    return stripeLifetimePriceId() || undefined;
  }
  const map: Record<"pro", Record<StripeBillingInterval, string>> = {
    pro: {
      monthly: stripeProMonthlyPriceId(),
      annual: stripeProAnnualPriceId(),
    },
  };
  return map[plan][interval] || undefined;
}

/** Lifetime Checkout line item when no pre-created Stripe price ID is set. */
export function lifetimePriceDataLineItem(): {
  price_data: {
    currency: "gbp";
    unit_amount: number;
    product_data: { name: string; description: string };
  };
  quantity: number;
} {
  return {
    price_data: {
      currency: LIFETIME_PLAN_PRICING.currency,
      unit_amount: Math.round(LIFETIME_PLAN_PRICING.current * 100),
      product_data: {
        name: "Replii Lifetime",
        description: "One-time payment for lifetime Pro access",
      },
    },
    quantity: 1,
  };
}

export function planFromStripePriceId(priceId: string): StripePlanId | "free" {
  if (LIFETIME_PRICE_IDS().includes(priceId)) return "lifetime";
  if (PRO_PRICE_IDS().includes(priceId)) return "pro";
  return "free";
}

export function isLifetimePlan(plan: string | null | undefined): boolean {
  return plan === "lifetime";
}
