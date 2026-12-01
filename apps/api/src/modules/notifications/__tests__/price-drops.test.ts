import { describe, expect, test } from "vitest";
import { isPriceDrop } from "../price-drops";

const base = {
  priceCents: 99_000,
  available: true,
  baselineCents: 100_000,
  targetPriceCents: null,
};

describe("isPriceDrop", () => {
  test("a drop of 1 % is a drop", () => {
    expect(isPriceDrop(base)).toBe(true);
  });

  test("a drop of less than 1 % is not", () => {
    expect(isPriceDrop({ ...base, priceCents: 99_001 })).toBe(false);
  });

  test("the same price is not", () => {
    expect(isPriceDrop({ ...base, priceCents: 100_000 })).toBe(false);
  });

  test("an unavailable product never drops", () => {
    expect(isPriceDrop({ ...base, priceCents: 50_000, available: false })).toBe(false);
  });

  test("with a target price, a drop that stays above it is not", () => {
    expect(isPriceDrop({ ...base, priceCents: 96_000, targetPriceCents: 95_000 })).toBe(false);
  });

  test("with a target price, a drop to it is", () => {
    expect(isPriceDrop({ ...base, priceCents: 95_000, targetPriceCents: 95_000 })).toBe(true);
  });
});
