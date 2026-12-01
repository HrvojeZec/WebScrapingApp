import { z } from "zod";
import { objectIdSchema, type ProductDto } from "./api.js";
import { LIMITS } from "./limits.js";

/** `POST /api/notifications/read`. Ids of other users or of no notification are skipped. */
export const markNotificationsReadBodySchema = z.object({
  ids: z
    .array(objectIdSchema)
    .min(1, "Odaberi barem jednu obavijest.")
    .max(
      LIMITS.notificationsListMax,
      `Odjednom možeš označiti najviše ${LIMITS.notificationsListMax} obavijesti.`,
    )
    .refine((ids) => new Set(ids).size === ids.length, "Ista obavijest je navedena dvaput."),
});
export type MarkNotificationsReadBody = z.infer<typeof markNotificationsReadBodySchema>;

/**
 * A price drop of a wishlisted product. `previousPriceCents` is the price it was compared with
 * (the last notified price, or the price when the product was added), and `targetPriceCents` the
 * item's target price at that moment.
 */
export type NotificationDto = {
  id: string;
  product: ProductDto;
  priceCents: number;
  previousPriceCents: number;
  targetPriceCents: number | null;
  read: boolean;
  createdAt: string;
};
/** Newest first, at most `LIMITS.notificationsListMax`; `unreadCount` counts all visible unread. */
export type NotificationsDto = { items: NotificationDto[]; unreadCount: number };
