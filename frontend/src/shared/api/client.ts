import createClient, { type Middleware } from "openapi-fetch";
import { ApiError } from "./errors";
import type { paths } from "./schema";
import type { ApiErrorBody } from "./types";

/**
 * The browser's typed API client. It calls this app's own origin: /api/v1/* is the BFF proxy
 * (src/app/api/v1/[...path]/route.ts), which attaches the session from httpOnly cookies and
 * forwards to the Spring Boot API. Paths and bodies are checked against the OpenAPI types.
 */
const throwOnError: Middleware = {
  async onResponse({ response }) {
    if (response.ok) return undefined;
    let body: ApiErrorBody | null = null;
    try {
      body = (await response.clone().json()) as ApiErrorBody;
    } catch {
      // Not JSON (e.g. a gateway page while the API wakes up).
    }
    throw new ApiError(response.status, body);
  },
};

export const api = createClient<paths>({ baseUrl: "", credentials: "same-origin" });
api.use(throwOnError);

/** openapi-fetch returns { data }; errors are thrown by the middleware above. */
export async function unwrap<T>(request: Promise<{ data?: T }>): Promise<T> {
  const { data } = await request;
  return data as T;
}
