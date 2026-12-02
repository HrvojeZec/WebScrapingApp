import type { FilterQuery } from "mongoose";
import { LIMITS, toSearchText } from "@storeseeker/shared";
import type { ProductFields } from "../../db/models/product";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Products that lists of products may show. One no category lists (added by link) leaves them
 * once nothing has confirmed its price for LIMITS.linkProductStaleDays; its page and wishlist
 * item stay. $nor, because search terms use $and and same-product matches $or.
 */
export function listedProducts(now: Date): FilterQuery<ProductFields> {
  const staleBefore = new Date(now.getTime() - LIMITS.linkProductStaleDays * DAY_MS);
  return { $nor: [{ categories: { $size: 0 }, lastSeenAt: { $lt: staleBefore } }] };
}

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function searchWords(q: string): string[] {
  return toSearchText(q).split(" ").filter(Boolean);
}

/** Where the first word of q starts in searchText; $indexOfCP takes it literally. */
export function relevanceRank(q: string) {
  return { $indexOfCP: ["$searchText", searchWords(q)[0] ?? ""] };
}

/** Every word of q, as a literal, somewhere in searchText: "galax" finds "Galaxy". */
export function searchTermsMatch(q: string): FilterQuery<ProductFields> {
  return {
    $and: searchWords(q).map((word) => ({ searchText: { $regex: escapeRegExp(word) } })),
  };
}
