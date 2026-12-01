import { describe, expect, it } from "vitest";
import { newItem, withItem, withoutItem } from "../wishlist-cache";
import { item, list, product } from "./fixtures";

describe("withItem", () => {
  it("puts a new product first, as the API lists the newest first", () => {
    const result = withItem(list(item("a"), item("b")), item("c"));
    expect(result.items.map((entry) => entry.product.id)).toEqual(["c", "a", "b"]);
  });

  it("replaces a product that is already on the list, in its place and without a duplicate", () => {
    const updated = item("b", { targetPriceCents: 50000 });
    const result = withItem(list(item("a"), item("b"), item("c")), updated);
    expect(result.items.map((entry) => entry.product.id)).toEqual(["a", "b", "c"]);
    expect(result.items[1]).toBe(updated);
  });

  it("leaves the list it was given as it was", () => {
    const original = list(item("a"));
    const before = structuredClone(original);
    withItem(original, item("b"));
    withItem(original, item("a", { targetPriceCents: 50000 }));
    expect(original).toEqual(before);
  });

  it("keeps the limit", () => {
    expect(withItem(list(), item("a")).max).toBe(20);
  });
});

describe("withoutItem", () => {
  it("takes out only that product", () => {
    const result = withoutItem(list(item("a"), item("b"), item("c")), "b");
    expect(result.items.map((entry) => entry.product.id)).toEqual(["a", "c"]);
  });

  it("leaves the list as it was for a product that is not on it", () => {
    const result = withoutItem(list(item("a")), "z");
    expect(result.items.map((entry) => entry.product.id)).toEqual(["a"]);
  });

  it("leaves the list it was given as it was", () => {
    const original = list(item("a"), item("b"));
    const before = structuredClone(original);
    withoutItem(original, "a");
    expect(original).toEqual(before);
  });
});

describe("newItem", () => {
  // What the heart shows until the API answers; the API sets the same price and no target
  it("is the product at its price now, without a target price", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    expect(newItem(product("a", { priceCents: 89900 }), now)).toEqual({
      product: product("a", { priceCents: 89900 }),
      targetPriceCents: null,
      addedPriceCents: 89900,
      addedAt: "2026-12-01T12:00:00.000Z",
    });
  });
});
