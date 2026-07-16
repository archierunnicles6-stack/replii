const ALLOWED_WEB_ORIGINS = new Set([
  "https://landed-ai.com",
  "https://www.landed-ai.com",
  "https://landed-lac.vercel.app",
]);

export function isAllowedWebReturnUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const origin = parsed.origin;
    if (ALLOWED_WEB_ORIGINS.has(origin)) return true;
    if (
      process.env.NODE_ENV !== "production" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
    const app = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
    if (site && origin === site) return true;
    if (app && origin === app) return true;
    return false;
  } catch {
    return false;
  }
}

/** Allowlisted cancel/return URL, or a safe fallback on the billing origin. */
export function safeBillingPageUrl(
  url: string | undefined,
  origin: string,
  fallbackPath: string,
): string {
  const raw = url?.trim();
  if (raw && isAllowedWebReturnUrl(raw)) return raw;
  return `${origin.replace(/\/$/, "")}${fallbackPath.startsWith("/") ? fallbackPath : `/${fallbackPath}`}`;
}

/** Rewrite landed:// billing callbacks to the web success page Stripe can redirect to. */
export function normalizeBillingReturnUrl(
  url: string | undefined,
  origin: string,
  defaults: { plan?: string; to?: string },
): string {
  const fallbackParams = new URLSearchParams();
  if (defaults.plan) fallbackParams.set("plan", defaults.plan);
  fallbackParams.set("to", defaults.to ?? "billing");
  fallbackParams.set("session_id", "{CHECKOUT_SESSION_ID}");
  const fallback = `${origin}/billing/success?${fallbackParams}`;

  const raw = url?.trim();
  if (!raw) return fallback;

  if (raw.startsWith("landed://")) {
    try {
      const parsed = new URL(raw.replace(/^landed:/, "https:"));
      const params = new URLSearchParams(parsed.search);
      if (defaults.plan && !params.has("plan")) params.set("plan", defaults.plan);
      if (!params.has("to")) params.set("to", defaults.to ?? "billing");
      return `${origin}/billing/success?${params}`;
    } catch {
      return fallback;
    }
  }

  if (!isAllowedWebReturnUrl(raw)) {
    return fallback;
  }

  return raw;
}
