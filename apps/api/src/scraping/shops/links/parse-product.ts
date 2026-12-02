import * as cheerio from "cheerio";
import { normalizeEan } from "../../parse/ean";
import { cleanText, openGraph, openGraphImage } from "../../parse/meta";
import { parsePriceCents } from "../../parse/price";
import { pricePart } from "../../parse/price-part";
import type { ProductDetails, ProductPage } from "../../types";

const PRODUCT = ".row.product-details[data-productid]";
const MAIN_BOX = ".product-details-wrapper";
// The microdata block is a sibling of the product's markup, not inside it
const PRODUCT_MICRODATA = "#product-details-form > [itemtype$='schema.org/Product']";

/**
 * A Links product page (nopCommerce), sold-out products included (their cart button is disabled).
 * `data-productid` is the same id the listing cards carry.
 */
export function parseProductDetails(html: string, pageUrl: string): ProductDetails | null {
  const $ = cheerio.load(html);
  const product = $(PRODUCT).first();
  const productId = product.attr("data-productid")?.trim();
  if (!productId || !/^\d+$/.test(productId)) return null;

  const title = cleanText($("h1").first().text()) ?? openGraph($, "og:title");
  if (!title) return null;

  const box = product.find(MAIN_BOX).first();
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
    externalId: productId,
    title,
    imageUrl: openGraphImage($, pageUrl),
    priceCents,
    regularPriceCents: oldPriceCents !== null && oldPriceCents > priceCents ? oldPriceCents : null,
    available: box.find(".btn-add-to-cart.btn-disabled").length === 0,
    ...(ean ? { ean } : {}),
  };
}

/** The price part of the page, for the wishlist's price checks. */
export function parseProduct(html: string, pageUrl: string): ProductPage | null {
  return pricePart(parseProductDetails(html, pageUrl));
}
