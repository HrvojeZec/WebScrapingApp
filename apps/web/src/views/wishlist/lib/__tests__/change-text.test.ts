import { describe, expect, it } from "vitest";
import { changeText } from "../change-text";

const NBSP = " ";

describe("changeText", () => {
  it("says how far the price fell or rose since it was added", () => {
    expect(changeText({ cents: -10100, percent: -10.1, direction: "down" })).toBe(
      `−101,00${NBSP}€ (−10,1${NBSP}%)`,
    );
    expect(changeText({ cents: 4000, percent: 5, direction: "up" })).toBe(
      `+40,00${NBSP}€ (+5${NBSP}%)`,
    );
  });

  it("says nothing when the price is the same", () => {
    expect(changeText({ cents: 0, percent: 0, direction: "same" })).toBeNull();
  });
});
