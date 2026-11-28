import "server-only";
import type { NextRequest } from "next/server";

/**
 * Tells the API which visitor a proxied request is for, so its rate limit applies per visitor rather
 * than to this server as a whole. Sent only when PROXY_SECRET is set; the API ignores it otherwise.
 * On Vercel, x-real-ip is set by the platform and cannot be chosen by the visitor.
 */
export function clientIpHeaders(request: NextRequest): Record<string, string> {
  const secret = process.env.PROXY_SECRET;
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return secret && ip ? { "X-Proxy-Secret": secret, "X-Client-IP": ip } : {};
}
