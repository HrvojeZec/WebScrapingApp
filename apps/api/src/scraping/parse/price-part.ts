import type { ProductDetails, ProductPage } from "../types";

/** What a price check needs from a product page; parseProduct returns only this. */
export function pricePart(details: ProductDetails | null): ProductPage | null {
  if (!details) return null;
  const { priceCents, regularPriceCents, available, ean } = details;
  return { priceCents, regularPriceCents, available, ...(ean ? { ean } : {}) };
}
