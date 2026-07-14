import { verifyAdminRequest } from "@/lib/admin-auth";
import { getStripeConfigStatus } from "@/lib/stripe-config";
import { jsonWithCors, optionsResponse } from "@/lib/api-cors";

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

/** Stripe config diagnostics — admin only. */
export async function GET(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return jsonWithCors(request, { error: auth.error }, { status: auth.status });
  }

  return jsonWithCors(request, getStripeConfigStatus());
}
