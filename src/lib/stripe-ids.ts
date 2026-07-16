/** Stripe webhook endpoint path (rewrites to /api/stripe/webhook in next.config.ts). */
export const STRIPE_WEBHOOK_PATH = "/api/webhooks/stripe";

/** Events configured on the Stripe webhook endpoint. */
export const STRIPE_WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "invoice.paid",
  "invoice.payment_failed",
  "customer.subscription.updated",
  "customer.subscription.deleted",
] as const;

/** Pro plan catalog (test mode). Env vars override these defaults. */
export const STRIPE_PRO_CATALOG = {
  monthly: {
    productId: "prod_UjdHAQ1ehL5fAk",
    priceId: "price_1TkA1O2n3eKD6EW3pdZjl5cp",
  },
  annual: {
    productId: "prod_UjdKZ8yrbp1oFR",
    priceId: "price_1TkA3U2n3eKD6EW3Js1EyWKu",
  },
} as const;

function isLiveStripeKey(): boolean {
  return (process.env.STRIPE_SECRET_KEY ?? "").trim().startsWith("sk_live_");
}

function envOrDefault(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  if (trimmed) return trimmed;
  // Never silently use test catalog IDs with a live Stripe secret.
  if (isLiveStripeKey()) return "";
  return fallback;
}

/** Pro monthly price ID — accepts legacy STRIPE_PRICE_PRO_MONTHLY. */
export function stripeProMonthlyPriceId(): string {
  return envOrDefault(
    process.env.STRIPE_PRICE_PRO ?? process.env.STRIPE_PRICE_PRO_MONTHLY,
    STRIPE_PRO_CATALOG.monthly.priceId,
  );
}

/** Pro annual price ID. */
export function stripeProAnnualPriceId(): string {
  return envOrDefault(
    process.env.STRIPE_PRICE_PRO_ANNUAL,
    STRIPE_PRO_CATALOG.annual.priceId,
  );
}

/** Lifetime one-time price ID (optional — checkout can use price_data). */
export function stripeLifetimePriceId(): string {
  return process.env.STRIPE_PRICE_LIFETIME?.trim() || "";
}

/** Lifetime product ID (optional — used with price_data fallback). */
export function stripeLifetimeProductId(): string {
  return process.env.STRIPE_PRODUCT_LIFETIME?.trim() || "";
}

/** Pro monthly product ID — accepts legacy STRIPE_PRODUCT_PRO. */
export function stripeProMonthlyProductId(): string {
  return envOrDefault(
    process.env.STRIPE_PRODUCT_PRO_MONTHLY ?? process.env.STRIPE_PRODUCT_PRO,
    STRIPE_PRO_CATALOG.monthly.productId,
  );
}

/** Pro annual product ID. */
export function stripeProAnnualProductId(): string {
  return envOrDefault(
    process.env.STRIPE_PRODUCT_PRO_ANNUAL,
    STRIPE_PRO_CATALOG.annual.productId,
  );
}

export function stripePublishableKey(): string | undefined {
  return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || undefined;
}

export function stripeWebhookUrl(appUrl: string): string {
  const base = appUrl.replace(/\/$/, "");
  return `${base}${STRIPE_WEBHOOK_PATH}`;
}
