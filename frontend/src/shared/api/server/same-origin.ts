import "server-only";
import type { NextRequest } from "next/server";

/**
 * Whether a state-changing request comes from this site. The session cookies are SameSite=Lax,
 * so browsers already withhold them from cross-site POSTs; this is the second guard.
 *
 * It compares the Origin header's host with the host the request was addressed to (the
 * forwarded host behind Vercel's or another proxy), not with the server's own idea of its URL,
 * which differs from the public one behind a proxy or in a container.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return host !== null && new URL(origin).host === host;
  } catch {
    return false;
  }
}
