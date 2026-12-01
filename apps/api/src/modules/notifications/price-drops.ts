import type { Types } from "mongoose";
import { Notification, type NotificationDocument } from "../../db/models/notification";
import { Product } from "../../db/models/product";
import { WishlistItem } from "../../db/models/wishlist-item";
import type { LeanProduct } from "../products/to-dto";
import { enabledStores } from "../stores/stores.service";

const PERCENT = 100;
// A drop smaller than 1 % is noise, not news
const MIN_DROP_PERCENT = 1;

/**
 * The alert rule (plan v0.5, decision 7): an available product at least 1 % below the baseline,
 * and at or below the target price when the item has one.
 */
export function isPriceDrop(input: {
  priceCents: number;
  available: boolean;
  baselineCents: number;
  targetPriceCents: number | null;
}): boolean {
  if (!input.available) return false;
  // Whole numbers only, so 99 001 against 100 000 is not rounded into a drop
  if (input.priceCents * PERCENT > input.baselineCents * (PERCENT - MIN_DROP_PERCENT)) return false;
  return input.targetPriceCents === null || input.priceCents <= input.targetPriceCents;
}

export type CreatedNotification = {
  userId: Types.ObjectId;
  notification: NotificationDocument;
  product: LeanProduct;
};

/**
 * One notification per visible wishlist item (product exists, store enabled) whose current price
 * dropped. It reads the current price, so a drop the category crawl saved counts as well.
 */
export async function createPriceDropNotifications(now: Date): Promise<CreatedNotification[]> {
  const items = await WishlistItem.find(
    {},
    { userId: 1, productId: 1, targetPriceCents: 1, addedPriceCents: 1, notifiedPriceCents: 1 },
  ).lean();
  if (items.length === 0) return [];
  const stores = await enabledStores();
  const products = await Product.find({
    _id: { $in: items.map((item) => item.productId) },
    storeSlug: { $in: [...stores.keys()] },
  }).lean<LeanProduct[]>();
  const byId = new Map(products.map((product) => [product._id.toHexString(), product]));

  const created: CreatedNotification[] = [];
  for (const item of items) {
    const product = byId.get(item.productId.toHexString());
    if (!product) continue;
    const notifiedPriceCents = item.notifiedPriceCents ?? null;
    const baselineCents = notifiedPriceCents ?? item.addedPriceCents;
    const targetPriceCents = item.targetPriceCents ?? null;
    const drop = isPriceDrop({
      priceCents: product.priceCents,
      available: product.available,
      baselineCents,
      targetPriceCents,
    });
    if (!drop) continue;

    // Only the run that still sees the old baseline moves it, so two runs give one notification
    const moved = await WishlistItem.updateOne(
      { _id: item._id, notifiedPriceCents },
      { $set: { notifiedPriceCents: product.priceCents } },
    );
    if (moved.modifiedCount !== 1) continue;

    let notification: NotificationDocument;
    try {
      notification = await Notification.create({
        userId: item.userId,
        productId: product._id,
        priceCents: product.priceCents,
        previousPriceCents: baselineCents,
        targetPriceCents,
        readAt: null,
        createdAt: now,
      });
    } catch (error) {
      // Without the old baseline back, no later run would see this drop again
      await WishlistItem.updateOne(
        { _id: item._id, notifiedPriceCents: product.priceCents },
        { $set: { notifiedPriceCents } },
      );
      throw error;
    }
    created.push({ userId: item.userId, notification, product });
  }
  return created;
}
