import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { parseProduct } from "../parse-product";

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
