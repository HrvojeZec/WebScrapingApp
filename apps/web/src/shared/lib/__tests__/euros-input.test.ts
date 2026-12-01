import { describe, expect, it } from "vitest";
import { LIMITS } from "@storeseeker/shared";
import { eurosFromInput } from "../euros-input";

describe("eurosFromInput", () => {
  it("reads whole euros", () => {
    expect(eurosFromInput("1039")).toEqual({ value: 1039 });
    expect(eurosFromInput(1039)).toEqual({ value: 1039 });
  });

  // NumberInput hands over its value unformatted, with "." as the decimal point; cents ending
  // in 0 come as a string ("10,500" typed → "10.500"), others as a number
  it("rejects cents that NumberInput hands over as a string", () => {
    expect(eurosFromInput("10.500")).toHaveProperty("error");
    expect(eurosFromInput("1.000")).toHaveProperty("error");
  });

  it("reads an empty field as no bound", () => {
    expect(eurosFromInput("")).toEqual({ value: undefined });
    expect(eurosFromInput("  ")).toEqual({ value: undefined });
  });

  it("rejects text, negative numbers and cents", () => {
    for (const input of ["abc", "-5", "10,5", 10.5, -5]) {
      expect(eurosFromInput(input)).toHaveProperty("error");
    }
  });

  it("rejects a price over the API's limit", () => {
    expect(eurosFromInput(LIMITS.priceFilterMaxEuros + 1)).toHaveProperty("error");
    expect(eurosFromInput(LIMITS.priceFilterMaxEuros)).toEqual({
      value: LIMITS.priceFilterMaxEuros,
    });
  });
});
