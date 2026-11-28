import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, clearSession, readUser, refreshSession } from "@/features/auth/server/session";
import { backendFetch } from "@/shared/api/server/backend";

/** The signed-in user, from the session cookies (no API call unless the access token expired). */
export async function GET() {
  const store = await cookies();
  if (!store.get(ACCESS_COOKIE) && store.get(REFRESH_COOKIE)) {
    await refreshSession(store);
  }
  const user = store.get(REFRESH_COOKIE) ? readUser(store) : null;
  return NextResponse.json({ user }, { headers: { "Cache-Control": "private, no-store" } });
}

/** Sign out: revoke the refresh token at the API, then drop the cookies either way. */
export async function DELETE() {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    try {
      await backendFetch("/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      // The token expires on its own; signing out locally must not depend on the API being awake.
    }
  }
  clearSession(store);
  return new NextResponse(null, { status: 204 });
}
