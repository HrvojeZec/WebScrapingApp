import * as cheerio from "cheerio";
import { normalizeEan } from "../../parse/ean";
import { cleanText, openGraph, openGraphImage } from "../../parse/meta";
import { parsePriceCents } from "../../parse/price";
import type { ProductDetails, ProductPage } from "../../types";

const PRODUCT = ".row.product-details[data-productid]";
const MAIN_BOX = ".product-details-wrapper";
// The microdata block is a sibling of the product's markup, not inside it
const PRODUCT_MICRODATA = "#product-details-form > [itemtype$='schema.org/Product']";

// The price box is keyed by the product id, so the id is the one thing both parts need
function productIdOf($: cheerio.CheerioAPI): string | null {
  const productId = $(PRODUCT).first().attr("data-productid")?.trim();
  return productId && /^\d+$/.test(productId) ? productId : null;
}

function readPrices($: cheerio.CheerioAPI, productId: string): ProductPage | null {
  const box = $(PRODUCT).first().find(MAIN_BOX).first();
  // itemprop="price" is the regular price, not the one shown; .anchor-price is the 30-day
  // reference price. Only the shown price and the crossed-out one are read
  const priceCents = parsePriceCents(box.find(`.prices .price-value-${productId}`).first().text());
  if (priceCents === null) return null;

  const oldPriceCents = parsePriceCents(box.find(".prices .old-price").first().text());
  // A showroom item's gtin is "LDU", which normalizeEan drops
  const ean = normalizeEan(
    $(`${PRODUCT_MICRODATA} > meta[itemprop='gtin']`).first().attr("content"),
  );
  return {
    priceCents,
    regularPriceCents: oldPriceCents !== null && oldPriceCents > priceCents ? oldPriceCents : null,
    available: box.find(".btn-add-to-cart.btn-disabled").length === 0,
    ...(ean ? { ean } : {}),
  };
}

/** A Links product page (nopCommerce), sold-out products included (their cart button is disabled). */
export function parseProduct(html: string, _pageUrl: string): ProductPage | null {
  const $ = cheerio.load(html);
  const productId = productIdOf($);
  return productId === null ? null : readPrices($, productId);
}

/** The same page for a pasted link; `data-productid` is the id the listing cards carry. */
export function parseProductDetails(html: string, pageUrl: string): ProductDetails | null {
  const $ = cheerio.load(html);
  const productId = productIdOf($);
  if (productId === null) return null;

  const page = readPrices($, productId);
  const title = cleanText($("h1").first().text()) ?? openGraph($, "og:title");
  if (!page || !title) return null;
  return { externalId: productId, title, imageUrl: openGraphImage($, pageUrl), ...page };
}
