import {
  ANNUAL_DISCOUNT_PERCENT,
  formatPrice,
  lifetimePriceDisplay,
  PAID_PLAN_PRICING,
  PAID_SUPPORT_PERK,
} from "@/lib/pricing";

const proPricing = PAID_PLAN_PRICING.pro;
const proAnnualMonthly = formatPrice(proPricing.annualYearly / 12);
const proAnnualYearly = formatPrice(proPricing.annualYearly);
const proMonthly = formatPrice(proPricing.monthly);
const lifetime = lifetimePriceDisplay();

export const PRICING_FAQS = [
  {
    q: "What's included in the free Starter plan?",
    a: "Starter includes limited AI responses, unlimited real-time meeting notetaking, custom instructions with file uploads, and the ability to ask AI about your past meetings. No credit card required.",
  },
  {
    q: "What's included in Pro?",
    a: `Pro includes unlimited AI responses, access to the latest AI models, ${PAID_SUPPORT_PERK}, and undetectability on screen share so your overlay stays hidden during calls.`,
  },
  {
    q: "What's included in Lifetime?",
    a: `Lifetime includes everything in Pro — unlimited AI, latest models, ${PAID_SUPPORT_PERK}, and undetectable overlay — for a single one-time payment of ${lifetime.current} (reduced from ${lifetime.original}). No renewals.`,
  },
  {
    q: "How does annual billing work?",
    a: `Pay annually and get Pro for ${proAnnualMonthly}/month (billed as ${proAnnualYearly}/year). That's ${ANNUAL_DISCOUNT_PERCENT}% off the ${proMonthly}/month price. Choose monthly or annual billing when you subscribe in the Replii desktop app.`,
  },
  {
    q: "Can I upgrade or downgrade my plan?",
    a: "Yes. Upgrade to Pro or Lifetime anytime from the Replii desktop app (Settings → Billing or during onboarding). Subscriptions cannot be purchased on the website. If you downgrade from Pro, you'll keep access until the end of your current billing period, then move back to Starter. Lifetime is permanent for your account.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept all major credit and debit cards through Stripe.",
  },
  {
    q: "Do you offer refunds?",
    a: "If you're not satisfied within the first 14 days of a Pro subscription or Lifetime purchase, contact us at support@replii.ai and we'll issue a full refund — no questions asked.",
  },
] as const;
