import { toSearchText, type ShopSlug } from "@storeseeker/shared";
import type { ProductDetails } from "../scraping/types";
import { PricePoint } from "./models/price-point";
import { Product, type ProductDocument } from "./models/product";
import { priceUpdate } from "./price-update";
import { productIdentity } from "./product-identity";
import { saveProductCheck } from "./save-product-check";

/**
 * Saves a product page read from a pasted link. A product a listing already saved (same shop and
 * id) gets the same price update as a wishlist check, and keeps the listing's title, URL and
 * categories. A new one has no category until a crawl lists it.
 */
export async function saveLinkedProduct(
  storeSlug: ShopSlug,
  details: ProductDetails,
  url: string,
  now: Date,
): Promise<ProductDocument> {
  const existing = await Product.findOne({ storeSlug, externalId: details.externalId }, { _id: 1 });
  if (existing) {
    await saveProductCheck(existing._id, { status: "ok", page: details }, now);
    return (await Product.findById(existing._id))!;
  }

  const { set } = priceUpdate(undefined, details, now);
  // One worker writes products, so no crawl can insert the same id between the find and here
  const product = await Product.create({
    storeSlug,
    externalId: details.externalId,
    title: details.title,
    searchText: toSearchText(details.title),
    ...productIdentity(details.title),
    categories: [],
    url,
    imageUrl: details.imageUrl,
    currency: "EUR",
    firstSeenAt: now,
    priceCheckedAt: now,
    ...set,
  });
  await PricePoint.create({
    productId: product._id,
    priceCents: details.priceCents,
    regularPriceCents: details.regularPriceCents,
    observedAt: now,
  });
  return product;
}
