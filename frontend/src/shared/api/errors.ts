import type { ApiErrorBody } from "./types";

export class ApiError extends Error {
  readonly status: number;
  readonly details: Record<string, string>;

  constructor(status: number, body?: ApiErrorBody | null) {
    super(messageFor(status, body));
    this.name = "ApiError";
    this.status = status;
    this.details = body?.details ?? {};
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

function messageFor(status: number, body?: ApiErrorBody | null): string {
  if (body?.message && body.message !== "Validation failed") return body.message;
  if (body?.details && Object.keys(body.details).length > 0) return Object.values(body.details).join(". ");
  switch (status) {
    case 401:
      return "Please sign in to continue.";
    case 403:
      return "You don't have access to that.";
    case 404:
      return "We couldn't find that.";
    case 429:
      return "Too many requests. Please wait a moment and try again.";
    case 502:
    case 503:
    case 504:
      return "The store is waking up. Please try again in a few seconds.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
