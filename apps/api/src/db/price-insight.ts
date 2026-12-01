import { LIMITS } from "@storeseeker/shared";
import { discountPercent } from "./discount";

const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_MS = LIMITS.lowestPriceWindowDays * DAY_MS;

export type PriceSample = {
  priceCents: number;
  regularPriceCents: number | null;
  observedAt: Date;
};

/** A sale judged against the lowest price of the 30 days before it (the EU Omnibus rule). */
export type SaleCheck = {
  /** The shop's regular price is above the lowest price of the 30 days before the sale */
  inflated: boolean;
  referencePriceCents: number;
  realDiscountPercent: number;
};

export type PriceInsight = {
  lowest30dCents: number;
  historySince: Date;
  saleCheck: SaleCheck | null;
};

function isSale(point: PriceSample): boolean {
  return point.regularPriceCents !== null && point.regularPriceCents > point.priceCents;
}

// History has a point only when the price changes, so the last point at or before the start
// of the window is the price that was valid then and counts too
function lowestInWindow(points: PriceSample[], end: Date): number {
  const start = end.getTime() - WINDOW_MS;
  let lowest = Infinity;
  for (const [index, point] of points.entries()) {
    const next = points[index + 1];
    const stillValidAtStart = next === undefined || next.observedAt.getTime() > start;
    if (stillValidAtStart) lowest = Math.min(lowest, point.priceCents);
  }
  return lowest;
}

/**
 * points: ascending by observedAt; the last one is the current price. Null unless the current
 * price is a sale and the history starts at least 30 days before the sale did: with less, the
 * lowest price before it is not known, and no verdict beats a wrong one.
 */
export function saleCheck(points: PriceSample[]): SaleCheck | null {
  const current = points.at(-1);
  if (current === undefined || !isSale(current)) return null;

  let saleStart = points.length - 1;
  while (saleStart > 0 && isSale(points[saleStart - 1]!)) saleStart -= 1;
  const startedAt = points[saleStart]!.observedAt;
  if (startedAt.getTime() - points[0]!.observedAt.getTime() < WINDOW_MS) return null;

  const referencePriceCents = lowestInWindow(points.slice(0, saleStart), startedAt);
  return {
    inflated: current.regularPriceCents! > referencePriceCents,
    referencePriceCents,
    realDiscountPercent: discountPercent(current.priceCents, referencePriceCents),
  };
}

/** points: ascending by observedAt, at least one; the last one is the current price. */
export function priceInsight(points: PriceSample[], now: Date): PriceInsight {
  const first = points[0];
  if (first === undefined) throw new Error("priceInsight needs at least one price point");

  return {
    lowest30dCents: lowestInWindow(points, now),
    historySince: first.observedAt,
    saleCheck: saleCheck(points),
  };
}
