import type { Types } from "mongoose";
import { LIMITS, type WishlistItemBody, type WishlistItemDto } from "@storeseeker/shared";
import { Product } from "../../db/models/product";
import { WishlistItem } from "../../db/models/wishlist-item";
import { AppError, notFound } from "../../http/errors";
import type { LeanProduct } from "../products/to-dto";
import { enabledStores } from "../stores/stores.service";
import { toWishlistItemDto, type LeanWishlistItem } from "./to-dto";

const wishlistFull = () =>
  new AppError(
    409,
    "wishlist_full",
    `Lista želja je puna: najviše ${LIMITS.wishlistMax} proizvoda. Makni nešto pa dodaj ovaj.`,
  );

type Position = { createdAt: Date; _id: Types.ObjectId };

/**
 * Items whose product still exists in an enabled store. With `upTo`, only the items added up to
 * that one, so of two items added at once only the later one finds itself over the limit.
 */
async function countVisible(
  userId: Types.ObjectId,
  storeSlugs: string[],
  upTo?: Position,
): Promise<number> {
  const addedUpTo = upTo
    ? {
        $or: [
          { createdAt: { $lt: upTo.createdAt } },
          { createdAt: upTo.createdAt, _id: { $lte: upTo._id } },
        ],
      }
    : {};
  const items = await WishlistItem.find({ userId, ...addedUpTo }, { productId: 1 }).lean();
  return Product.countDocuments({
    _id: { $in: items.map((item) => item.productId) },
    storeSlug: { $in: storeSlugs },
  });
}

/** Newest first, without items whose product is gone or belongs to a disabled store. */
export async function listWishlist(userId: Types.ObjectId): Promise<WishlistItemDto[]> {
  const items = await WishlistItem.find({ userId })
    .sort({ createdAt: -1, _id: -1 })
    .lean<LeanWishlistItem[]>();
  if (items.length === 0) return [];
  const stores = await enabledStores();
  const products = await Product.find({
    _id: { $in: items.map((item) => item.productId) },
    storeSlug: { $in: [...stores.keys()] },
  }).lean<LeanProduct[]>();
  const byId = new Map(products.map((product) => [product._id.toHexString(), product]));
  return items.flatMap((item) => {
    const product = byId.get(item.productId.toHexString());
    return product ? [toWishlistItemDto(item, product, stores)] : [];
  });
}

/**
 * Adds the product or updates its item. Without `targetPriceCents` the target price stays, and
 * null clears it. 404 for a product that is not shown, 409 when the visible items are full.
 */
export async function saveWishlistItem(
  userId: Types.ObjectId,
  productId: Types.ObjectId,
  body: WishlistItemBody,
): Promise<{ item: WishlistItemDto; created: boolean }> {
  const stores = await enabledStores();
  const storeSlugs = [...stores.keys()];
  const product = await Product.findOne({
    _id: productId,
    storeSlug: { $in: storeSlugs },
  }).lean<LeanProduct>();
  if (!product) throw notFound("Ovaj proizvod ne postoji ili više nije dostupan.");

  const onList = await WishlistItem.exists({ userId, productId });
  if (!onList && (await countVisible(userId, storeSlugs)) >= LIMITS.wishlistMax) {
    throw wishlistFull();
  }

  const target = body.targetPriceCents;
  const update =
    target === undefined
      ? { $setOnInsert: { addedPriceCents: product.priceCents, targetPriceCents: null } }
      : {
          $set: { targetPriceCents: target },
          $setOnInsert: { addedPriceCents: product.priceCents },
        };
  const result = await WishlistItem.findOneAndUpdate({ userId, productId }, update, {
    upsert: true,
    new: true,
    includeResultMetadata: true,
  }).lean<{ value: LeanWishlistItem; lastErrorObject?: { updatedExisting?: boolean } }>();
  const item = result.value;
  const created = result.lastErrorObject?.updatedExisting !== true;

  // The check above races with a concurrent add, so a new item counts again once it is written
  if (created && (await countVisible(userId, storeSlugs, item)) > LIMITS.wishlistMax) {
    await WishlistItem.deleteOne({ _id: item._id });
    throw wishlistFull();
  }
  return { item: toWishlistItemDto(item, product, stores), created };
}

export async function removeWishlistItem(
  userId: Types.ObjectId,
  productId: Types.ObjectId,
): Promise<void> {
  await WishlistItem.deleteOne({ userId, productId });
}
