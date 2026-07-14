import { getStripe } from "@/lib/stripe";
import {
  isMissingBillingColumnError,
  persistBillingSync,
  syncFromCheckoutSession,
} from "@/lib/stripe-sync";
import { recordSubscriptionInvoicePayments, recordCheckoutSessionPayment } from "@/lib/payment-events";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { jsonWithCors, optionsResponse } from "@/lib/api-cors";
import { clientKey, rateLimit } from "@/lib/api-rate-limit";

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function GET(request: Request) {
  try {
    const limited = rateLimit(clientKey(request, "stripe-sync-session"), 30, 60_000);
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

    const sessionId = new URL(request.url).searchParams.get("session_id")?.trim();
    if (!sessionId?.startsWith("cs_")) {
      return jsonWithCors(request, { error: "session_id is required" }, { status: 400 });
    }

    const stripe = getStripe();
    const supabase = getSupabaseAdmin();
    if (!stripe || !supabase) {
      return jsonWithCors(
        request,
        { error: "Billing sync is not configured" },
        { status: 503 },
      );
    }

    const synced = await syncFromCheckoutSession(stripe, sessionId);
    if (!synced) {
      return jsonWithCors(request, { synced: false });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    await recordCheckoutSessionPayment(session, "sync-from-session", undefined, stripe);

    if (synced.subscriptionId) {
      await recordSubscriptionInvoicePayments(
        stripe,
        synced.subscriptionId,
        synced.userId,
        synced.plan,
      );
    }

    try {
      const { persisted } = await persistBillingSync(synced.userId, synced);
      return jsonWithCors(request, {
        synced: true,
        persisted,
        plan: synced.plan,
      });
    } catch (err) {
      if (isMissingBillingColumnError(err as { code?: string; message?: string })) {
        return jsonWithCors(request, {
          synced: true,
          persisted: false,
          plan: synced.plan,
        });
      }
      console.error("[stripe] sync-from-session profile update error:", err);
      return jsonWithCors(
        request,
        { error: "Could not update profile" },
        { status: 500 },
      );
    }
  } catch (err) {
    console.error("[stripe] sync-from-session error:", err);
    return jsonWithCors(request, { error: "Billing sync failed" }, { status: 500 });
  }
}
