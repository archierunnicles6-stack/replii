export type BillingInterval = "monthly" | "annual";

export interface PaidPlanPricing {
  monthly: number;
  /** Total billed once per year on annual plans. */
  annualYearly: number;
}

export interface LifetimePlanPricing {
  /** One-time price in GBP. */
  current: number;
  /** Struck-through “was” price in GBP. */
  original: number;
  currency: "gbp";
}

export const PAID_PLAN_PRICING: Record<"pro", PaidPlanPricing> = {
  pro: { monthly: 20, annualYearly: 167.88 },
};

/** Lifetime deal — one-time GBP payment for Pro-equivalent access forever. */
export const LIFETIME_PLAN_PRICING: LifetimePlanPricing = {
  current: 799,
  original: 1598,
  currency: "gbp",
};

export const ANNUAL_DISCOUNT_PERCENT = Math.round(
  (1 - PAID_PLAN_PRICING.pro.annualYearly / (PAID_PLAN_PRICING.pro.monthly * 12)) * 100,
);

export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2).replace(/\.00$/, "")}`;
}

export function formatGbpPrice(amount: number): string {
  const formatted = amount.toLocaleString("en-GB", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `£${formatted}`;
}

export function priceForInterval(
  plan: "pro",
  interval: BillingInterval,
): { current: string; original?: string } {
  const pricing = PAID_PLAN_PRICING[plan];
  if (interval === "annual") {
    return {
      current: formatPrice(pricing.annualYearly / 12),
      original: formatPrice(pricing.monthly),
    };
  }
  return { current: formatPrice(pricing.monthly) };
}

export function lifetimePriceDisplay(): { current: string; original: string } {
  return {
    current: formatGbpPrice(LIFETIME_PLAN_PRICING.current),
    original: formatGbpPrice(LIFETIME_PLAN_PRICING.original),
  };
}

/** Shared paid-plan perk (Pro + Lifetime). */
export const PAID_SUPPORT_PERK = "24/7 support";

export const PRO_FEATURES = [
  "Unlimited AI responses",
  "Unlimited access to latest AI models",
  PAID_SUPPORT_PERK,
  "Undetectable on screen share",
] as const;

/** Lifetime extras (shown under “Everything in Pro, plus…”). */
export const LIFETIME_FEATURES = [
  "Pay once — no renewals",
  "Lifetime product updates",
  PAID_SUPPORT_PERK,
] as const;
