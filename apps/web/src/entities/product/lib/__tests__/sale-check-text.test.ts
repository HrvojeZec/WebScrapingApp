import { describe, expect, it } from "vitest";
import { saleCheckText } from "../sale-check-text";

const NBSP = " ";

describe("saleCheckText", () => {
  it("gives the real discount against the lowest price of the 30 days before the sale", () => {
    expect(
      saleCheckText({ inflated: false, referencePriceCents: 100000, realDiscountPercent: 12 }),
    ).toEqual({ label: `Stvarno −12${NBSP}% prema najnižoj u 30 dana`, tone: "real" });
  });

  it("warns about an inflated old price", () => {
    expect(
      saleCheckText({ inflated: true, referencePriceCents: 89900, realDiscountPercent: 0 }),
    ).toEqual({ label: "Napuhana stara cijena", tone: "inflated" });
  });

  it("says inflated even when the price is below the reference", () => {
    expect(
      saleCheckText({ inflated: true, referencePriceCents: 89900, realDiscountPercent: 11 }),
    ).toEqual({ label: "Napuhana stara cijena", tone: "inflated" });
  });

  it("says nothing about a real sale that rounds down to 0 %", () => {
    expect(
      saleCheckText({ inflated: false, referencePriceCents: 100000, realDiscountPercent: 0 }),
    ).toBeNull();
  });

  it("says nothing without a verdict", () => {
    expect(saleCheckText(null)).toBeNull();
  });
});
