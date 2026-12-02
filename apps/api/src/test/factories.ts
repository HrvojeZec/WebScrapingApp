import { Types } from "mongoose";
import { toSearchText, type CategorySlug, type StoreSlug } from "@storeseeker/shared";
import { discountPercent } from "../db/discount";
import { Notification, type NotificationDocument } from "../db/models/notification";
import { PricePoint } from "../db/models/price-point";
import { Product, type ProductDocument } from "../db/models/product";
import { productIdentity } from "../db/product-identity";
import { Store } from "../db/models/store";
import { User, type UserDocument } from "../db/models/user";
import { WishlistItem, type WishlistItemDocument } from "../db/models/wishlist-item";
import { hashPassword } from "../modules/auth/passwords";

export const DAY_MS = 24 * 60 * 60 * 1000;

const STORE_NAMES: Record<StoreSlug, string> = {
  harveynorman: "Harvey Norman",
  links: "Links",
  emmezeta: "Emmezeta",
  "demo-a": "Demo trgovina A",
  "demo-b": "Demo trgovina B",
  "demo-c": "Demo trgovina C",
};

export async function insertStore(slug: StoreSlug, enabled = true) {
  return Store.create({
    slug,
    name: STORE_NAMES[slug],
    baseUrl: `https://${slug}.example`,
    enabled,
  });
}

export type ProductInput = {
  title: string;
  storeSlug?: StoreSlug;
  priceCents?: number;
  regularPriceCents?: number | null;
  categories?: CategorySlug[];
  available?: boolean;
  ean?: string;
  lastSeenAt?: Date;
  url?: string;
};

export async function insertProduct(input: ProductInput): Promise<ProductDocument> {
  const priceCents = input.priceCents ?? 10_000;
  const regularPriceCents = input.regularPriceCents ?? null;
  const seenAt = input.lastSeenAt ?? new Date("2026-11-25T06:00:00Z");
  return Product.create({
    storeSlug: input.storeSlug ?? "demo-a",
    externalId: new Types.ObjectId().toHexString(),
    title: input.title,
    searchText: toSearchText(input.title),
    ...productIdentity(input.title),
    categories: input.categories ?? ["mobiteli"],
    url: input.url ?? `https://shop.example/${encodeURIComponent(input.title)}`,
    imageUrl: null,
    priceCents,
    regularPriceCents,
    discountPercent: discountPercent(priceCents, regularPriceCents),
    currency: "EUR",
    available: input.available ?? true,
    ...(input.ean ? { ean: input.ean } : {}),
    firstSeenAt: seenAt,
    lastSeenAt: seenAt,
  });
}

export type PointInput = { daysAgo: number; priceCents: number; regularPriceCents?: number | null };

export async function insertPoints(productId: Types.ObjectId, now: Date, points: PointInput[]) {
  await PricePoint.insertMany(
    points.map((point) => ({
      productId,
      priceCents: point.priceCents,
      regularPriceCents: point.regularPriceCents ?? null,
      observedAt: new Date(now.getTime() - point.daysAgo * DAY_MS),
    })),
  );
}

export type WishlistItemInput = {
  targetPriceCents?: number | null;
  addedPriceCents?: number;
  createdAt?: Date;
  source?: "search" | "link";
};

export async function insertWishlistItem(
  userId: Types.ObjectId,
  productId: Types.ObjectId,
  input: WishlistItemInput = {},
): Promise<WishlistItemDocument> {
  return WishlistItem.create({
    userId,
    productId,
    targetPriceCents: input.targetPriceCents ?? null,
    addedPriceCents: input.addedPriceCents ?? 10_000,
    ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    ...(input.source ? { source: input.source } : {}),
  });
}

export type NotificationInput = {
  priceCents?: number;
  previousPriceCents?: number;
  targetPriceCents?: number | null;
  readAt?: Date | null;
  createdAt?: Date;
};

/** createdAt defaults to now: a date older than the TTL would let Mongo delete it mid-test. */
export async function insertNotification(
  userId: Types.ObjectId,
  productId: Types.ObjectId,
  input: NotificationInput = {},
): Promise<NotificationDocument> {
  return Notification.create({
    userId,
    productId,
    priceCents: input.priceCents ?? 90_000,
    previousPriceCents: input.previousPriceCents ?? 100_000,
    targetPriceCents: input.targetPriceCents ?? null,
    readAt: input.readAt ?? null,
    createdAt: input.createdAt ?? new Date(),
  });
}

export const TEST_PASSWORD = "Lozinka123";
let testPasswordHash: Promise<string> | undefined;

/** An account with TEST_PASSWORD; the bcrypt hash is made once per process, because it is slow. */
export async function insertUser(
  input: { email?: string; verified?: boolean } = {},
): Promise<UserDocument> {
  testPasswordHash ??= hashPassword(TEST_PASSWORD);
  return User.create({
    email: input.email ?? `user-${new Types.ObjectId().toHexString()}@example.com`,
    passwordHash: await testPasswordHash,
    emailVerifiedAt: input.verified ? new Date("2026-11-30T09:00:00Z") : null,
  });
}
