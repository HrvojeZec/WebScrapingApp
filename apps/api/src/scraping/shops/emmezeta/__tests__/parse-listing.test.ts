import { readFileSync } from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import { describe, expect, test } from "vitest";
import { parseListing } from "../parse-listing";

// Rendered in headless Chrome and saved 30.11.2026 with scrape:live-check from
// /multimedija/televizori/led-lcd-i-oled-tv.html (page 1 and the last, page 8) and
// /multimedija/informatika/slusalice-za-pc.html (one page)
const FIXTURES = path.resolve(__dirname, "../__fixtures__");
const PAGE_URL = "https://www.emmezeta.hr/multimedija/televizori/led-lcd-i-oled-tv.html";
const CARD = ".products .product-item";

function fixture(name: string): string {
  return readFileSync(path.join(FIXTURES, `${name}.html`), "utf8");
}

describe("Emmezeta parseListing", () => {
  const firstPage = parseListing(fixture("televizori-p1"), PAGE_URL);

  test("reads every product card of a page", () => {
    expect(firstPage.items).toHaveLength(36);
  });

  test("reads the shop's code, title, absolute links and the price everyone pays", () => {
    // The card also shows "Klub -33%" 899,99 €, which only logged-in members get in the cart
    expect(firstPage.items[0]).toEqual({
      externalId: "696831",
      title: 'TCL 75C6K(75"/189cm) 4K UHD QD-Mini LED 144Hz Google TV smart TV',
      url: "https://www.emmezeta.hr/tcl-75c6k-75-189cm-4k-uhd-qd-mini-led-144hz-google-tv-smart-tv-696831.html",
      imageUrl: "https://s3.emmezeta.hr/media/catalog/product/6/9/696831-1771322918.jpeg.webp",
      priceCents: 135_199,
      regularPriceCents: null,
      available: true,
    });
  });

  test("a Klub price is never the price or a sale", () => {
    // 31 of 36 cards on page 1 have a Klub price below the regular one
    for (const item of firstPage.items) expect(item.regularPriceCents).toBeNull();
    expect(firstPage.items.find((item) => item.externalId === "696821")?.priceCents).toBe(99_999);
  });

  test("a clearance price is a sale for everyone, with the regular price crossed out", () => {
    const headsets = parseListing(
      fixture("slusalice-pc-p1"),
      "https://www.emmezeta.hr/multimedija/informatika/slusalice-za-pc.html",
    );
    expect(headsets.items.find((item) => item.externalId === "666171")).toMatchObject({
      priceCents: 5_499,
      regularPriceCents: 6_899,
      available: true,
    });
    const sales = headsets.items.filter((item) => item.regularPriceCents !== null);
    expect(sales.map((item) => item.externalId).sort()).toEqual([
      "645620",
      "653366",
      "659062",
      "666171",
    ]);
    for (const sale of sales) expect(sale.regularPriceCents).toBeGreaterThan(sale.priceCents);
  });

  test("the price on a past date is not read as the regular price", () => {
    // "Cijena na 10.9.2026: 8,99 €" sits under 13,99 € and the clearance price 8,99 €
    const headsets = parseListing(fixture("slusalice-pc-p1"), PAGE_URL);
    expect(headsets.items.find((item) => item.externalId === "659062")).toMatchObject({
      priceCents: 899,
      regularPriceCents: 1_399,
    });
  });

  test("a product whose cart button is disabled is unavailable", () => {
    // Every card on the last page says "Nije na zalihi"; one of them is on clearance
    const last = parseListing(fixture("televizori-last"), `${PAGE_URL}?p=8`);
    expect(last.items).toHaveLength(6);
    for (const item of last.items) expect(item.available).toBe(false);
    expect(last.items.find((item) => item.externalId === "676018")).toMatchObject({
      priceCents: 49_999,
      regularPriceCents: 79_999,
    });
  });

  test("a product without the in-stock label but with a cart button is available", () => {
    // 727438 and 720581 ship later, so they have no "Odmah dostupno" label, but can be bought
    const later = firstPage.items.filter((item) => ["727438", "720581"].includes(item.externalId));
    expect(later).toHaveLength(2);
    for (const item of later) expect(item.available).toBe(true);
    expect(firstPage.items.every((item) => item.available)).toBe(true);
  });

  test("the next page is an absolute ?p= URL, as the pager's anchors have no href", () => {
    expect(firstPage.nextPageUrl).toBe(`${PAGE_URL}?p=2`);
  });

  test("the last page has no next page", () => {
    expect(parseListing(fixture("televizori-last"), `${PAGE_URL}?p=8`).nextPageUrl).toBeNull();
  });

  test("a category that fits on one page has no pager and no next page", () => {
    const headsets = parseListing(fixture("slusalice-pc-p1"), PAGE_URL);
    expect(headsets.items).toHaveLength(12);
    expect(headsets.nextPageUrl).toBeNull();
  });

  test("the next page follows the pager's current page and replaces ?p=", () => {
    const $ = cheerio.load(fixture("televizori-p1"));
    $(".pagination [aria-current='page']").text("2");
    const { nextPageUrl } = parseListing($.html(), `${PAGE_URL}?p=2`);
    expect(nextPageUrl).toBe(`${PAGE_URL}?p=3`);
  });

  test("skips a card without a price instead of failing", () => {
    const $ = cheerio.load(fixture("televizori-p1"));
    $(CARD).first().find(".product-item__price-box").remove();
    const { items } = parseListing($.html(), PAGE_URL);
    expect(items).toHaveLength(35);
    expect(items.map((item) => item.externalId)).not.toContain("696831");
  });

  test("a card listed twice on a page is read once", () => {
    const $ = cheerio.load(fixture("televizori-p1"));
    $(CARD).parent().append($(CARD).first().clone());
    expect(parseListing($.html(), PAGE_URL).items).toHaveLength(36);
  });

  test("an empty page has no items and no next page", () => {
    expect(parseListing("", PAGE_URL)).toEqual({ items: [], nextPageUrl: null });
  });
});

// Rendered in headless Chrome and saved 2.12.2026 with scrape:live-check, page 1 of each extra
// category Emmezeta has
describe("Emmezeta parseListing of the extra categories", () => {
  test.each([
    ["monitori", "/multimedija/informatika/racunalni-monitori.html", 6, false],
    ["pametni-satovi", "/multimedija/dodaci/pametni-satovi.html", 36, true],
  ] as const)("parses the %s listing of emmezeta", (slug, listingPath, count, hasNext) => {
    const pageUrl = `https://www.emmezeta.hr${listingPath}`;
    const { items, nextPageUrl } = parseListing(fixture(`${slug}-p1`), pageUrl);
    expect(items).toHaveLength(count);
    for (const item of items) {
      expect(item.externalId).toMatch(/^\d+$/);
      expect(item.priceCents).toBeGreaterThan(0);
      expect(new URL(item.url).origin).toBe("https://www.emmezeta.hr");
    }
    expect(nextPageUrl).toBe(hasNext ? `${pageUrl}?p=2` : null);
  });
});
