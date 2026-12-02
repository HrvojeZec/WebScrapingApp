import type { StoreDto, StoreSlug } from "@storeseeker/shared";
import { formatDayTime } from "@/shared/lib/format";

export type StoreFreshnessLine = { storeSlug: StoreSlug; name: string; text: string };

/** How old each store's prices are, as the results page writes it after "Cijene osvježene:". */
export function storeFreshness(stores: StoreDto[], now: Date): StoreFreshnessLine[] {
  return stores.map((store) => ({
    storeSlug: store.slug,
    name: store.name,
    text: store.lastCrawledAt ? formatDayTime(store.lastCrawledAt, now) : "još nije osvježeno",
  }));
}
