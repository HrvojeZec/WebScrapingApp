import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import { categorySlugSchema, shopSlugSchema, type ShopSlug } from "@storeseeker/shared";
import { fixtureName } from "../scraping/fixtures/fixture-name";
import { trimHtml } from "../scraping/fixtures/trim";
import { createBrowserSource } from "../scraping/browser/browser-source";
import { launchPuppeteer } from "../scraping/browser/puppeteer-port";
import { createPoliteFetch, type FetchOutcome } from "../scraping/http/polite-fetch";
import { botUserAgent } from "../scraping/http/user-agent";
import { SHOP_ADAPTERS } from "../scraping/shops/registry";

// One real page load (plus robots.txt) of one listing or one product page, run by hand, never from
// tests or CI. A browser shop's listing opens headless Chrome, which is closed again before the
// script ends; product pages always go over HTTP, as in the worker
const USAGE = [
  "Usage: npm run scrape:live-check -w @storeseeker/api -- <shop> <category> [--list=N] [--page=N] [--save[=name]]",
  "       npm run scrape:live-check -w @storeseeker/api -- <shop> --url=<listing-url> [--page=N] [--save[=name]]",
  "       npm run scrape:live-check -w @storeseeker/api -- <shop> --product=<url> [--save[=name]]",
].join("\n");

// Page parts the parser never reads; without them a fixture is about 80 kB instead of 400 kB
const FIXTURE_DROP: Record<ShopSlug, string[]> = {
  harveynorman: ["header", ".nav-sections", ".sidebar", "footer"],
  // Each card has a slider of up to six photos; the parser reads only the first
  links: [
    "header",
    "#side-menu",
    ".side-2",
    ".product-selectors",
    ".footer-overlap",
    "footer",
    ".swiper-slide:not(:first-child)",
    ".product-decorations",
  ],
  // Promo blocks, filters, and the guarantees, document links and second photo of each card
  emmezeta: [
    "header",
    ".menu-navbar",
    ".pagebuilder",
    ".columns__left",
    "footer",
    ".product-item__top-line__guarantees-container",
    ".product-item__compare-link",
    ".product-item__favorite-link",
    ".product-item__hover-image",
    ".product-document-links",
    ".lastPrice30 .toolTip",
  ],
};

// Product pages: header, menus, footer, galleries and carousels of other products
const PRODUCT_FIXTURE_DROP: Record<ShopSlug, string[]> = {
  harveynorman: [
    "header",
    ".nav-sections",
    "footer",
    ".product.media",
    ".block.related",
    ".block.upsell",
    ".block.crosssell",
  ],
  links: ["header", "#side-menu", ".footer-overlap", "footer", ".gallery", ".swiper"],
  emmezeta: ["header", ".menu-navbar", "footer", ".product-gallery", ".pagebuilder"],
};

// JSON-LD has Harvey Norman's price and availability; its EAN is on an empty loader script
function keepProductScript(_text: string, attributes: Record<string, string>): boolean {
  return attributes.type === "application/ld+json" || "data-flix-ean" in attributes;
}

function fixtureHtml(html: string, shop: ShopSlug, kind: "listing" | "product"): string {
  const $ = cheerio.load(html);
  const drop = kind === "listing" ? FIXTURE_DROP[shop] : PRODUCT_FIXTURE_DROP[shop];
  for (const selector of drop) $(selector).remove();
  return kind === "listing" ? trimHtml($.html()) : trimHtml($.html(), keepProductScript);
}

function saveFixture(shop: ShopSlug, name: string, html: string, kind: "listing" | "product") {
  const dir = path.resolve(__dirname, "../scraping/shops", shop, "__fixtures__");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${name}.html`);
  const trimmed = fixtureHtml(html, shop, kind);
  writeFileSync(file, trimmed);
  console.log(`saved ${file} (${Buffer.byteLength(trimmed)} bytes)`);
}

// Only a page of the shop itself, so the script cannot be pointed at another site
function shopUrl(value: string | true | undefined, origin: string): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.origin === origin ? url.href : null;
  } catch {
    return null;
  }
}

async function productCheck(shop: ShopSlug, flags: string[]) {
  const adapter = SHOP_ADAPTERS[shop];
  const url = shopUrl(flagValue(flags, "product"), adapter.origin);
  const saveFlag = flagValue(flags, "save");
  const saveName = saveFlag === undefined ? null : fixtureName(saveFlag, "product");
  if (url === null || (saveFlag !== undefined && saveName === null)) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }

  const outcome = await createPoliteFetch({ userAgent: botUserAgent() }).get(url);
  console.log(`GET ${url} (http)`);
  if (outcome.kind !== "ok") {
    console.log(JSON.stringify(outcome));
    process.exitCode = 1;
    return;
  }
  console.log(`200 ${outcome.url} (${Buffer.byteLength(outcome.html)} bytes)`);
  if (saveName !== null) saveFixture(shop, saveName, outcome.html, "product");
  console.log(JSON.stringify(adapter.parseProductDetails(outcome.html, outcome.url)));
}

function flagValue(flags: string[], name: string): string | true | undefined {
  const flag = flags.find((arg) => arg === `--${name}` || arg.startsWith(`--${name}=`));
  if (!flag) return undefined;
  return flag.includes("=") ? flag.slice(flag.indexOf("=") + 1) : true;
}

// A missing flag means 1; anything but a whole number from 1 up is a usage error
function positiveInt(value: string | true | undefined): number | null {
  if (value === undefined) return 1;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 ? number : null;
}

async function main() {
  const args = process.argv.slice(2);
  const flags = args.filter((arg) => arg.startsWith("--"));
  const [shopArg, categoryArg] = args.filter((arg) => !arg.startsWith("--"));
  const shop = shopSlugSchema.safeParse(shopArg);
  if (shop.success && flagValue(flags, "product") !== undefined && categoryArg === undefined) {
    await productCheck(shop.data, flags);
    return;
  }
  // --url= reads a listing the adapter does not have yet, e.g. while choosing a new category
  const urlFlag = flagValue(flags, "url");
  const category = urlFlag === undefined ? categorySlugSchema.safeParse(categoryArg) : null;
  const page = positiveInt(flagValue(flags, "page"));
  const list = positiveInt(flagValue(flags, "list"));
  let firstPageUrl: string | null | undefined;
  if (shop.success && urlFlag !== undefined && categoryArg === undefined) {
    firstPageUrl = shopUrl(urlFlag, SHOP_ADAPTERS[shop.data].origin);
  } else if (shop.success && category?.success && list !== null) {
    firstPageUrl = SHOP_ADAPTERS[shop.data].categories[category.data]?.[list - 1];
  }
  if (!shop.success || !firstPageUrl || page === null) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const saveFlag = flagValue(flags, "save");
  const listingName = category?.success ? category.data : "listing";
  const saveName = saveFlag === undefined ? null : fixtureName(saveFlag, `${listingName}-p${page}`);
  if (saveFlag !== undefined && saveName === null) {
    console.error("--save=<name>: use only letters, digits and dashes.");
    process.exitCode = 1;
    return;
  }

  const adapter = SHOP_ADAPTERS[shop.data];
  const url = page > 1 ? adapter.pageUrl(firstPageUrl, page) : firstPageUrl;
  const userAgent = botUserAgent();
  const polite = createPoliteFetch({ userAgent });
  let outcome: FetchOutcome;
  if (adapter.fetchMethod === "browser") {
    const browser = createBrowserSource({ gate: polite, launch: launchPuppeteer, userAgent });
    try {
      outcome = await browser.get(url, undefined, adapter.browser);
    } finally {
      await browser.close();
    }
  } else {
    outcome = await polite.get(url);
  }
  console.log(`GET ${url} (${adapter.fetchMethod})`);
  if (outcome.kind !== "ok") {
    console.log(JSON.stringify(outcome));
    process.exitCode = 1;
    return;
  }
  console.log(`200 ${outcome.url} (${Buffer.byteLength(outcome.html)} bytes)`);

  if (saveName !== null) saveFixture(shop.data, saveName, outcome.html, "listing");

  const { items, nextPageUrl } = adapter.parseListing(outcome.html, outcome.url);
  console.log(`items: ${items.length}, next: ${nextPageUrl ?? "none"}`);
  for (const item of items.slice(0, 3)) console.log(JSON.stringify(item));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
