import { jsonWithCors } from "@/lib/api-cors";
import { clientKey, rateLimit } from "@/lib/api-rate-limit";

/** Shared abuse guard for OpenAI-backed demo/API routes. */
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
