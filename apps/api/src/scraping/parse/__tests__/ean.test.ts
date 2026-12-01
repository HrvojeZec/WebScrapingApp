import { describe, expect, test } from "vitest";
import { normalizeEan } from "../ean";

describe("normalizeEan", () => {
  test.each([
    ["8806095152554", "8806095152554"],
    [" 4006381333931 ", "4006381333931"],
    // GTIN-12 (UPC-A) becomes the same product's GTIN-13
    ["036000291452", "0036000291452"],
    ["96385074", "96385074"],
    ["10614141000415", "10614141000415"],
  ])("keeps the valid GTIN %j", (raw, ean) => {
    expect(normalizeEan(raw)).toBe(ean);
  });

  test.each([
    ["a wrong check digit", "8806095152555"],
    ["a showroom item's code", "LDU"],
    ["letters among the digits", "88060951525X4"],
    ["a length no GTIN has", "88060951525"],
    ["an empty string", ""],
    ["null", null],
    ["undefined", undefined],
  ])("drops %s", (_, raw) => {
    expect(normalizeEan(raw)).toBeUndefined();
  });
});
