import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { writeSession } from "@/features/auth/server/session";
import { backendFetch } from "@/shared/api/server/backend";
import { clientIpHeaders } from "@/shared/api/server/client-ip";
import { isSameOrigin } from "@/shared/api/server/same-origin";
import type { AuthResponse } from "@/shared/api/types";

/**
 * POST /api/session/login and /api/session/register. The API's tokens go straight into
 * httpOnly cookies; the browser only gets the public user profile back.
 */
const ACTIONS = { login: "/auth/login", register: "/auth/register" } as const;

export async function POST(request: NextRequest, { params }: RouteContext<"/api/session/[action]">) {
  const { action } = await params;
  const endpoint = ACTIONS[action as keyof typeof ACTIONS];
  if (!endpoint) return NextResponse.json({ status: 404, message: "Not found" }, { status: 404 });

  if (!isSameOrigin(request)) {
    return NextResponse.json({ status: 403, message: "Cross-site request refused" }, { status: 403 });
  }

  let upstream: Response;
  try {
    upstream = await backendFetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...clientIpHeaders(request) },
      body: await request.text(),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { status: 504, message: "The store is waking up. Please try again in a few seconds." },
      { status: 504 },
    );
  }

  if (!upstream.ok) {
    const body = await upstream.text();
    return new NextResponse(body || null, {
      status: upstream.status,
      headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
    });
  }

  const user = writeSession(await cookies(), (await upstream.json()) as AuthResponse);
  return NextResponse.json({ user }, { status: action === "register" ? 201 : 200 });
}
