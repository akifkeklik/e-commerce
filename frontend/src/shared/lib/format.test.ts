import { describe, expect, it } from "vitest";
import { formatDate, formatMoney, humanize, pluralize } from "./format";

describe("formatMoney", () => {
  it("formats API amounts in the order's currency", () => {
    expect(formatMoney(592.2)).toBe("$592.20");
    expect(formatMoney(1290, "EUR")).toBe("€1,290.00");
  });

  it("treats a missing amount as zero", () => {
    expect(formatMoney(undefined)).toBe("$0.00");
  });
});

describe("formatDate", () => {
  it("formats the API's zone-less LocalDateTime", () => {
    expect(formatDate("2026-11-28T23:59:36.968")).toBe("Nov 28, 2026");
  });

  it("returns an empty string for missing or invalid dates", () => {
    expect(formatDate(undefined)).toBe("");
    expect(formatDate("not a date")).toBe("");
  });
});

describe("humanize", () => {
  it("turns enum names into labels", () => {
    expect(humanize("OUT_FOR_DELIVERY")).toBe("Out for delivery");
    expect(humanize(undefined)).toBe("");
  });
});

describe("pluralize", () => {
  it("picks the singular for one", () => {
    expect(pluralize(1, "item")).toBe("1 item");
    expect(pluralize(3, "item")).toBe("3 items");
  });
});
