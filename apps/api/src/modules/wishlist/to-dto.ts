import type { WishlistItemDto } from "@storeseeker/shared";
import type { Types } from "mongoose";
import type { WishlistItemFields } from "../../db/models/wishlist-item";
import { toProductDto, type LeanProduct } from "../products/to-dto";

export type LeanWishlistItem = WishlistItemFields & { _id: Types.ObjectId };

export function toWishlistItemDto(
  item: LeanWishlistItem,
  product: LeanProduct,
  storeNames: Map<string, string>,
): WishlistItemDto {
  return {
    product: toProductDto(product, storeNames),
    targetPriceCents: item.targetPriceCents ?? null,
    addedPriceCents: item.addedPriceCents,
    addedAt: item.createdAt.toISOString(),
    source: item.source ?? "search",
  };
}
