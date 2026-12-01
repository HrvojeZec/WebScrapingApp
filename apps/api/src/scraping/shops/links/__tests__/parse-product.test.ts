import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { parseProduct } from "../parse-product";

// Saved 1.12.2026 with scrape:live-check --product: a showroom phone on sale, a phone at its
// regular price and a sold-out phone
const FIXTURES = path.resolve(__dirname, "../__fixtures__");
const ORIGIN = "https://www.links.hr";

function fixture(name: string): string {
  return readFileSync(path.join(FIXTURES, `${name}.html`), "utf8");
}

describe("Links parseProduct", () => {
  test("reads the shown price and the crossed-out one, not the microdata price", () => {
    // itemprop="price" says 1059.99, the regular price; the page shows 899,99 €
    expect(
      parseProduct(
        fixture("product-iphone-16-showroom-sale"),
        `${ORIGIN}/hr/izlozbeni-mobitel-apple-iphone-16-61-8gb-128gb-ios-plavi-0103011074`,
      ),
    ).toEqual({ priceCents: 89999, regularPriceCents: 105999, available: true });
  });

  test("a showroom item's gtin (LDU) is no EAN", () => {
    const page = parseProduct(
      fixture("product-iphone-16-showroom-sale"),
      `${ORIGIN}/hr/izlozbeni-mobitel-apple-iphone-16-61-8gb-128gb-ios-plavi-0103011074`,
    );

    expect(page).not.toHaveProperty("ean");
  });

  test("reads the EAN, and not the 30-day reference price", () => {
    // .anchor-price on this page is 299,99 €, lower than the price itself
    expect(
      parseProduct(
        fixture("product-galaxy-a27"),
        `${ORIGIN}/hr/mobitel-samsung-galaxy-a27-5g-67-6gb-128gb-android-16-rozi-0103011711`,
      ),
    ).toEqual({
      priceCents: 30999,
      regularPriceCents: null,
      available: true,
      ean: "8806099353599",
    });
  });

  test("a sold-out product keeps its price and is unavailable", () => {
    expect(
      parseProduct(
        fixture("product-redmi-15c-sold-out"),
        `${ORIGIN}/hr/mobitel-xiaomi-redmi-15c-69-4gb-128gb-android-15-plavi-0103011407`,
      ),
    ).toEqual({
      priceCents: 12899,
      regularPriceCents: null,
      available: false,
      ean: "6932554455392",
    });
  });

  test("a listing page is not a product page", () => {
    expect(parseProduct(fixture("mobiteli-p1"), `${ORIGIN}/hr/mobiteli-010301`)).toBeNull();
  });
});
