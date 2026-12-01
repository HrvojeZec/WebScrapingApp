import { describe, expect, it } from "vitest";
import { LIMITS } from "@storeseeker/shared";
import { ABOUT_TEXT } from "../constants";

describe("ABOUT_TEXT", () => {
  // The page must not promise more than the worker does
  it("names the limit of product pages one wishlist check opens", () => {
    expect(ABOUT_TEXT.rulesSchedule).toContain(`najviše ${LIMITS.priceCheckProductsMax}`);
  });
});
