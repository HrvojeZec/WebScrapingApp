import type { Types } from "mongoose";
import type { ProductPage } from "../scraping/types";
import { PricePoint } from "./models/price-point";
import { Product } from "./models/product";
import { priceUpdate } from "./price-update";

export type ProductCheck =
  | { status: "ok"; page: ProductPage }
  /** The page answered 404 or 410 */
  | { status: "gone" }
  | { status: "skipped" | "blocked" | "error" };

/**
 * Saves what one product page said. ok: prices, availability, EAN, lastSeenAt and
 * priceCheckedAt; gone: unavailable and priceCheckedAt; anything else changes nothing.
 */
export async function saveProductCheck(
  productId: Types.ObjectId,
  check: ProductCheck,
  now: Date,
): Promise<void> {
  if (check.status === "gone") {
    // Price and categories stay: the listing is still the source of where it is sold
    await Product.updateOne(
      { _id: productId },
      { $set: { available: false, priceCheckedAt: now } },
    );
    return;
  }
  if (check.status !== "ok") return;

  const before = await Product.findById(productId, { priceCents: 1, regularPriceCents: 1 }).lean();
  if (!before) return;
  const { page } = check;
  const update = priceUpdate(before, page, now);
  await Product.updateOne({ _id: productId }, { $set: { ...update.set, priceCheckedAt: now } });
  if (update.pointChanged) {
    await PricePoint.create({
      productId,
      priceCents: page.priceCents,
      regularPriceCents: page.regularPriceCents,
      observedAt: now,
    });
  }
}
