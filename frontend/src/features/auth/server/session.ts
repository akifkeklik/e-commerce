import "server-only";
import { cookies } from "next/headers";
import { backendFetch } from "@/shared/api/server/backend";
import type { AuthResponse, SessionUser } from "@/shared/api/types";

/**
 * The session lives in three httpOnly cookies, so tokens are never readable by JavaScript:
 * the short-lived access token, the rotating refresh token, and the signed-in user's public
 * profile (name, role) for rendering. Authorization is always decided by the API.
 */
export const ACCESS_COOKIE = "mercato_at";
export const REFRESH_COOKIE = "mercato_rt";
export const USER_COOKIE = "mercato_user";

const REFRESH_MAX_AGE = 7 * 24 * 60 * 60;
/** Refresh slightly before the API rejects the token. */
const ACCESS_SKEW_SECONDS = 30;

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

type CookieStore = Awaited<ReturnType<typeof cookies>>;

/** The API reports expiresIn in seconds (900 for the default 15-minute access token). */
export function accessMaxAge(expiresInSeconds: number | undefined): number {
  return Math.max((expiresInSeconds ?? 900) - ACCESS_SKEW_SECONDS, 30);
}

export function writeSession(store: CookieStore, auth: AuthResponse): SessionUser | null {
  if (!auth.accessToken || !auth.refreshToken) return null;
  store.set(ACCESS_COOKIE, auth.accessToken, { ...base, maxAge: accessMaxAge(auth.expiresIn) });
  store.set(REFRESH_COOKIE, auth.refreshToken, { ...base, maxAge: REFRESH_MAX_AGE });
  if (auth.user) writeUser(store, auth.user);
  return auth.user ?? null;
}

export function writeUser(store: CookieStore, user: SessionUser) {
  store.set(USER_COOKIE, encodeURIComponent(JSON.stringify(user)), { ...base, maxAge: REFRESH_MAX_AGE });
}

export function clearSession(store: CookieStore) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, USER_COOKIE]) store.delete(name);
}

export function readUser(store: CookieStore): SessionUser | null {
  const raw = store.get(USER_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(decodeURIComponent(raw)) as SessionUser;
  } catch {
    return null;
  }
}

/**
 * Exchanges the refresh cookie for new tokens. The API rotates refresh tokens, so the new
 * pair replaces the old one. Returns the new access token, or null after clearing the session.
 */
export async function refreshSession(store: CookieStore): Promise<string | null> {
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;
  try {
    const res = await backendFetch("/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (res.ok) {
      const auth = (await res.json()) as AuthResponse;
      writeSession(store, auth);
      return auth.accessToken ?? null;
    }
    if (res.status >= 500) return null; // API trouble: keep the session and let the caller retry.
  } catch {
    return null; // Timeout or network failure: same as above.
  }
  clearSession(store);
  return null;
}

/** A usable access token: the current one, or a freshly refreshed one. */
export async function accessToken(store: CookieStore): Promise<string | null> {
  return store.get(ACCESS_COOKIE)?.value ?? (await refreshSession(store));
}
