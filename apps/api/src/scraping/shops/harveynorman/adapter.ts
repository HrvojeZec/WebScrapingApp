import type { ShopAdapter } from "../types";
import { parseListing } from "./parse-listing";
import { parseProduct, parseProductDetails } from "./parse-product";

const ORIGIN = "https://www.harveynorman.hr";

// Plain HTML (Magento), so no browser is needed. robots.txt allows these paths and ?p=
export const harveyNormanAdapter: ShopAdapter = {
  slug: "harveynorman",
  origin: ORIGIN,
  fetchMethod: "http",
  categories: {
    // Not /mobiteli/smartphone: it also lists cases and chargers. iPhones have their own listing
    mobiteli: [
      `${ORIGIN}/mobiteli/smartphone/mobiteli`,
      `${ORIGIN}/mobiteli/apple-smartphone/mobiteli`,
    ],
    laptopi: [`${ORIGIN}/informatika/laptopi`],
    televizori: [`${ORIGIN}/televizori-i-audio/televizori`],
    tableti: [`${ORIGIN}/informatika/tableti-i-e-citaci/tableti`],
    slusalice: [`${ORIGIN}/mobiteli/slusalice`],
    mreza: [
      `${ORIGIN}/informatika/mrezna-oprema/usmjerivaci`,
      `${ORIGIN}/informatika/mrezna-oprema/mesh`,
    ],
    monitori: [`${ORIGIN}/informatika/monitori`],
    // Apple Watch has its own listing, as iPhones do
    "pametni-satovi": [
      `${ORIGIN}/mobiteli/pametni-satovi-i-narukvice/pametni-satovi`,
      `${ORIGIN}/informatika/apple/apple-watch`,
    ],
    konzole: [
      `${ORIGIN}/informatika/games-hub/igrace-konzole-i-dodaci/igrace-konzole`,
      `${ORIGIN}/informatika/games-hub/igrace-konzole-i-dodaci/rucne-igrace-konzole`,
    ],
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
