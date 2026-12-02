import type { ShopAdapter } from "../types";
import { parseListing } from "./parse-listing";
import { parseProduct, parseProductDetails } from "./parse-product";

const ORIGIN = "https://www.emmezeta.hr";

// Magento PWA: the listing is filled by POST /graphql after the scripts run, so it needs a
// browser. robots.txt allows everything, and the prices need no host besides www.emmezeta.hr
export const emmezetaAdapter: ShopAdapter = {
  slug: "emmezeta",
  origin: ORIGIN,
  fetchMethod: "browser",
  browser: { waitForSelector: ".products .product-item .base-currency-price" },
  // The shop sells no phones, laptops or tablets
  categories: {
    televizori: [`${ORIGIN}/multimedija/televizori/led-lcd-i-oled-tv.html`],
    // Audio headphones and PC headsets are two listings
    slusalice: [
      `${ORIGIN}/multimedija/audio/slusalice.html`,
      `${ORIGIN}/multimedija/informatika/slusalice-za-pc.html`,
    ],
    monitori: [`${ORIGIN}/multimedija/informatika/racunalni-monitori.html`],
    "pametni-satovi": [`${ORIGIN}/multimedija/dodaci/pametni-satovi.html`],
  },
  parseListing,
  parseProduct,
  parseProductDetails,
  pageUrl(listingUrl, page) {
    const url = new URL(listingUrl);
    url.searchParams.set("p", String(page));
    return url.href;
  },
};
