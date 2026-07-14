import { jsonWithCors, optionsResponse } from "@/lib/api-cors";
import { clientKey, rateLimit } from "@/lib/api-rate-limit";
import { verifyBearerUser, type AuthUser } from "@/lib/request-auth";

export { optionsResponse };

/** Shared abuse guard for OpenAI-backed API routes. */
export function enforceAiRateLimit(
  request: Request,
  route: string,
  limit: number,
  windowMs = 60_000,
): Response | null {
  const limited = rateLimit(clientKey(request, route), limit, windowMs);
  if (limited.ok) return null;
  return jsonWithCors(
    request,
    { error: "Too many requests. Please try again shortly." },
    {
      status: 429,
      headers: { "Retry-After": String(limited.retryAfterSec) },
    },
  );
}

/** Require a valid Supabase session before calling OpenAI (prevents key abuse + PII intake). */
export async function requireAiAuth(
  request: Request,
  route: string,
  limit = 60,
): Promise<
  | { ok: true; user: AuthUser }
  | { ok: false; response: Response }
> {
  const limited = enforceAiRateLimit(request, route, limit);
  if (limited) return { ok: false, response: limited };

  const auth = await verifyBearerUser(request);
  if (!auth.ok) {
    return {
      ok: false,
      response: jsonWithCors(request, { error: auth.error }, { status: auth.status }),
    };
  }

  // Per-user cap on top of IP limits.
  const userLimited = rateLimit(`ai-user:${route}:${auth.user.id}`, limit, 60_000);
  if (!userLimited.ok) {
    return {
      ok: false,
      response: jsonWithCors(
        request,
        { error: "Too many requests. Please try again shortly." },
        {
          status: 429,
          headers: { "Retry-After": String(userLimited.retryAfterSec) },
        },
      ),
    };
  }

  return { ok: true, user: auth.user };
}
