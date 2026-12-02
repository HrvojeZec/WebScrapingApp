import { LIMITS, PRODUCT_LINK_MESSAGE } from "@storeseeker/shared";
import { describe, expect, it } from "vitest";
import { linkAddedText, linkInputError } from "../link-input";

const LINKS_PRODUCT =
  "https://www.links.hr/hr/mobitel-samsung-galaxy-a27-5g-67-6gb-128gb-android-16-rozi-0103011711";

describe("linkInputError", () => {
  it("says nothing about an empty field until the form is sent", () => {
    expect(linkInputError("", false)).toBeNull();
    expect(linkInputError("   ", false)).toBeNull();
  });

  it("asks for a link once an empty form is sent", () => {
    expect(linkInputError("", true)).toBe(PRODUCT_LINK_MESSAGE);
  });

  it("names the three shops for a link of another site at once", () => {
    expect(linkInputError("https://www.example.com/proizvod/1", false)).toBe(PRODUCT_LINK_MESSAGE);
  });

  it("names the three shops for a shop page that is not a product", () => {
    expect(linkInputError("https://www.links.hr/hr/mobiteli-010301", true)).toBe(
      PRODUCT_LINK_MESSAGE,
    );
  });

  it("accepts a product link with tracking parameters and spaces around it", () => {
    expect(linkInputError(`  ${LINKS_PRODUCT}?utm_source=x#opis `, true)).toBeNull();
  });

  it("gives the same sentence for a link longer than the API takes", () => {
    const long = `${LINKS_PRODUCT}?q=${"a".repeat(LIMITS.linkUrlMax)}`;
    expect(linkInputError(long, true)).toBe(PRODUCT_LINK_MESSAGE);
  });
});

describe("linkAddedText", () => {
  it("says a known product is on the list", () => {
    expect(linkAddedText("item")).toBe("Proizvod je na listi želja.");
  });

  // The pending row appears below the field without a word, so the status says it
  it("says a new link waits for the worker and where it shows up", () => {
    expect(linkAddedText("job")).toBe(
      "Poveznica je dodana. Proizvod se pojavljuje ispod kad ga radnik dohvati.",
    );
  });
});
