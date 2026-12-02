import { readFileSync } from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import { describe, expect, test } from "vitest";
import { parseListing } from "../parse-listing";

// Saved 30.11.2026 with scrape:live-check from /hr/mobiteli-010301 (page 1 and the last, page 4)
// and /hr/televizori-020101 (one page)
const FIXTURES = path.resolve(__dirname, "../__fixtures__");
const PAGE_URL = "https://www.links.hr/hr/mobiteli-010301";
const CARD = ".card.mobile-card[data-productid]";

function fixture(name: string): string {
  return readFileSync(path.join(FIXTURES, `${name}.html`), "utf8");
}

describe("Links parseListing", () => {
  const firstPage = parseListing(fixture("mobiteli-p1"), PAGE_URL);

  test("reads every product card of a page", () => {
    expect(firstPage.items).toHaveLength(64);
  });

  test("reads the shop's product ID, title, absolute links and prices of a card", () => {
    expect(firstPage.items[0]).toEqual({
      externalId: "145403",
      title: 'Mobitel HONOR 90 5G, 6.7", 8GB, 256GB, Android 13, zeleni',
      url: "https://www.links.hr/hr/mobitel-honor-90-5g-67-8gb-256gb-android-13-zeleni-010301527",
      imageUrl:
        "https://www.links.hr/images/thumbs/0271842_mobitel-honor-90-5g-67-8gb-256gb-android-13-zeleni_415.jpg",
      priceCents: 48_999,
      regularPriceCents: 54_999,
      available: true,
    });
  });

  test("the title is the card's heading, not the link's tooltip", () => {
    // The tooltip of this card says "Prikažite detalje za Mobitel SOLANA Seeker, ..."
    const titles = firstPage.items.map((item) => item.title);
    expect(titles).toContain('Mobitel SOLANA Seeker, 6.36", 8GB, 128GB, sivi');
    expect(titles.some((title) => title.startsWith("Prikažite"))).toBe(false);
  });

  test("a card with one photo instead of a slider still has its image", () => {
    expect(firstPage.items.find((item) => item.externalId === "176095")?.imageUrl).toBe(
      "https://www.links.hr/images/thumbs/0372661_mobitel-xiaomi-18-pro-12gb-512gb-android-16-crveni_415.jpg",
    );
  });

  test("the 30-day reference price is not read as the regular price", () => {
    // Card shows 1.449,99 € and 1.479,99 €, and "Cijena na 10.9.2026: 1.476,54 €" below them
    expect(firstPage.items.find((item) => item.externalId === "173465")).toMatchObject({
      priceCents: 144_999,
      regularPriceCents: 147_999,
    });
  });

  test("a product without a crossed-out price has no regular price", () => {
    const regular = firstPage.items.filter((item) => item.regularPriceCents === null);
    expect(regular).toHaveLength(37);
    const sales = firstPage.items.filter((item) => item.regularPriceCents !== null);
    for (const sale of sales) expect(sale.regularPriceCents).toBeGreaterThan(sale.priceCents);
  });

  test("a product whose cart button is disabled is unavailable", () => {
    const unavailable = firstPage.items.filter((item) => !item.available);
    expect(unavailable.map((item) => item.externalId).sort()).toEqual([
      "167818",
      "167820",
      "167824",
    ]);
    expect(unavailable[0].priceCents).toBeGreaterThan(0);
  });

  test("the next page is an absolute ?pagenumber= URL on the shop's origin", () => {
    // The pager's href has no page number; it is in data-page
    expect(firstPage.nextPageUrl).toBe("https://www.links.hr/hr/mobiteli-010301?pagenumber=2");
  });

  test("the last page has no next page", () => {
    const last = parseListing(fixture("mobiteli-last"), `${PAGE_URL}?pagenumber=4`);
    expect(last.items).toHaveLength(19);
    expect(last.nextPageUrl).toBeNull();
  });

  test("a category that fits on one page has no pager and no next page", () => {
    // Links sold only 10 TVs on 30.11.2026
    const tvs = parseListing(fixture("televizori-p1"), "https://www.links.hr/hr/televizori-020101");
    expect(tvs.items).toHaveLength(10);
    expect(tvs.nextPageUrl).toBeNull();
  });

  test("the next page of page 2 replaces the page number", () => {
    const $ = cheerio.load(fixture("mobiteli-p1"));
    $(".pager .next-page a").attr("data-page", "3");
    const { nextPageUrl } = parseListing($.html(), `${PAGE_URL}?pagenumber=2`);
    expect(nextPageUrl).toBe("https://www.links.hr/hr/mobiteli-010301?pagenumber=3");
  });

  test("skips a card without a price instead of failing", () => {
    const $ = cheerio.load(fixture("mobiteli-p1"));
    $(CARD).first().find(".product-price").remove();
    const { items } = parseListing($.html(), PAGE_URL);
    expect(items).toHaveLength(63);
    expect(items.map((item) => item.externalId)).not.toContain("145403");
  });

  test("a card listed twice on a page is read once", () => {
    const $ = cheerio.load(fixture("mobiteli-p1"));
    const grid = $(".products-wrapper .product-grid");
    grid.append($(CARD).first().clone());
    const { items } = parseListing($.html(), PAGE_URL);
    expect(items).toHaveLength(64);
  });

  test("an empty page has no items and no next page", () => {
    expect(parseListing("", PAGE_URL)).toEqual({ items: [], nextPageUrl: null });
  });
});

// Saved 2.12.2026 with scrape:live-check, page 1 of the first listing of each extra category
describe("Links parseListing of the extra categories", () => {
  test.each([
    ["mreza", "/hr/routeri-011303", 64, true],
    ["monitori", "/hr/monitori-010601", 64, true],
    ["pametni-satovi", "/hr/pametni-satovi-060100", 80, true],
    ["konzole", "/hr/igrace-konzole-011101", 8, false],
  ] as const)("parses the %s listing of links", (slug, listingPath, count, hasNext) => {
    const pageUrl = `https://www.links.hr${listingPath}`;
    const { items, nextPageUrl } = parseListing(fixture(`${slug}-p1`), pageUrl);
    expect(items).toHaveLength(count);
    for (const item of items) {
      expect(item.externalId).toMatch(/^\d+$/);
      expect(item.priceCents).toBeGreaterThan(0);
      expect(new URL(item.url).origin).toBe("https://www.links.hr");
    }
    expect(nextPageUrl).toBe(hasNext ? `${pageUrl}?pagenumber=2` : null);
  });
});
