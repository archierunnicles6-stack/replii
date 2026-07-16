import type { Plan } from "../store/types";

/** Public pricing tiers — single source of truth for paywall & settings. */
export type PricingTierId = "free" | "pro" | "lifetime";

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

export const STARTER_FEATURES = [
  "30 minutes of live overlay",
  "Unlimited real-time meeting notetaking",
  "Customize instructions & upload files",
  "Ask AI about all your past meetings",
] as const;

/** Shared paid-plan perk (Pro + Lifetime). */
export const PAID_SUPPORT_PERK = "24/7 support";

export const PRO_FEATURES = [
  "Unlimited AI responses",
  "Unlimited access to latest AI models",
  PAID_SUPPORT_PERK,
  "Undetectable on screen share",
] as const;

export type ProFeatureIcon = "infinity" | "check";

/** Pro plan card — icon mapping for the highlighted billing card. */
export const PRO_CARD_FEATURES: { icon: ProFeatureIcon; label: string }[] = [
  { icon: "infinity", label: "Unlimited AI responses" },
  { icon: "check", label: "Unlimited access to latest AI models" },
  { icon: "check", label: PAID_SUPPORT_PERK },
  { icon: "check", label: "Undetectable on screen share" },
];

/** Lifetime extras (shown under “Everything in Pro, plus…”). */
export const LIFETIME_FEATURES = [
  "Pay once — no renewals",
  "Lifetime product updates",
  PAID_SUPPORT_PERK,
] as const;

export const LIFETIME_CARD_FEATURES: { icon: ProFeatureIcon; label: string }[] = [
  { icon: "check", label: "Everything in Pro" },
  { icon: "check", label: "Pay once — no renewals" },
  { icon: "check", label: "Lifetime product updates" },
  { icon: "check", label: PAID_SUPPORT_PERK },
];

export interface PricingTier {
  id: PricingTierId;
  name: string;
  priceLabel: string;
  priceSuffix?: string;
  tagline: string;
  cta: string;
  features: string[];
  includesLabel?: string;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Starter",
    priceLabel: "Free",
    tagline: "All essential features.",
    cta: "Continue free",
    features: [...STARTER_FEATURES],
  },
  {
    id: "pro",
    name: "Pro",
    priceLabel: "$20",
    priceSuffix: "/ month",
    tagline: "Unlimited access.",
    cta: "Subscribe",
    includesLabel: "Everything in Starter, plus...",
    features: [...PRO_FEATURES],
  },
  {
    id: "lifetime",
    name: "Lifetime",
    priceLabel: formatGbpPrice(LIFETIME_PLAN_PRICING.current),
    tagline: "Pay once. Own it forever.",
    cta: "Get Lifetime",
    includesLabel: "Everything in Pro, plus...",
    features: [...LIFETIME_FEATURES],
  },
];

const PLAN_RANK: Record<Plan, number> = {
  free: 0,
  solo: 1,
  pro: 2,
  undetectable: 2,
  lifetime: 3,
};

export function planRank(plan: Plan): number {
  return PLAN_RANK[plan] ?? 0;
}

export function normalizeDisplayPlan(plan: Plan): PricingTierId {
  if (plan === "lifetime") return "lifetime";
  if (plan === "pro" || plan === "solo" || plan === "undetectable") return "pro";
  return "free";
}

export function displayPlanLabel(plan: Plan): string {
  const tier = PRICING_TIERS.find((t) => t.id === normalizeDisplayPlan(plan));
  return tier?.name ?? "Starter";
}

export function canUpgradeTo(target: PricingTierId, current: Plan): boolean {
  if (target === "free") return false;
  const targetPlan: Plan = pricingTierToPlan(target);
  return planRank(targetPlan) > planRank(current);
}

export function pricingTierToPlan(id: PricingTierId): Plan {
  return id;
}
