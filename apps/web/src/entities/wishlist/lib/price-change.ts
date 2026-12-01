import type { WishlistItemDto } from "@storeseeker/shared";
import { PERCENT, PERCENT_DECIMALS_FACTOR } from "../model/constants";

export type PriceChange = { cents: number; percent: number; direction: "down" | "up" | "same" };

/** How the price moved since the product was added to the list; the percent has one decimal. */
export function priceChange({ product, addedPriceCents }: WishlistItemDto): PriceChange {
  const cents = product.priceCents - addedPriceCents;
  const percent =
    addedPriceCents === 0
      ? 0
      : Math.round((cents / addedPriceCents) * PERCENT * PERCENT_DECIMALS_FACTOR) /
        PERCENT_DECIMALS_FACTOR;
  const direction = cents < 0 ? "down" : cents > 0 ? "up" : "same";
  // -0 would print as "−0"
  return { cents, percent: percent === 0 ? 0 : percent, direction };
}

/** The product can be bought at or below the target price. */
export function targetReached({ product, targetPriceCents }: WishlistItemDto): boolean {
  return targetPriceCents !== null && product.available && product.priceCents <= targetPriceCents;
}
