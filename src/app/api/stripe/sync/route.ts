import { getStripe } from "@/lib/stripe";
import {
  isMissingBillingColumnError,
  persistBillingSync,
  syncUserBilling,
} from "@/lib/stripe-sync";
import { recordSubscriptionInvoicePayments } from "@/lib/payment-events";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { jsonWithCors, optionsResponse } from "@/lib/api-cors";
import { requireMatchingUser } from "@/lib/request-auth";
import { clientKey, rateLimit } from "@/lib/api-rate-limit";

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function POST(request: Request) {
  try {
    const limited = rateLimit(clientKey(request, "stripe-sync"), 30, 60_000);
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

    const body = (await request.json()) as { userId?: string };
    const auth = await requireMatchingUser(request, body.userId);
    if (!auth.ok) {
      return jsonWithCors(request, { error: auth.error }, { status: auth.status });
    }

    const userId = auth.user.id;

    const stripe = getStripe();
    const supabase = getSupabaseAdmin();
    if (!stripe || !supabase) {
      return jsonWithCors(
        request,
        { error: "Billing sync is not configured on the server" },
        { status: 503 },
      );
    }

    let billingResult;
    try {
      billingResult = await syncUserBilling(stripe, userId);
    } catch (err) {
      console.error("[stripe] sync profile load error:", err);
      return jsonWithCors(
        request,
        { error: "Could not load profile" },
        { status: 500 },
      );
    }

    const { synced, billingColumnsReady, profilePlan } = billingResult;

    if (!synced) {
      return jsonWithCors(request, { plan: profilePlan ?? "free", synced: false });
    }

    if (!billingColumnsReady) {
      return jsonWithCors(request, {
        plan: synced.plan,
        synced: false,
        persisted: false,
      });
    }

    try {
      const { persisted } = await persistBillingSync(userId, synced);
      if (synced.subscriptionId) {
        await recordSubscriptionInvoicePayments(
          stripe,
          synced.subscriptionId,
          userId,
          synced.plan,
        );
      }
      if (!persisted) {
        return jsonWithCors(request, {
          plan: synced.plan,
          synced: false,
          persisted: false,
        });
      }
    } catch (err) {
      if (isMissingBillingColumnError(err as { code?: string; message?: string })) {
        return jsonWithCors(request, {
          plan: synced.plan,
          synced: false,
          persisted: false,
        });
      }
      console.error("[stripe] sync profile update error:", err);
      return jsonWithCors(
        request,
        { error: "Could not update profile" },
        { status: 500 },
      );
    }

    return jsonWithCors(request, { plan: synced.plan, synced: true });
  } catch (err) {
    console.error("[stripe] sync error:", err);
    return jsonWithCors(request, { error: "Billing sync failed" }, { status: 500 });
  }
}
