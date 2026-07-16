import { resolveApiBase } from "./billing-api-base";
import { getSupabase } from "./supabase";

export async function getAccessToken(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function authJsonHeaders(): Promise<HeadersInit> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Sign in required to use AI features.");
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function authMultipartHeaders(): Promise<HeadersInit> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Sign in required to use AI features.");
  }
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function apiUrl(path: string): Promise<string> {
  const base = await resolveApiBase();
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Authenticated JSON POST to the Landed API (OpenAI keys stay server-side). */
export async function apiPostJson<T>(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(await apiUrl(path), {
    method: "POST",
    headers: await authJsonHeaders(),
    signal,
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}
