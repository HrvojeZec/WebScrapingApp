import { z } from "zod";
import type { ProductDto } from "./api.js";
import type { ApiErrorCode } from "./errors.js";
import { LIMITS } from "./limits.js";
import { productLinkSchema } from "./product-links.js";
import type { JobStatus } from "./statuses.js";

/** How an item got on the list: the heart on a product, or a pasted link ("Po poveznici"). */
export const WISHLIST_SOURCES = ["search", "link"] as const;
export type WishlistSource = (typeof WISHLIST_SOURCES)[number];

const CENTS_PER_EURO = 100;
export const TARGET_PRICE_MIN_CENTS = CENTS_PER_EURO;
export const TARGET_PRICE_MAX_CENTS = LIMITS.priceFilterMaxEuros * CENTS_PER_EURO;

const euros = (cents: number) => new Intl.NumberFormat("hr-HR").format(cents / CENTS_PER_EURO);

export const targetPriceCentsSchema = z
  .number("Ciljna cijena mora biti broj.")
  .int("Ciljna cijena mora biti u cijelim centima.")
  .min(TARGET_PRICE_MIN_CENTS, `Ciljna cijena mora biti barem ${euros(TARGET_PRICE_MIN_CENTS)} €.`)
  .max(
    TARGET_PRICE_MAX_CENTS,
    `Ciljna cijena može biti najviše ${euros(TARGET_PRICE_MAX_CENTS)} €.`,
  );

/**
 * `PUT /api/wishlist/:productId`. Without `targetPriceCents` an item keeps its target price, and
 * null clears it. A request without a body arrives as undefined, so it counts as `{}`.
 */
export const wishlistItemBodySchema = z.preprocess(
  (body) => body ?? {},
  z.object({ targetPriceCents: targetPriceCentsSchema.nullable().optional() }),
);
export type WishlistItemBody = z.infer<typeof wishlistItemBodySchema>;

/** `addedPriceCents` is the price when the product was added, the base for price alerts. */
export type WishlistItemDto = {
  product: ProductDto;
  targetPriceCents: number | null;
  addedPriceCents: number;
  addedAt: string;
  source: WishlistSource;
};
/** Newest first; items of disabled stores are left out and do not count towards `max`. */
export type WishlistDto = { items: WishlistItemDto[]; max: number };
export type WishlistItemResponse = { item: WishlistItemDto };

/** `POST /api/wishlist/links`. */
export const productLinkBodySchema = z.object({ url: productLinkSchema });
export type ProductLinkBody = z.infer<typeof productLinkBodySchema>;

/**
 * A pasted link waiting for the worker, or one that failed in the last day. `error` says why it
 * failed; `queuePosition` counts the jobs ahead of it and is null once it is no longer queued.
 */
export type LinkJobDto = {
  id: string;
  url: string;
  status: JobStatus;
  queuePosition: number | null;
  error: ApiErrorCode | null;
  createdAt: string;
  workerOnline: boolean;
};
/** 201/200 with the item when the product is already known, 202 with the queued job otherwise. */
export type ProductLinkResponse = { item: WishlistItemDto } | { job: LinkJobDto };
/** `GET /api/wishlist/links/pending`: newest first. */
export type PendingLinksDto = { jobs: LinkJobDto[] };
