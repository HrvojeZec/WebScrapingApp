import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";
import { LIMITS } from "@storeseeker/shared";

const DAY_SECONDS = 24 * 60 * 60;

// A price drop of a wishlisted product (#35). The prices are copied, so the bell still shows
// what the alert said after the product's price moves on.
const notificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  priceCents: { type: Number, required: true },
  // The price the drop was measured from: the last notified price or the price when added
  previousPriceCents: { type: Number, required: true },
  targetPriceCents: { type: Number, default: null },
  readAt: { type: Date, default: null },
  // Set from the job's clock (not timestamps), so a notification carries the time of its check
  createdAt: { type: Date, required: true },
});
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: LIMITS.notificationTtlDays * DAY_SECONDS },
);

export type NotificationFields = InferSchemaType<typeof notificationSchema>;
export type NotificationDocument = HydratedDocument<NotificationFields>;
export const Notification = model("Notification", notificationSchema);
