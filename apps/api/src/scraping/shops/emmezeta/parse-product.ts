import * as cheerio from "cheerio";
import { parsePriceCents } from "../../parse/price";
import { cleanText, openGraph, openGraphImage } from "../../parse/meta";
import { pricePart } from "../../parse/price-part";
import type { ProductDetails, ProductPage } from "../../types";

// The sidebar has one copy of the prices; the header repeats them for small and large screens
const SIDEBAR = ".product-sidebar";
const PRICE = ".base-currency-price";
const SKU = ".product-sidebar__code[itemprop='sku']";
const TITLE = "h1.product__name";
const SHOP_TITLE_SUFFIX = / \| Emmezeta webshop$/;
// The same prices as on the listing: a Klub price (.simple_loyalty) is for members only
const REGULAR_PRICE = `.sidebar-price .simple_regular ${PRICE}`;
const CLEARANCE_PRICE = `.sidebar-price .simple_clearance ${PRICE}`;

/**
 * An Emmezeta product page. The listing needs a browser, but the product page is rendered on the
 * server, so plain HTML has the prices and the cart button. The shop shows no EAN. The SKU in the
 * sidebar is the listing card's id and the number at the end of the URL.
 */
export function parseProductDetails(html: string, pageUrl: string): ProductDetails | null {
  const $ = cheerio.load(html);
  const sidebar = $(SIDEBAR).first();
  if (sidebar.length === 0) return null;

  const externalId = /\d+/.exec(sidebar.find(SKU).first().text())?.[0];
  if (!externalId) return null;

  const title =
    cleanText($(TITLE).first().text()) ??
    cleanText(openGraph($, "og:title")?.replace(SHOP_TITLE_SUFFIX, ""));
  if (!title) return null;

  const regularCents = parsePriceCents(sidebar.find(REGULAR_PRICE).first().text());
  const clearanceCents = parsePriceCents(sidebar.find(CLEARANCE_PRICE).first().text());
  const prices = [regularCents, clearanceCents].filter((cents) => cents !== null);
  if (prices.length === 0) return null;

  const priceCents = Math.min(...prices);
  return {
    externalId,
    title,
    imageUrl: openGraphImage($, pageUrl),
    priceCents,
    regularPriceCents: regularCents !== null && regularCents > priceCents ? regularCents : null,
    // A sold-out product has a disabled "Nedostupno u Web shopu" button instead
    available: sidebar.find(".sidebar-add-product-submit:not([disabled])").length > 0,
  };
}

/** The price part of the page, for the wishlist's price checks. */
export function parseProduct(html: string, pageUrl: string): ProductPage | null {
  return pricePart(parseProductDetails(html, pageUrl));
}
