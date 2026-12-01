import type { NotificationDto } from "@storeseeker/shared";
import type { Types } from "mongoose";
import type { NotificationFields } from "../../db/models/notification";
import { toProductDto, type LeanProduct } from "../products/to-dto";

export type LeanNotification = NotificationFields & { _id: Types.ObjectId };

export function toNotificationDto(
  notification: LeanNotification,
  product: LeanProduct,
  storeNames: Map<string, string>,
): NotificationDto {
  return {
    id: notification._id.toHexString(),
    product: toProductDto(product, storeNames),
    priceCents: notification.priceCents,
    previousPriceCents: notification.previousPriceCents,
    targetPriceCents: notification.targetPriceCents ?? null,
    read: notification.readAt != null,
    createdAt: notification.createdAt.toISOString(),
  };
}
