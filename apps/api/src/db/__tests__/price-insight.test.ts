import { describe, expect, test } from "vitest";
import { priceInsight, type PriceSample } from "../price-insight";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-11-25T12:00:00Z");

function daysAgo(days: number): Date {
  return new Date(NOW.getTime() - days * DAY_MS);
}

function point(days: number, priceCents: number, regularPriceCents: number | null = null) {
  return { priceCents, regularPriceCents, observedAt: daysAgo(days) } satisfies PriceSample;
}

describe("priceInsight saleCheck", () => {
  test("a sale from a price that held for 60 days is real", () => {
    const points = [point(60, 100_000), point(0, 89_900, 100_000)];
    expect(priceInsight(points, NOW).saleCheck).toEqual({
      inflated: false,
      referencePriceCents: 100_000,
      realDiscountPercent: 10,
    });
  });

  test("a sale from a price raised shortly before it is inflated", () => {
    const points = [point(70, 89_900), point(10, 110_000), point(0, 89_900, 110_000)];
    expect(priceInsight(points, NOW).saleCheck).toEqual({
      inflated: true,
      referencePriceCents: 89_900,
      realDiscountPercent: 0,
    });
  });

  test("a sale below the raised price's low still says inflated and gives the real discount", () => {
    const points = [point(70, 89_900), point(10, 110_000), point(0, 80_000, 110_000)];
    expect(priceInsight(points, NOW).saleCheck).toEqual({
      inflated: true,
      referencePriceCents: 89_900,
      realDiscountPercent: 11,
    });
  });

  test("the reference is the lowest price of the 30 days before the sale, not of the whole history", () => {
    const points = [point(90, 50_000), point(45, 100_000), point(5, 90_000, 100_000)];
    expect(priceInsight(points, NOW).saleCheck).toEqual({
      inflated: false,
      referencePriceCents: 100_000,
      realDiscountPercent: 10,
    });
  });

  test("only 10 days of history before the sale give no verdict", () => {
    const points = [point(20, 100_000), point(10, 89_900, 100_000)];
    expect(priceInsight(points, NOW).saleCheck).toBeNull();
  });

  test("exactly 30 days of history before the sale give a verdict", () => {
    const points = [point(40, 100_000), point(10, 89_900, 100_000)];
    expect(priceInsight(points, NOW).saleCheck).toEqual({
      inflated: false,
      referencePriceCents: 100_000,
      realDiscountPercent: 10,
    });
  });

  test("a product on sale since its first point gives no verdict", () => {
    const points = [point(60, 80_000, 100_000), point(5, 75_000, 100_000)];
    expect(priceInsight(points, NOW).saleCheck).toBeNull();
  });

  test("a current price that is not a sale gives no verdict", () => {
    const points = [point(60, 80_000, 100_000), point(5, 90_000)];
    expect(priceInsight(points, NOW).saleCheck).toBeNull();
    expect(priceInsight([point(60, 90_000, 90_000)], NOW).saleCheck).toBeNull();
  });
});

describe("priceInsight lowest30dCents", () => {
  test("the lowest price counts the price still valid at the start of the window", () => {
    const points = [point(40, 7_000), point(10, 9_000)];
    expect(priceInsight(points, NOW).lowest30dCents).toBe(7_000);
  });

  test("ignores prices that ended before the window", () => {
    const points = [point(50, 5_000), point(40, 7_000), point(10, 9_000)];
    expect(priceInsight(points, NOW).lowest30dCents).toBe(7_000);
  });

  test("a short history uses all its points and starts at the first one", () => {
    const points = [point(10, 9_000), point(5, 8_500), point(1, 9_500)];
    expect(priceInsight(points, NOW)).toEqual({
      lowest30dCents: 8_500,
      historySince: daysAgo(10),
      saleCheck: null,
    });
  });

  test("throws on an empty history", () => {
    expect(() => priceInsight([], NOW)).toThrow();
  });
});
