import { createClient } from "@supabase/supabase-js";

export type AuthUser = {
  id: string;
  email: string | null;
};

/** Verify `Authorization: Bearer <supabase access token>` and return the user. */
export async function verifyBearerUser(
  request: Request,
): Promise<
  { ok: true; user: AuthUser } | { ok: false; status: number; error: string }
> {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.VITE_SUPABASE_ANON_KEY ??
    "";
  if (!url.trim() || !anonKey.trim()) {
    return { ok: false, status: 503, error: "Auth is not configured" };
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user?.id) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  return {
    ok: true,
    user: { id: data.user.id, email: data.user.email ?? null },
  };
}

/** Require auth and optionally that body.userId matches the token subject. */
export async function requireMatchingUser(
  request: Request,
  userId: string | undefined,
): Promise<
  { ok: true; user: AuthUser } | { ok: false; status: number; error: string }
> {
  const auth = await verifyBearerUser(request);
  if (!auth.ok) return auth;

  const requested = userId?.trim();
  if (requested && requested !== auth.user.id) {
    return { ok: false, status: 403, error: "Forbidden" };
  }

  return auth;
}
