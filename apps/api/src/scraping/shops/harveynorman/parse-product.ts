import * as cheerio from "cheerio";
import { normalizeEan } from "../../parse/ean";
import { cleanText, openGraph, openGraphImage } from "../../parse/meta";
import type { ProductDetails, ProductPage } from "../../types";
import { priceOf } from "./parse-listing";

const PRODUCT_MAIN = ".product-info-main";
// The product's own price box; options further down (insurance, installation) have prices too
const PRICE_BOX = `${PRODUCT_MAIN} .product-info-price`;
const TITLE = ".page-title [itemprop='name'], .page-title .base";
const SCHEMA_IN_STOCK = /schema\.org\/(?:InStock|LimitedAvailability|OnlineOnly|PreOrder)$/;

type LdOffer = { price?: unknown; availability?: unknown };

// The JSON-LD Product's offer; a block that is not valid JSON is skipped, never thrown
function ldOffer($: cheerio.CheerioAPI): LdOffer | null {
  for (const element of $("script[type='application/ld+json']").toArray()) {
    try {
      const data = JSON.parse($(element).text()) as { "@type"?: unknown; offers?: unknown };
      if (data["@type"] !== "Product") continue;
      const offer: unknown = Array.isArray(data.offers) ? data.offers[0] : data.offers;
      if (offer && typeof offer === "object") return offer as LdOffer;
    } catch {
      continue;
    }
  }
  return null;
}

function ldPriceCents(offer: LdOffer | null): number | null {
  const amount = Number(offer?.price);
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : null;
}

function readPrices($: cheerio.CheerioAPI): ProductPage | null {
  if ($(PRODUCT_MAIN).length === 0) return null;

  const offer = ldOffer($);
  const priceCents =
    ldPriceCents(offer) ?? priceOf($(`${PRICE_BOX} [data-price-type="finalPrice"]`).first());
  if (priceCents === null) return null;

  const oldPriceCents = priceOf($(`${PRICE_BOX} [data-price-type="oldPrice"]`).first());
  const availability = offer?.availability;
  const ean = normalizeEan($("[data-flix-ean]").first().attr("data-flix-ean"));
  return {
    priceCents,
    regularPriceCents: oldPriceCents !== null && oldPriceCents > priceCents ? oldPriceCents : null,
    // The cart button is disabled until the page's scripts run, so it says nothing here
    available: typeof availability === "string" ? SCHEMA_IN_STOCK.test(availability) : true,
    ...(ean ? { ean } : {}),
  };
}

/** A Harvey Norman product page (Magento): JSON-LD first, then the page's own price box. */
export function parseProduct(html: string, _pageUrl: string): ProductPage | null {
  return readPrices(cheerio.load(html));
}

/**
 * The same page for a pasted link. A top category (`/mobiteli`) has the same URL shape but no
 * .product-info-main, so it is null.
 */
export function parseProductDetails(html: string, pageUrl: string): ProductDetails | null {
  const $ = cheerio.load(html);
  const page = readPrices($);
  if (!page) return null;

  // The listing card's product-item-info_<id>; the add-to-cart form carries it too
  const externalId =
    $(`${PRICE_BOX} [data-product-id]`).first().attr("data-product-id")?.trim() ||
    $("form#product_addtocart_form input[name='product']").first().attr("value")?.trim();
  // The JSON-LD also has the seller's name ("Spletna trgovina Harvey Norman"), so not from there
  const title = cleanText($(TITLE).first().text()) ?? openGraph($, "og:title");
  if (!externalId || !/^\d+$/.test(externalId) || !title) return null;
  return { externalId, title, imageUrl: openGraphImage($, pageUrl), ...page };
}
