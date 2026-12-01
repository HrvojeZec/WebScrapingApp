import type { NotificationDto } from "@storeseeker/shared";
import { formatPrice } from "@/shared/lib/format";
import { NOTIFICATION_TEXT } from "../model/constants";

export type NotificationText = {
  /** The product's title, as the shop writes it */
  title: string;
  /** `1.000,00 € → 899,00 €` */
  change: string;
  /** Set when the item had a target price: the API only notifies it at or below the target */
  note: string | null;
};

export function notificationText(notification: NotificationDto): NotificationText {
  const { product, previousPriceCents, priceCents, targetPriceCents } = notification;
  return {
    title: product.title,
    change: `${formatPrice(previousPriceCents)} ${NOTIFICATION_TEXT.arrow} ${formatPrice(priceCents)}`,
    note: targetPriceCents === null ? null : NOTIFICATION_TEXT.targetReached,
  };
}

/** The bell's badge: none without unread notifications, `9+` above `max`. */
export function badgeText(unread: number, max: number): string | null {
  if (unread <= 0) return null;
  return unread > max ? `${max}+` : String(unread);
}
