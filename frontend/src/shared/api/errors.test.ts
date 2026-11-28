import { describe, expect, it } from "vitest";
import { ApiError } from "./errors";

describe("ApiError", () => {
  it("uses the API's message when it has one", () => {
    expect(new ApiError(402, { message: "Payment declined: The card was declined." }).message).toBe(
      "Payment declined: The card was declined.",
    );
  });

  it("spells out field errors instead of the generic validation message", () => {
    const error = new ApiError(400, { message: "Validation failed", details: { city: "City is required" } });
    expect(error.message).toBe("City is required");
    expect(error.details).toEqual({ city: "City is required" });
  });

  it("explains a waking API without a body", () => {
    expect(new ApiError(503).message).toMatch(/waking up/);
  });

  it("flags 401 so callers can send people to sign in", () => {
    expect(new ApiError(401).isUnauthorized).toBe(true);
    expect(new ApiError(403).isUnauthorized).toBe(false);
  });
});
