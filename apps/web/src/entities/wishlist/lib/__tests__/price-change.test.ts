import { describe, expect, it } from "vitest";
import { priceChange, targetReached } from "../price-change";
import { item } from "./fixtures";

describe("priceChange", () => {
  it("gives the drop since the product was added, in cents and percent", () => {
    const dropped = item("a", { addedPriceCents: 100000, product: { priceCents: 89900 } });
    expect(priceChange(dropped)).toEqual({ cents: -10100, percent: -10.1, direction: "down" });
  });

  it("gives a rise as up", () => {
    const risen = item("a", { addedPriceCents: 80000, product: { priceCents: 84000 } });
    expect(priceChange(risen)).toEqual({ cents: 4000, percent: 5, direction: "up" });
  });

  it("gives the same price as same", () => {
    const same = item("a", { addedPriceCents: 89900, product: { priceCents: 89900 } });
    expect(priceChange(same)).toEqual({ cents: 0, percent: 0, direction: "same" });
  });

  it("rounds the percent to one decimal", () => {
    const third = item("a", { addedPriceCents: 30000, product: { priceCents: 20000 } });
    expect(priceChange(third).percent).toBe(-33.3);
  });
});

describe("targetReached", () => {
  it("is false without a target price", () => {
    expect(targetReached(item("a", { targetPriceCents: null }))).toBe(false);
  });

  it("is true when the price equals the target", () => {
    const at = item("a", { targetPriceCents: 89900, product: { priceCents: 89900 } });
    expect(targetReached(at)).toBe(true);
  });

  it("is true below the target and false above it", () => {
    expect(
      targetReached(item("a", { targetPriceCents: 90000, product: { priceCents: 89900 } })),
    ).toBe(true);
    expect(
      targetReached(item("a", { targetPriceCents: 89800, product: { priceCents: 89900 } })),
    ).toBe(false);
  });

  it("is false for a product nobody can buy, however cheap", () => {
    const unavailable = item("a", {
      targetPriceCents: 90000,
      product: { priceCents: 50000, available: false },
    });
    expect(targetReached(unavailable)).toBe(false);
  });
});
