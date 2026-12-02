import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { canonicalProductUrl } from "@storeseeker/shared";
import { parseListing } from "../parse-listing";
import { parseProduct, parseProductDetails } from "../parse-product";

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

describe("Harvey Norman parseProductDetails", () => {
  test("reads id, title and image of Galaxy A25", () => {
    expect(parseProductDetails(fixture("product-galaxy-a25"), A25_URL)).toEqual({
      externalId: "1489997",
      // The JSON-LD also names the seller ("Spletna trgovina Harvey Norman"); that is not the title
      title: "Mobitel Samsung Galaxy A25 - 6GB/128GB - Crni",
      imageUrl:
        "https://www.harveynorman.hr/media/catalog/product/cache/9b0fe0615541bd857d65f09bd3002c30/1/7/1720539_1_web.jpeg",
      priceCents: 32999,
      regularPriceCents: null,
      available: true,
      ean: "8806095152554",
    });
  });

  test("the title falls back to og:title without the heading", () => {
    const html = fixture("product-hisense-55a6s-sale").replace(
      /<h1 class="page-title">[\s\S]*?<\/h1>/,
      "",
    );

    expect(parseProductDetails(html, HISENSE_URL)?.title).toBe("4K LED TV HISENSE 55A6S");
  });

  test("page id equals the listing id", () => {
    const page = parseProductDetails(fixture("product-galaxy-a25"), A25_URL);
    const card = parseListing(
      fixture("mobiteli-p1"),
      "https://www.harveynorman.hr/mobiteli/smartphone/mobiteli",
    ).items.find((item) => item.externalId === page?.externalId);

    expect(card).toBeDefined();
    expect(canonicalProductUrl(card?.url ?? "")).toBe(A25_URL);
  });

  test("a top category page has no details", () => {
    expect(
      parseProductDetails(fixture("mobiteli-p1"), "https://www.harveynorman.hr/mobiteli"),
    ).toBeNull();
  });
});

test("a price check needs no title or id", () => {
  const html = fixture("product-galaxy-a25")
    .replace(/<h1 class="page-title">[\s\S]*?<\/h1>/, "")
    .replace(/<meta property="og:title"[^>]*>/, "")
    .replaceAll('data-product-id="1489997"', "")
    .replace('name="product" value="1489997"', "");

  expect(parseProductDetails(html, A25_URL)).toBeNull();
  expect(parseProduct(html, A25_URL)).toEqual({
    priceCents: 32999,
    regularPriceCents: null,
    available: true,
    ean: "8806095152554",
  });
});
