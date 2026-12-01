import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { parseProduct } from "../parse-product";

// Saved 1.12.2026 with scrape:live-check --product: a phone at its regular price and a TV on sale
const FIXTURES = path.resolve(__dirname, "../__fixtures__");
const A25_URL = "https://www.harveynorman.hr/mobitel-samsung-galaxy-a25-6gb-128gb-crni";
const HISENSE_URL = "https://www.harveynorman.hr/4k-led-tv-hisense-55a6s";
const LD_AVAILABILITY = '"availability":"http:\\/\\/schema.org\\/InStock"';

function fixture(name: string): string {
  return readFileSync(path.join(FIXTURES, `${name}.html`), "utf8");
}

describe("Harvey Norman parseProduct", () => {
  test("reads the price, availability and EAN of a product at its regular price", () => {
    expect(parseProduct(fixture("product-galaxy-a25"), A25_URL)).toEqual({
      priceCents: 32999,
      regularPriceCents: null,
      available: true,
      ean: "8806095152554",
    });
  });

  test("reads the crossed-out price of a product on sale", () => {
    expect(parseProduct(fixture("product-hisense-55a6s-sale"), HISENSE_URL)).toEqual({
      priceCents: 38900,
      regularPriceCents: 49900,
      available: true,
      ean: "6942351430447",
    });
  });

  test("a product the JSON-LD marks out of stock is unavailable", () => {
    const html = fixture("product-galaxy-a25");
    expect(html).toContain(LD_AVAILABILITY);
    const soldOut = html.replace(LD_AVAILABILITY, LD_AVAILABILITY.replace("InStock", "OutOfStock"));

    expect(parseProduct(soldOut, A25_URL)?.available).toBe(false);
  });

  test("broken JSON-LD falls back to the price on the page", () => {
    const html = fixture("product-hisense-55a6s-sale").replace('"@type":"Product",', '"@type":');

    expect(parseProduct(html, HISENSE_URL)).toEqual({
      priceCents: 38900,
      regularPriceCents: 49900,
      available: true,
      ean: "6942351430447",
    });
  });

  test("an EAN with a wrong check digit is left out", () => {
    const html = fixture("product-galaxy-a25").replace(
      'data-flix-ean="8806095152554"',
      'data-flix-ean="8806095152555"',
    );

    expect(parseProduct(html, A25_URL)).not.toHaveProperty("ean");
  });

  test("a listing page is not a product page", () => {
    expect(
      parseProduct(
        fixture("mobiteli-p1"),
        "https://www.harveynorman.hr/mobiteli/smartphone/mobiteli",
      ),
    ).toBeNull();
  });
});
