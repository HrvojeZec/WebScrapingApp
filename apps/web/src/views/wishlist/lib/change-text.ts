import type { PriceChange } from "@/entities/wishlist/lib/price-change";
import { formatPercentChange, formatPriceChange } from "@/shared/lib/format";

/** `−101,00 € (−10,1 %)`, or null when the price has not moved since it was added. */
export function changeText({ cents, percent, direction }: PriceChange): string | null {
  if (direction === "same") return null;
  return `${formatPriceChange(cents)} (${formatPercentChange(percent)})`;
}
