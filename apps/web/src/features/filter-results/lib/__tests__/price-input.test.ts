import { describe, expect, it } from "vitest";
import { followUrl, priceRangeError } from "../price-input";

describe("priceRangeError", () => {
  it("says the API's sentence when the lower bound is above the upper", () => {
    expect(priceRangeError(500, 100)).toBe("Najniža cijena ne može biti veća od najviše.");
  });

  it("accepts an open or equal range", () => {
    expect(priceRangeError(100, 100)).toBeUndefined();
    expect(priceRangeError(undefined, 100)).toBeUndefined();
    expect(priceRangeError(100, undefined)).toBeUndefined();
  });
});

describe("followUrl", () => {
  const drafts = { min: 500, max: "10", shown: { min: undefined, max: undefined } };

  it("keeps the drafts while the URL's range is the one they show", () => {
    expect(followUrl(drafts, undefined, undefined)).toBe(drafts);
  });

  // The lower bound was applied on blur while the upper one is being typed
  it("takes only the bound that changed in the URL", () => {
    expect(followUrl(drafts, 500, undefined)).toEqual({
      min: 500,
      max: "10",
      shown: { min: 500, max: undefined },
    });
  });

  it("empties a field whose bound left the URL", () => {
    const applied = { min: 500, max: 1500, shown: { min: 500, max: 1500 } };
    expect(followUrl(applied, undefined, undefined)).toEqual({
      min: "",
      max: "",
      shown: { min: undefined, max: undefined },
    });
  });
});
