import { describe, expect, it } from "vitest";
import { TARGET_PRICE_MAX_CENTS } from "@storeseeker/shared";
import { targetCentsFromInput, targetDraft } from "../target-price";

describe("targetCentsFromInput", () => {
  it("reads whole euros as cents", () => {
    expect(targetCentsFromInput("899")).toEqual({ value: 89900 });
    expect(targetCentsFromInput(1)).toEqual({ value: 100 });
  });

  it("reads an empty field as no target price", () => {
    expect(targetCentsFromInput("")).toEqual({ value: null });
    expect(targetCentsFromInput(" ")).toEqual({ value: null });
  });

  it("says the sentence of the euro field for cents and text", () => {
    expect(targetCentsFromInput("10.500")).toEqual({ error: "Upiši cijeli broj eura, bez centi." });
    expect(targetCentsFromInput(10.5)).toEqual({ error: "Upiši cijeli broj eura, bez centi." });
  });

  // The euro field takes 0, the API wants at least 1 €
  it("says the API's sentence for 0 €", () => {
    expect(targetCentsFromInput(0)).toEqual({ error: "Ciljna cijena mora biti barem 1 €." });
  });

  it("takes the API's highest target and nothing above it", () => {
    expect(targetCentsFromInput(TARGET_PRICE_MAX_CENTS / 100)).toEqual({
      value: TARGET_PRICE_MAX_CENTS,
    });
    expect(targetCentsFromInput(TARGET_PRICE_MAX_CENTS / 100 + 1)).toHaveProperty("error");
  });
});

describe("targetDraft", () => {
  it("shows a target in whole euros and none as an empty field", () => {
    expect(targetDraft(89900)).toBe(899);
    expect(targetDraft(null)).toBe("");
  });
});
