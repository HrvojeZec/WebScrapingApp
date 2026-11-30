import * as cheerio from "cheerio";
import { parsePriceCents } from "../../parse/price";
import type { ParsedProduct } from "../../types";
import type { ListingPage } from "../types";

const LISTING_CARD = ".products-wrapper .card.mobile-card[data-productid]";
const PAGE_PARAM = "pagenumber";

function absolute(href: string | undefined, pageUrl: string): string | null {
  if (!href) return null;
  try {
    return new URL(href, pageUrl).href;
  } catch {
    return null;
  }
}

// The pager's links point at the category without a page number and its buttons load
// /category/products, which robots.txt forbids, so the next page is built from data-page
function nextPageUrl(page: string | undefined, pageUrl: string): string | null {
  if (!page || !/^\d+$/.test(page)) return null;
  try {
    const url = new URL(pageUrl);
    url.searchParams.set(PAGE_PARAM, page);
    return url.href;
  } catch {
    return null;
  }
}

/** One page of a Links category, sold-out products included (their cart button is disabled). */
export function parseListing(html: string, pageUrl: string): ListingPage {
  const $ = cheerio.load(html);
  const items: ParsedProduct[] = [];
  const seen = new Set<string>();

  $(LISTING_CARD).each((_, element) => {
    const card = $(element);
    const externalId = card.attr("data-productid")?.trim();
    // The link's title is sometimes a tooltip ("Prikažite detalje za ..."); the heading is not
    const title = card.find("h3").first().text().replace(/\s+/g, " ").trim();
    const url = absolute(card.find("a.card-link").first().attr("href"), pageUrl);
    // Only the one-off price and the crossed-out one; .anchor-price is the 30-day reference price
    const priceCents = parsePriceCents(card.find(".product-price .active").first().text());
    // A card the layout changed under is skipped, so one odd card does not lose the whole page
    if (!externalId || !title || !url || priceCents === null || seen.has(externalId)) return;
    seen.add(externalId);

    const oldPriceCents = parsePriceCents(card.find(".product-price .inactive").first().text());
    items.push({
      externalId,
      title,
      url,
      imageUrl: absolute(card.find(".card-image-holder img").first().attr("src"), pageUrl),
      priceCents,
      regularPriceCents:
        oldPriceCents !== null && oldPriceCents > priceCents ? oldPriceCents : null,
      available: card.find(".btn-add-to-cart.btn-disabled").length === 0,
    });
  });

  return {
    items,
    nextPageUrl: nextPageUrl($(".pager .next-page a").first().attr("data-page"), pageUrl),
  };
}
