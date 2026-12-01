import type { Types } from "mongoose";
import { LIMITS, type NotificationsDto } from "@storeseeker/shared";
import { Notification } from "../../db/models/notification";
import { Product } from "../../db/models/product";
import type { LeanProduct } from "../products/to-dto";
import { enabledStores } from "../stores/stores.service";
import { toNotificationDto, type LeanNotification } from "./to-dto";

/**
 * Newest first, without notifications whose product is gone or belongs to a disabled store; those
 * are not counted as unread either. The TTL keeps a user's notifications few, so their products
 * are read in one query.
 */
export async function listNotifications(userId: Types.ObjectId): Promise<NotificationsDto> {
  const productIds = await Notification.distinct("productId", { userId });
  if (productIds.length === 0) return { items: [], unreadCount: 0 };
  const stores = await enabledStores();
  const products = await Product.find({
    _id: { $in: productIds },
    storeSlug: { $in: [...stores.keys()] },
  }).lean<LeanProduct[]>();
  const byId = new Map(products.map((product) => [product._id.toHexString(), product]));
  const visible = { userId, productId: { $in: products.map((product) => product._id) } };

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(visible)
      .sort({ createdAt: -1, _id: -1 })
      .limit(LIMITS.notificationsListMax)
      .lean<LeanNotification[]>(),
    Notification.countDocuments({ ...visible, readAt: null }),
  ]);
  const items = notifications.map((notification) =>
    toNotificationDto(notification, byId.get(notification.productId.toHexString())!, stores),
  );
  return { items, unreadCount };
}

/** Ids of other users or of no notification change nothing. */
export async function markRead(
  userId: Types.ObjectId,
  ids: Types.ObjectId[],
  now: Date,
): Promise<void> {
  await Notification.updateMany(
    { _id: { $in: ids }, userId, readAt: null },
    { $set: { readAt: now } },
  );
}

export async function markAllRead(userId: Types.ObjectId, now: Date): Promise<void> {
  await Notification.updateMany({ userId, readAt: null }, { $set: { readAt: now } });
}
