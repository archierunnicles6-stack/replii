const ALLOWED_ORIGIN =
  /^https?:\/\/(localhost|127\.0\.0\.1|landed-ai\.com|www\.landed-ai\.com|landed-lac\.vercel\.app)(:\d+)?$/;

export function corsHeaders(request: Request): Headers {
  const headers = new Headers();
  const origin = request.headers.get("origin");
  // Electron file:// / null origin and same-origin server calls send no Origin.
  if (!origin || origin === "null") {
    headers.set("Access-Control-Allow-Origin", "https://landed-ai.com");
  } else if (ALLOWED_ORIGIN.test(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  } else {
    // Do not reflect unknown origins (no "*").
    headers.set("Access-Control-Allow-Origin", "https://landed-ai.com");
  }
  headers.set("Vary", "Origin");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  headers.set("Access-Control-Max-Age", "86400");
  return headers;
}

export function jsonWithCors(
  request: Request,
  body: unknown,
  init?: ResponseInit,
): Response {
  const headers = corsHeaders(request);
  const responseHeaders = new Headers(init?.headers);
  headers.forEach((value, key) => responseHeaders.set(key, value));
  return Response.json(body, { ...init, headers: responseHeaders });
}

export function optionsResponse(request: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

/** True when Origin is missing (Electron) or on the allowlist. */
export function isAllowedCorsOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return true;
  return ALLOWED_ORIGIN.test(origin);
}
