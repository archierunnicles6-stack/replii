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
import { verifyBearerUser } from "@/lib/request-auth";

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

    const auth = await verifyBearerUser(request);
    // Browser billing success page may not have a session cookie; allow
    // unauthenticated sync only when Stripe session id is present AND we
    // bind the upgrade strictly to the session's own metadata (below).
    // Prefer auth when available.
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

    if (auth.ok && synced.userId !== auth.user.id) {
      return jsonWithCors(request, { error: "Forbidden" }, { status: 403 });
    }

    // Without a Bearer token, only allow sync when Stripe session is paid/complete
    // and the session id itself is the capability secret (cs_...).
    if (!auth.ok) {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.status !== "complete" && session.payment_status !== "paid") {
        return jsonWithCors(request, { error: "Unauthorized" }, { status: 401 });
      }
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
