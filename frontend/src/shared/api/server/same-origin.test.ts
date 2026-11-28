import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./same-origin";

const post = (headers: Record<string, string>) =>
  new NextRequest("http://internal:3000/api/v1/orders", { method: "POST", headers });

describe("isSameOrigin", () => {
  it("accepts a write from the page's own host", () => {
    expect(isSameOrigin(post({ origin: "https://shop.example", host: "shop.example" }))).toBe(true);
  });

  it("uses the forwarded host behind a proxy", () => {
    expect(
      isSameOrigin(post({ origin: "https://shop.example", host: "internal:3000", "x-forwarded-host": "shop.example" })),
    ).toBe(true);
  });

  it("refuses a write from another site", () => {
    expect(isSameOrigin(post({ origin: "https://evil.example", host: "shop.example" }))).toBe(false);
  });

  it("refuses a cross-site request without an Origin header", () => {
    expect(isSameOrigin(post({ host: "shop.example", "sec-fetch-site": "cross-site" }))).toBe(false);
  });

  it("refuses a malformed Origin", () => {
    expect(isSameOrigin(post({ origin: "null", host: "shop.example" }))).toBe(false);
  });
});
