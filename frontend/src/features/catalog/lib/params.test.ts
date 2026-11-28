import { describe, expect, it } from "vitest";
import { catalogHref, parseCatalogParams } from "./params";

describe("parseCatalogParams", () => {
  it("defaults to the newest products on the first page", () => {
    expect(parseCatalogParams({})).toEqual({ category: undefined, q: undefined, sort: "newest", page: 0 });
  });

  it("reads 1-based pages from the URL as 0-based API pages", () => {
    expect(parseCatalogParams({ page: "3" }).page).toBe(2);
  });

  it("ignores malformed values instead of failing", () => {
    expect(parseCatalogParams({ page: "-4", sort: "costPrice" })).toMatchObject({ page: 0, sort: "newest" });
    expect(parseCatalogParams({ page: "abc" }).page).toBe(0);
  });

  it("trims and caps the search query", () => {
    expect(parseCatalogParams({ q: "  lamp  " }).q).toBe("lamp");
    expect(parseCatalogParams({ q: "x".repeat(300) }).q).toHaveLength(100);
    expect(parseCatalogParams({ q: "   " }).q).toBeUndefined();
  });

  it("takes the first value of a repeated parameter", () => {
    expect(parseCatalogParams({ category: ["audio", "home"] }).category).toBe("audio");
  });
});

describe("catalogHref", () => {
  it("leaves defaults out of the URL", () => {
    expect(catalogHref({ sort: "newest", page: 0 })).toBe("/products");
  });

  it("round-trips with parseCatalogParams", () => {
    const state = { category: "audio", q: undefined, sort: "price-asc" as const, page: 1 };
    const href = catalogHref(state);
    expect(href).toBe("/products?category=audio&sort=price-asc&page=2");
    const search = Object.fromEntries(new URL(href, "http://x").searchParams);
    expect(parseCatalogParams(search)).toEqual(state);
  });
});
