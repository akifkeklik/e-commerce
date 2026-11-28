import "server-only";

/**
 * Server-side access to the Spring Boot API. Only route handlers and Server Components use it;
 * the API's address is never sent to the browser.
 */
const DEFAULT_API_URL = "http://localhost:8080";

export function apiBaseUrl(): string {
  return (process.env.API_URL ?? DEFAULT_API_URL).replace(/\/+$/, "");
}

/**
 * The free Render instance sleeps after 15 idle minutes and takes up to a minute to wake,
 * so requests get a generous timeout instead of failing during a cold start.
 */
export const BACKEND_TIMEOUT_MS = 60_000;

export function backendFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${apiBaseUrl()}/api/v1${path}`, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    headers: { Accept: "application/json", ...init.headers },
  });
}
