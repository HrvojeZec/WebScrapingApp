import { describe, expect, test } from "vitest";
import { Product } from "../product";

// What a shop's listing gives us, and nothing more (#50, docs/data-sources.md)
const FROM_THE_SHOP = [
  "storeSlug", // which shop, set by the crawl
  "externalId", // the shop's own product id from the card
  "title",
  "url",
  "imageUrl", // a link to the shop's image; the file is never copied
  "priceCents",
  "regularPriceCents", // the crossed-out price
  "available",
  "ean", // only when the listing shows it
];

// Worked out by StoreSeeker from the fields above or from its own crawls
const DERIVED = [
  "searchText", // title without diacritics (toSearchText)
  "matchKey", // normalized title (product-identity.ts)
  "brand", // first word of the title (product-identity.ts)
  "categories", // the listings the crawl found it in
  "discountPercent", // from priceCents and regularPriceCents
  "currency", // always EUR
  "previousPriceCents", // the price before the last change
  "priceChangedAt",
  "firstSeenAt",
  "lastSeenAt",
  "priceCheckedAt", // when the wishlist job last read the product's own page
];

describe("Product schema", () => {
  // A new field (a description, a copied image, a rating) must fail here and be decided on first
  test("stores only the allowed fields", () => {
    const paths = Object.keys(Product.schema.paths).filter(
      (path) => path !== "_id" && path !== "__v",
    );
    expect(paths.sort()).toEqual([...FROM_THE_SHOP, ...DERIVED].sort());
  });
});
