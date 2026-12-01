import { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { Notification } from "../../../db/models/notification";
import { Product, type ProductDocument } from "../../../db/models/product";
import { WishlistItem } from "../../../db/models/wishlist-item";
import { insertProduct, insertStore, insertWishlistItem } from "../../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { createPriceDropNotifications } from "../price-drops";

// Real time: a fixed date older than the TTL would let Mongo delete notifications mid-test
const NOW = new Date();

beforeAll(connectMemoryMongoDB);
afterAll(disconnectMemoryMongoDB);
beforeEach(async () => {
  await clearDatabase();
  await insertStore("demo-a");
  await insertStore("demo-c", false);
});

const setPrice = (product: ProductDocument, priceCents: number) =>
  Product.updateOne({ _id: product._id }, { $set: { priceCents } });

async function wishlistedAt(addedPriceCents: number, targetPriceCents: number | null = null) {
  const userId = new Types.ObjectId();
  const product = await insertProduct({ title: "TV Nordtek 55", priceCents: addedPriceCents });
  const item = await insertWishlistItem(userId, product._id, { addedPriceCents, targetPriceCents });
  return { userId, product, item };
}

describe("createPriceDropNotifications", () => {
  test("a drop of 10 % from the added price gives one notification and moves the baseline", async () => {
    const { userId, product, item } = await wishlistedAt(100_000, 95_000);
    await setPrice(product, 90_000);

    const created = await createPriceDropNotifications(NOW);

    expect(created).toHaveLength(1);
    expect(created[0]!.userId.equals(userId)).toBe(true);
    expect(created[0]!.product._id.equals(product._id)).toBe(true);
    const notifications = await Notification.find().lean();
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      priceCents: 90_000,
      previousPriceCents: 100_000,
      targetPriceCents: 95_000,
      readAt: null,
      createdAt: NOW,
    });
    expect(notifications[0]!.userId.equals(userId)).toBe(true);
    expect(notifications[0]!.productId.equals(product._id)).toBe(true);
    expect((await WishlistItem.findById(item._id).lean())!.notifiedPriceCents).toBe(90_000);
  });

  test("a second run without a price change gives nothing", async () => {
    const { product } = await wishlistedAt(100_000);
    await setPrice(product, 90_000);
    await createPriceDropNotifications(NOW);

    expect(await createPriceDropNotifications(NOW)).toEqual([]);
    expect(await Notification.countDocuments()).toBe(1);
  });

  test("a rise and a fall back to the notified price gives nothing; a lower price does", async () => {
    const { product } = await wishlistedAt(100_000);
    await setPrice(product, 90_000);
    await createPriceDropNotifications(NOW);

    await setPrice(product, 120_000);
    expect(await createPriceDropNotifications(NOW)).toEqual([]);
    await setPrice(product, 90_000);
    expect(await createPriceDropNotifications(NOW)).toEqual([]);
    await setPrice(product, 89_000);
    expect(await createPriceDropNotifications(NOW)).toHaveLength(1);

    const latest = await Notification.findOne({ priceCents: 89_000 }).lean();
    expect(latest!.previousPriceCents).toBe(90_000);
  });

  test("two wishlists with the same product give one notification each", async () => {
    const product = await insertProduct({ title: "Slušalice Aurex", priceCents: 10_000 });
    const first = new Types.ObjectId();
    const second = new Types.ObjectId();
    await insertWishlistItem(first, product._id, { addedPriceCents: 10_000 });
    await insertWishlistItem(second, product._id, { addedPriceCents: 10_000 });
    await setPrice(product, 9_000);

    const created = await createPriceDropNotifications(NOW);

    expect(created.map((entry) => entry.userId.toHexString()).sort()).toEqual(
      [first.toHexString(), second.toHexString()].sort(),
    );
  });

  test("a product of a disabled store and an unavailable product give nothing", async () => {
    const hidden = await insertProduct({
      title: "Isključena",
      storeSlug: "demo-c",
      priceCents: 5_000,
    });
    const soldOut = await insertProduct({
      title: "Rasprodan",
      priceCents: 5_000,
      available: false,
    });
    const userId = new Types.ObjectId();
    await insertWishlistItem(userId, hidden._id, { addedPriceCents: 10_000 });
    await insertWishlistItem(userId, soldOut._id, { addedPriceCents: 10_000 });

    expect(await createPriceDropNotifications(NOW)).toEqual([]);
    expect(await Notification.countDocuments()).toBe(0);
  });

  test("two runs at the same time give one notification in all", async () => {
    const { product } = await wishlistedAt(100_000);
    await setPrice(product, 90_000);

    const [a, b] = await Promise.all([
      createPriceDropNotifications(NOW),
      createPriceDropNotifications(NOW),
    ]);

    expect(a.length + b.length).toBe(1);
    expect(await Notification.countDocuments()).toBe(1);
  });

  test("a notification that fails to save keeps the baseline, so the next run gives it", async () => {
    const { product, item } = await wishlistedAt(100_000);
    await setPrice(product, 90_000);
    vi.spyOn(Notification, "create").mockRejectedValueOnce(new Error("write failed"));

    await expect(createPriceDropNotifications(NOW)).rejects.toThrow("write failed");
    expect((await WishlistItem.findById(item._id).lean())!.notifiedPriceCents).toBeNull();

    expect(await createPriceDropNotifications(NOW)).toHaveLength(1);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});
