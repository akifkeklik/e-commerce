import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { REFRESH_COOKIE, accessToken, refreshSession, writeUser } from "@/features/auth/server/session";
import { CATALOG_TAG } from "@/features/catalog/server/tags";
import { backendFetch } from "@/shared/api/server/backend";
import { clientIpHeaders } from "@/shared/api/server/client-ip";
import { isSameOrigin } from "@/shared/api/server/same-origin";
import type { SessionUser } from "@/shared/api/types";

/**
 * Backend-for-frontend proxy: /api/v1/* here maps 1:1 to the Spring Boot API's /api/v1/*.
 * - Adds the Authorization header from the httpOnly session cookie (refreshing it when needed).
 * - Keeps the API same-origin for the browser: no CORS, no tokens in JavaScript.
 * - Rejects cross-site writes (the cookies are SameSite=Lax; the Origin check is a second guard).
 * - Never exposes /auth/*: tokens are only handled by /api/session/*.
 */
type Context = { params: Promise<{ path: string[] }> };

const FORWARDED_RESPONSE_HEADERS = ["content-type", "cache-control", "x-rate-limit-remaining", "retry-after"];
const CATALOG_WRITE = /^(products|reviews|orders)(\/|$)/;

async function handle(request: NextRequest, { params }: Context) {
  const { path } = await params;
  const resource = path.join("/");

  if (path[0] === "auth") {
    return NextResponse.json({ status: 404, message: "Not found" }, { status: 404 });
  }

  const isWrite = request.method !== "GET" && request.method !== "HEAD";
  if (isWrite && !isSameOrigin(request)) {
    return NextResponse.json({ status: 403, message: "Cross-site request refused" }, { status: 403 });
  }

  const store = await cookies();
  const body = isWrite ? await request.arrayBuffer() : undefined;
  const send = (token: string | null) => {
    const headers: Record<string, string> = {};
    const contentType = request.headers.get("content-type");
    if (contentType) headers["Content-Type"] = contentType;
    if (token) headers.Authorization = `Bearer ${token}`;
    const idempotencyKey = request.headers.get("idempotency-key");
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    Object.assign(headers, clientIpHeaders(request));
    return backendFetch(`/${resource}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });
  };

  let upstream: Response;
  try {
    upstream = await send(await accessToken(store));
    // The access cookie can outlive a token the API no longer accepts (e.g. a restarted API
    // with a new signing key): refresh once and retry.
    if (upstream.status === 401 && store.get(REFRESH_COOKIE)) {
      const refreshed = await refreshSession(store);
      if (refreshed) upstream = await send(refreshed);
    }
  } catch {
    return NextResponse.json(
      { status: 504, message: "The store is waking up. Please try again in a few seconds." },
      { status: 504 },
    );
  }

  if (upstream.ok && isWrite && CATALOG_WRITE.test(resource)) {
    // Stock, ratings and listings changed: let cached catalogue pages refresh in the background.
    revalidateTag(CATALOG_TAG, "max");
  }

  const responseBody = upstream.status === 204 ? null : await upstream.arrayBuffer();

  if (upstream.ok && resource === "users/me" && request.method === "PUT" && responseBody) {
    // Keep the name shown in the header in step with the profile.
    const profile = JSON.parse(new TextDecoder().decode(responseBody)) as SessionUser;
    writeUser(store, {
      id: profile.id,
      username: profile.username,
      email: profile.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      role: profile.role,
      avatarUrl: profile.avatarUrl,
    });
  }

  const headers = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Cache-Control", "private, no-store");
  return new NextResponse(responseBody, { status: upstream.status, headers });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
