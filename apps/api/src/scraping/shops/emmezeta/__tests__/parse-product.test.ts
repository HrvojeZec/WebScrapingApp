import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { canonicalProductUrl } from "@storeseeker/shared";
import { parseListing } from "../parse-listing";
import { parseProduct, parseProductDetails } from "../parse-product";

// Saved 1.12.2026 with scrape:live-check --product (plain HTTP: the page is rendered on the
// server): headphones on clearance, a TV with only a Klub price off, and a sold-out TV
const FIXTURES = path.resolve(__dirname, "../__fixtures__");
const ORIGIN = "https://www.emmezeta.hr";

function fixture(name: string): string {
  return readFileSync(path.join(FIXTURES, `${name}.html`), "utf8");
}

describe("Emmezeta parseProduct", () => {
  test("the clearance price is the price and the regular price is crossed out", () => {
    expect(
      parseProduct(
        fixture("product-trust-gxt391-sale"),
        `${ORIGIN}/trust-gxt391-thian-bezicne-gaming-slusalice-666171.html`,
      ),
    ).toEqual({ priceCents: 5499, regularPriceCents: 6899, available: true });
  });

  test("a Klub price is never read", () => {
    // The page offers 719,99 € to logged-in members only
    expect(
      parseProduct(
        fixture("product-tcl-65c6k"),
        `${ORIGIN}/tcl-65c6k-65-164cm-4k-uhd-mini-led-144hz-google-smart-tv-696821.html`,
      ),
    ).toEqual({ priceCents: 99999, regularPriceCents: null, available: true });
  });

  test("a product that cannot be put in the cart is unavailable", () => {
    expect(
      parseProduct(
        fixture("product-sony-sold-out"),
        `${ORIGIN}/sony-kd55x75wlpaep-ultra-hd-dled-tv-676018.html`,
      ),
    ).toEqual({ priceCents: 49999, regularPriceCents: 79999, available: false });
  });

  test("a listing page is not a product page", () => {
    expect(
      parseProduct(
        fixture("televizori-p1"),
        `${ORIGIN}/multimedija/televizori/led-lcd-i-oled-tv.html`,
      ),
    ).toBeNull();
  });
});

const TRUST_URL = `${ORIGIN}/trust-gxt391-thian-bezicne-gaming-slusalice-666171.html`;
const TCL_URL = `${ORIGIN}/tcl-65c6k-65-164cm-4k-uhd-mini-led-144hz-google-smart-tv-696821.html`;

describe("Emmezeta parseProductDetails", () => {
  test("reads id, title and image of Trust GXT391", () => {
    expect(parseProductDetails(fixture("product-trust-gxt391-sale"), TRUST_URL)).toEqual({
      externalId: "666171",
      title: "Trust GXT391 THIAN bežične gaming slušalice",
      imageUrl:
        "https://s3.emmezeta.hr/media/catalog/product/6/6/666171-trust-gxt391-thian-gaming-bezicne-slusalice-za-ps4-ps5_1.jpg",
      priceCents: 5499,
      regularPriceCents: 6899,
      available: true,
    });
  });

  test("the title falls back to og:title without the shop's name", () => {
    const html = fixture("product-tcl-65c6k").replace(/<h1 class="product__name">[^<]*<\/h1>/, "");

    expect(parseProductDetails(html, TCL_URL)?.title).toBe(
      'TCL 65C6K (65"/164cm) 4K UHD mini LED 144Hz Google Smart TV',
    );
  });

  test("page id equals the listing id", () => {
    const page = parseProductDetails(fixture("product-trust-gxt391-sale"), TRUST_URL);
    const card = parseListing(
      fixture("slusalice-pc-p1"),
      `${ORIGIN}/multimedija/informatika/slusalice-za-pc.html`,
    ).items.find((item) => item.externalId === page?.externalId);

    expect(card).toBeDefined();
    expect(canonicalProductUrl(card?.url ?? "")).toBe(TRUST_URL);
  });

  test("a listing page has no details", () => {
    expect(
      parseProductDetails(
        fixture("televizori-p1"),
        `${ORIGIN}/multimedija/televizori/led-lcd-i-oled-tv.html`,
      ),
    ).toBeNull();
  });
});

test("a price check needs no title or SKU", () => {
  const html = fixture("product-trust-gxt391-sale")
    .replace(/<h1 class="product__name">[^<]*<\/h1>/, "")
    .replace(/<meta[^>]*property="og:title"[^>]*>/, "")
    .replace(/itemprop="sku">666171/, 'itemprop="sku">');

  expect(parseProductDetails(html, TRUST_URL)).toBeNull();
  expect(parseProduct(html, TRUST_URL)).toEqual({
    priceCents: 5499,
    regularPriceCents: 6899,
    available: true,
  });
});
