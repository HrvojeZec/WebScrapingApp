import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";
import { WISHLIST_SOURCES } from "@storeseeker/shared";

const wishlistItemSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    targetPriceCents: { type: Number, default: null },
    // The price when the product was added: price alerts (v0.5) compare against it
    addedPriceCents: { type: Number, required: true },
    // The price of the last alert; the next one needs a drop below it (null: compare with added)
    notifiedPriceCents: { type: Number, default: null },
    // Items saved before links existed have none, so they read as "search"
    source: { type: String, enum: WISHLIST_SOURCES, default: "search" },
  },
  { timestamps: true },
);
wishlistItemSchema.index({ userId: 1, productId: 1 }, { unique: true });
wishlistItemSchema.index({ userId: 1, createdAt: -1 });

export type WishlistItemFields = InferSchemaType<typeof wishlistItemSchema>;
export type WishlistItemDocument = HydratedDocument<WishlistItemFields>;
export const WishlistItem = model("WishlistItem", wishlistItemSchema);
