import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { resolveBillingOrigin } from "@/lib/billing-api-base";
import { normalizeBillingReturnUrl } from "@/lib/billing-return-urls";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { jsonWithCors, optionsResponse } from "@/lib/api-cors";
import { requireMatchingUser } from "@/lib/request-auth";
import { clientKey, rateLimit } from "@/lib/api-rate-limit";

async function resolveStripeCustomerId(
  stripe: Stripe,
  userId: string,
  profileCustomerId?: string | null,
  email?: string | null,
): Promise<string | null> {
  if (profileCustomerId) return profileCustomerId;

  if (email?.trim()) {
    const customers = await stripe.customers.list({ email: email.trim(), limit: 5 });
    const match = customers.data.find((c) => c.metadata?.userId === userId) ?? customers.data[0];
    if (match) return match.id;
  }

  const sessions = await stripe.checkout.sessions.list({
    limit: 25,
  });
  const match = sessions.data.find(
    (session) =>
      session.status === "complete" &&
      session.client_reference_id === userId &&
      session.mode === "subscription",
  );
  if (!match) return null;

  return typeof match.customer === "string"
    ? match.customer
    : match.customer?.id ?? null;
}

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function POST(request: Request) {
  try {
    const limited = rateLimit(clientKey(request, "stripe-portal"), 20, 60_000);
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
      userId?: string;
      returnUrl?: string;
    };

    const auth = await requireMatchingUser(request, body.userId);
    if (!auth.ok) {
      return jsonWithCors(request, { error: auth.error }, { status: auth.status });
    }

    const stripe = getStripe();
    const supabase = getSupabaseAdmin();
    if (!stripe || !supabase) {
      return jsonWithCors(
        request,
        { error: "Billing portal is not configured" },
        { status: 503 },
      );
    }

    const userId = auth.user.id;
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", userId)
      .maybeSingle();

    const customerId = await resolveStripeCustomerId(
      stripe,
      userId,
      error ? null : profile?.stripe_customer_id,
      auth.user.email,
    );

    if (!customerId) {
      return jsonWithCors(
        request,
        { error: "No active subscription found for this account" },
        { status: 404 },
      );
    }

    // Persist customer id when resolved from Stripe lookup.
    if (!profile?.stripe_customer_id) {
      await supabase
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", userId);
    }

    const origin = resolveBillingOrigin(request);

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: normalizeBillingReturnUrl(body.returnUrl, origin, {
        to: "billing",
      }),
    });

    return jsonWithCors(request, { url: session.url });
  } catch (err) {
    console.error("[stripe] portal error:", err);
    return jsonWithCors(request, { error: "Portal failed" }, { status: 500 });
  }
}
