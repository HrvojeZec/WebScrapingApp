import { describe, expect, test } from "vitest";
import { priceUpdate, type ObservedPrice } from "../price-update";

const SEEN_AT = new Date("2026-12-01T08:00:00Z");

function observed(overrides: Partial<ObservedPrice> = {}): ObservedPrice {
  return { priceCents: 89_999, regularPriceCents: 99_999, available: true, ...overrides };
}

describe("priceUpdate", () => {
  test("a new product gets a point but is not a price change", () => {
    const update = priceUpdate(undefined, observed(), SEEN_AT);
    expect(update).toEqual({
      set: {
        priceCents: 89_999,
        regularPriceCents: 99_999,
        discountPercent: 10,
        available: true,
        lastSeenAt: SEEN_AT,
      },
      priceChanged: false,
      pointChanged: true,
    });
  });

  test("a lower price keeps the previous one and adds a point", () => {
    const update = priceUpdate(
      { priceCents: 94_999, regularPriceCents: 99_999 },
      observed(),
      SEEN_AT,
    );
    expect(update.priceChanged).toBe(true);
    expect(update.pointChanged).toBe(true);
    expect(update.set).toMatchObject({ previousPriceCents: 94_999, priceChangedAt: SEEN_AT });
  });

  test("a change of only the regular price adds a point but is not a price change", () => {
    const update = priceUpdate(
      { priceCents: 89_999, regularPriceCents: null },
      observed(),
      SEEN_AT,
    );
    expect(update.priceChanged).toBe(false);
    expect(update.pointChanged).toBe(true);
    expect(update.set).not.toHaveProperty("previousPriceCents");
    expect(update.set).not.toHaveProperty("priceChangedAt");
  });

  test("the same prices give neither a point nor a price change", () => {
    const update = priceUpdate(
      { priceCents: 89_999, regularPriceCents: 99_999 },
      observed(),
      SEEN_AT,
    );
    expect(update.priceChanged).toBe(false);
    expect(update.pointChanged).toBe(false);
  });

  test("sets the EAN only when one was observed, so a missing one keeps the saved EAN", () => {
    expect(priceUpdate(undefined, observed(), SEEN_AT).set).not.toHaveProperty("ean");
    expect(priceUpdate(undefined, observed({ ean: "5901292525798" }), SEEN_AT).set.ean).toBe(
      "5901292525798",
    );
  });
});
