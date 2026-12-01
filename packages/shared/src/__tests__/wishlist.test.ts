import { describe, expect, test } from "vitest";
import { targetPriceCentsSchema, wishlistItemBodySchema } from "../index.js";

const firstMessage = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues[0]?.message;

describe("wishlistItemBodySchema", () => {
  test("accepts an empty body, and a missing body counts as one", () => {
    expect(wishlistItemBodySchema.parse({})).toEqual({});
    expect(wishlistItemBodySchema.parse(undefined)).toEqual({});
  });

  test("accepts null, which clears the target price", () => {
    expect(wishlistItemBodySchema.parse({ targetPriceCents: null })).toEqual({
      targetPriceCents: null,
    });
  });

  test("accepts a target price in whole cents", () => {
    expect(wishlistItemBodySchema.parse({ targetPriceCents: 89900 })).toEqual({
      targetPriceCents: 89900,
    });
  });
});

describe("targetPriceCentsSchema", () => {
  test.each([0, -1])("rejects %s with a Croatian message", (cents) => {
    expect(firstMessage(targetPriceCentsSchema.safeParse(cents))).toBe(
      "Ciljna cijena mora biti barem 1 €.",
    );
  });

  test("rejects a fraction of a cent", () => {
    expect(firstMessage(targetPriceCentsSchema.safeParse(12.5))).toBe(
      "Ciljna cijena mora biti u cijelim centima.",
    );
  });

  test("rejects a string", () => {
    expect(firstMessage(targetPriceCentsSchema.safeParse("899"))).toBe(
      "Ciljna cijena mora biti broj.",
    );
  });

  test("accepts the price filter maximum and rejects a cent more", () => {
    expect(targetPriceCentsSchema.safeParse(100_000 * 100).success).toBe(true);
    expect(firstMessage(targetPriceCentsSchema.safeParse(100_000 * 100 + 1))).toBe(
      "Ciljna cijena može biti najviše 100.000 €.",
    );
  });
});
