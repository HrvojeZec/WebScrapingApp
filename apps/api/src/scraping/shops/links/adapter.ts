import type { ShopAdapter } from "../types";
import { parseListing } from "./parse-listing";
import { parseProduct, parseProductDetails } from "./parse-product";

const ORIGIN = "https://www.links.hr";

// nopCommerce with prices in the initial HTML, so no browser is needed. robots.txt allows the
// category pages and ?pagenumber=, but not /category/products, which the pager buttons call
export const linksAdapter: ShopAdapter = {
  slug: "links",
  origin: ORIGIN,
  fetchMethod: "http",
  categories: {
    mobiteli: [`${ORIGIN}/hr/mobiteli-010301`],
    laptopi: [`${ORIGIN}/hr/laptopi-010101`],
    televizori: [`${ORIGIN}/hr/televizori-020101`],
    tableti: [`${ORIGIN}/hr/tableti-010401`],
    // Audio headphones and PC headsets are two listings
    slusalice: [`${ORIGIN}/hr/audio-slusalice-020204`, `${ORIGIN}/hr/slusalice-010706`],
    // Routers, then mesh systems and Wi-Fi extenders
    mreza: [`${ORIGIN}/hr/routeri-011303`, `${ORIGIN}/hr/pojacivaci-wifi-mreze-011304`],
    monitori: [`${ORIGIN}/hr/monitori-010601`],
    "pametni-satovi": [`${ORIGIN}/hr/pametni-satovi-060100`],
    // Not /hr/konzole-0801: it is the parent listing and also holds controllers and games
    konzole: [`${ORIGIN}/hr/igrace-konzole-011101`],
  },
  parseListing,
  parseProduct,
  parseProductDetails,
  pageUrl(listingUrl, page) {
    const url = new URL(listingUrl);
    url.searchParams.set("pagenumber", String(page));
    return url.href;
  },
};
