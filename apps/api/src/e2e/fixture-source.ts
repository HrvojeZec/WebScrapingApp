import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import path from "node:path";
import type { CategorySlug, ShopSlug } from "@storeseeker/shared";
import type { FetchOutcome } from "../scraping/http/polite-fetch";
import type { PageSource } from "../scraping/page-source";
import type { ShopAdapter } from "../scraping/shops/types";

const SHOPS_DIR = path.resolve(__dirname, "../scraping/shops");
// The categories with saved listing pages; konzole only at Links, so Harvey Norman gets a 404 and
// the first crawl of an added category ends partial
const SERVED_CATEGORIES: readonly CategorySlug[] = ["mobiteli", "televizori", "konzole"];
const NOT_FOUND = 404;

/** The product page the link spec pastes; no saved listing names it, so the worker adds it new. */
export const LINKED_PRODUCT_URL =
  "https://www.emmezeta.hr/trust-gxt391-thian-bezicne-gaming-slusalice-666171.html";
// The worker would read the page before the web's first poll; this keeps its pending row in view
const LINKED_PRODUCT_DELAY_MS = 1_500;

function fixturePath(slug: ShopSlug, name: string): string | null {
  const file = path.join(SHOPS_DIR, slug, "__fixtures__", `${name}.html`);
  return existsSync(file) ? file : null;
}

/**
 * Saved shop pages by URL (decision 4) and the one product page the link spec pastes; everything
 * else is a 404, so no request ever leaves.
 */
export function fixturePageMap(
  adapters: Partial<Record<ShopSlug, ShopAdapter>>,
): Map<string, string> {
  const pages = new Map<string, string>();
  for (const adapter of Object.values(adapters)) {
    for (const category of SERVED_CATEGORIES) {
      const listing = adapter.categories[category]?.[0];
      const first = fixturePath(adapter.slug, `${category}-p1`);
      if (!listing || !first) continue;
      pages.set(listing, first);
      // The saved last page stands in for page 2, so the listing ends after two requests
      const last = fixturePath(adapter.slug, `${category}-last`);
      if (last) pages.set(adapter.pageUrl(listing, 2), last);
    }
  }
  const linked = fixturePath("emmezeta", "product-trust-gxt391-sale");
  if (linked) pages.set(LINKED_PRODUCT_URL, linked);
  return pages;
}

/** Serves the saved pages as both the HTTP client and the browser of the E2E worker. */
export function createFixtureSource(pages: Map<string, string>): PageSource {
  return {
    async get(url, signal): Promise<FetchOutcome> {
      signal?.throwIfAborted();
      if (url === LINKED_PRODUCT_URL) await sleep(LINKED_PRODUCT_DELAY_MS, undefined, { signal });
      const file = pages.get(url);
      if (!file) return { kind: "error", status: NOT_FOUND, message: "no saved page for this URL" };
      return { kind: "ok", status: 200, url, html: await readFile(file, "utf8") };
    },
  };
}
