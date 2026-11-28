import { describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";

describe("safeNextPath", () => {
  it("follows same-site paths", () => {
    expect(safeNextPath("/checkout")).toBe("/checkout");
    expect(safeNextPath("/products?category=audio")).toBe("/products?category=audio");
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", ""])(
    "refuses %j and falls back",
    (next) => {
      expect(safeNextPath(next, "/")).toBe("/");
    },
  );

  it("falls back when there is no next", () => {
    expect(safeNextPath(null, "/account")).toBe("/account");
  });
});
