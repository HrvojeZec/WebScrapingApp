import { discountPercent } from "./discount";
import type { ProductFields } from "./models/product";

/** Prices and availability as a listing card or a product page shows them right now. */
export type ObservedPrice = {
  priceCents: number;
  regularPriceCents: number | null;
  available: boolean;
  ean?: string;
};

export type PriceUpdate = {
  set: Partial<ProductFields>;
  /** priceCents changed, so previousPriceCents and priceChangedAt move */
  priceChanged: boolean;
  /** A new PricePoint is due: a new product, or a change of either price */
  pointChanged: boolean;
};

/** One rule for crawls and product checks, so both write the same history. */
export function priceUpdate(
  before: { priceCents: number; regularPriceCents?: number | null } | undefined,
  observed: ObservedPrice,
  seenAt: Date,
): PriceUpdate {
  const priceChanged = before !== undefined && before.priceCents !== observed.priceCents;
  const pointChanged =
    before === undefined ||
    priceChanged ||
    (before.regularPriceCents ?? null) !== observed.regularPriceCents;

  const set: Partial<ProductFields> = {
    priceCents: observed.priceCents,
    regularPriceCents: observed.regularPriceCents,
    discountPercent: discountPercent(observed.priceCents, observed.regularPriceCents),
    available: observed.available,
    lastSeenAt: seenAt,
  };
  // A page without an EAN says nothing about it, so the saved one stays
  if (observed.ean !== undefined) set.ean = observed.ean;
  if (priceChanged) {
    set.previousPriceCents = before.priceCents;
    set.priceChangedAt = seenAt;
  }
  return { set, priceChanged, pointChanged };
}
