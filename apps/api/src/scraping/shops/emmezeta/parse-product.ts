import * as cheerio from "cheerio";
import { parsePriceCents } from "../../parse/price";
import type { ProductPage } from "../../types";

// The sidebar has one copy of the prices; the header repeats them for small and large screens
const SIDEBAR = ".product-sidebar";
const PRICE = ".base-currency-price";
// The same prices as on the listing: a Klub price (.simple_loyalty) is for members only
const REGULAR_PRICE = `.sidebar-price .simple_regular ${PRICE}`;
const CLEARANCE_PRICE = `.sidebar-price .simple_clearance ${PRICE}`;

/**
 * An Emmezeta product page. The listing needs a browser, but the product page is rendered on the
 * server, so plain HTML has the prices and the cart button. The shop shows no EAN.
 */
export function parseProduct(html: string, _pageUrl: string): ProductPage | null {
  const $ = cheerio.load(html);
  const sidebar = $(SIDEBAR).first();
  if (sidebar.length === 0) return null;

  const regularCents = parsePriceCents(sidebar.find(REGULAR_PRICE).first().text());
  const clearanceCents = parsePriceCents(sidebar.find(CLEARANCE_PRICE).first().text());
  const prices = [regularCents, clearanceCents].filter((cents) => cents !== null);
  if (prices.length === 0) return null;

  const priceCents = Math.min(...prices);
  return {
    priceCents,
    regularPriceCents: regularCents !== null && regularCents > priceCents ? regularCents : null,
    // A sold-out product has a disabled "Nedostupno u Web shopu" button instead
    available: sidebar.find(".sidebar-add-product-submit:not([disabled])").length > 0,
  };
}
