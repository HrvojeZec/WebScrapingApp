import * as cheerio from "cheerio";
import { parsePriceCents } from "../../parse/price";
import type { ParsedProduct } from "../../types";
import type { ListingPage } from "../types";

const LISTING_CARD = ".products .product-item";
const PAGE_PARAM = "p";
const PRICE = ".base-currency-price";
// The price everyone pays online, and a clearance price that is also for everyone. A Klub price
// (.simple_loyalty) is taken off in the cart for logged-in members only, so it is never read
const REGULAR_PRICE = `.simple_regular ${PRICE}`;
const CLEARANCE_PRICE = `.simple_clearance ${PRICE}`;

function absolute(href: string | undefined, pageUrl: string): string | null {
  if (!href) return null;
  try {
    return new URL(href, pageUrl).href;
  } catch {
    return null;
  }
}

// The pager's anchors have no href (the app changes the page in script), so the next page is the
// current one plus one, unless the "Next page" arrow is disabled
function nextPageUrl($: cheerio.CheerioAPI, pageUrl: string): string | null {
  const next = $(".pagination a[aria-label='Next page']").first();
  if (next.length === 0 || next.attr("aria-disabled") === "true") return null;
  const current = $(".pagination [aria-current='page']").first().text().trim();
  if (!/^\d+$/.test(current)) return null;
  try {
    const url = new URL(pageUrl);
    url.searchParams.set(PAGE_PARAM, String(Number(current) + 1));
    return url.href;
  } catch {
    return null;
  }
}

/** One rendered page of an Emmezeta category, sold-out products included (cart disabled). */
export function parseListing(html: string, pageUrl: string): ListingPage {
  const $ = cheerio.load(html);
  const items: ParsedProduct[] = [];
  const seen = new Set<string>();

  $(LISTING_CARD).each((_, element) => {
    const card = $(element);
    // "Kod: 696831", the same code that ends the product's URL
    const externalId = /\d+/.exec(card.find(".product-item__sku").first().text())?.[0];
    const title = card.find(".product-item__name").first().text().replace(/\s+/g, " ").trim();
    const url = absolute(card.find("a[href$='.html']").first().attr("href"), pageUrl);
    const regularCents = parsePriceCents(card.find(REGULAR_PRICE).first().text());
    const clearanceCents = parsePriceCents(card.find(CLEARANCE_PRICE).first().text());
    const prices = [regularCents, clearanceCents].filter((cents) => cents !== null);
    // A card the layout changed under is skipped, so one odd card does not lose the whole page
    if (!externalId || !title || !url || prices.length === 0 || seen.has(externalId)) return;
    seen.add(externalId);

    const priceCents = Math.min(...prices);
    items.push({
      externalId,
      title,
      url,
      imageUrl: absolute(card.find("img.product-item__image").first().attr("src"), pageUrl),
      priceCents,
      // .anchor-prices ("Cijena na <date>") is a legal reference price, not the crossed-out one
      regularPriceCents: regularCents !== null && regularCents > priceCents ? regularCents : null,
      // "Odmah dostupno" marks only stock on hand; products shipped later can still be bought
      available: card.find(".product-item__cart-button:not([disabled])").length > 0,
    });
  });

  return { items, nextPageUrl: nextPageUrl($, pageUrl) };
}
