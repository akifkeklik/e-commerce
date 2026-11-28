import { type NextRequest, NextResponse } from "next/server";

/**
 * Optimistic route guard: pages that need an account send signed-out visitors to /login first.
 * It only checks that a session cookie exists — the API authorizes every request, and the
 * admin pages also check the role before showing anything.
 */
const REFRESH_COOKIE = "mercato_rt";

export function proxy(request: NextRequest) {
  if (request.cookies.has(REFRESH_COOKIE)) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/cart", "/checkout", "/account/:path*", "/admin/:path*"],
};
