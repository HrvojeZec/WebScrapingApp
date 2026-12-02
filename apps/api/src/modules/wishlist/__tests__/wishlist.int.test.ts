import type { Types } from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { LIMITS, type WishlistDto, type WishlistItemResponse } from "@storeseeker/shared";
import { WishlistItem } from "../../../db/models/wishlist-item";
import { testAgent } from "../../../test/agent";
import { createTestApp } from "../../../test/app";
import {
  insertProduct,
  insertStore,
  insertUser,
  insertWishlistItem,
  TEST_PASSWORD,
} from "../../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { USER_DATA_MODELS } from "../../auth/auth.service";
import { saveWishlistItem } from "../wishlist.service";

const MISSING_ID = "64b000000000000000000000";
const HOLD_BACK_MS = 300;
const WISHLIST_FULL = {
  code: "wishlist_full",
  message: "Lista želja je puna: najviše 20 proizvoda. Makni nešto pa dodaj ovaj.",
};

beforeAll(async () => {
  await connectMemoryMongoDB();
  // The unique index on { userId, productId } must exist before the concurrent tests
  await WishlistItem.init();
});
afterAll(disconnectMemoryMongoDB);
beforeEach(async () => {
  await clearDatabase();
  await insertStore("demo-a");
  await insertStore("demo-c", false);
});

async function signedIn() {
  const user = await insertUser();
  const agent = testAgent(createTestApp());
  await agent
    .post("/api/auth/login")
    .send({ email: user.email, password: TEST_PASSWORD })
    .expect(200);
  return { user, agent };
}

async function insertProducts(count: number, storeSlug: "demo-a" | "demo-c" = "demo-a") {
  const products = [];
  for (let i = 0; i < count; i++) {
    products.push(await insertProduct({ title: `Proizvod ${storeSlug} ${i}`, storeSlug }));
  }
  return products;
}

async function fill(userId: Types.ObjectId, products: { _id: Types.ObjectId }[]) {
  for (const product of products) await insertWishlistItem(userId, product._id);
}

describe("a guest", () => {
  test("gets 401 on every wishlist route", async () => {
    const app = createTestApp();
    const [product] = await insertProducts(1);
    const id = product!._id.toHexString();
    for (const res of [
      await request(app).get("/api/wishlist"),
      await request(app).put(`/api/wishlist/${id}`).send({}),
      await request(app).delete(`/api/wishlist/${id}`),
    ]) {
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("unauthorized");
    }
  });
});

describe("PUT /api/wishlist/:productId", () => {
  test("adds a product with its current price and no target price", async () => {
    const { agent } = await signedIn();
    const product = await insertProduct({ title: "Nordtek Galaxa 5", priceCents: 94_900 });

    const res = await agent.put(`/api/wishlist/${product._id.toHexString()}`).send({});

    expect(res.status).toBe(201);
    const { item } = res.body as WishlistItemResponse;
    expect(item).toEqual({
      product: expect.objectContaining({ id: product._id.toHexString(), priceCents: 94_900 }),
      targetPriceCents: null,
      addedPriceCents: 94_900,
      addedAt: expect.any(String),
      source: "search",
    });
  });

  test("sets a target price on an item and keeps the price it was added at", async () => {
    const { agent } = await signedIn();
    const product = await insertProduct({ title: "Nordtek Galaxa 5", priceCents: 94_900 });
    const url = `/api/wishlist/${product._id.toHexString()}`;
    await agent.put(url).send({}).expect(201);
    await product.updateOne({ priceCents: 92_000 });

    const res = await agent.put(url).send({ targetPriceCents: 89_900 });

    expect(res.status).toBe(200);
    const { item } = res.body as WishlistItemResponse;
    expect(item.targetPriceCents).toBe(89_900);
    expect(item.addedPriceCents).toBe(94_900);
    expect(item.product.priceCents).toBe(92_000);
  });

  test("keeps the target price without a body, and null clears it", async () => {
    const { agent } = await signedIn();
    const [product] = await insertProducts(1);
    const url = `/api/wishlist/${product!._id.toHexString()}`;
    await agent.put(url).send({ targetPriceCents: 89_900 }).expect(201);

    const kept = await agent.put(url);
    expect(kept.status).toBe(200);
    expect((kept.body as WishlistItemResponse).item.targetPriceCents).toBe(89_900);

    const cleared = await agent.put(url).send({ targetPriceCents: null });
    expect(cleared.status).toBe(200);
    expect((cleared.body as WishlistItemResponse).item.targetPriceCents).toBeNull();
  });

  test("rejects a bad target price", async () => {
    const { agent } = await signedIn();
    const [product] = await insertProducts(1);
    const res = await agent
      .put(`/api/wishlist/${product!._id.toHexString()}`)
      .send({ targetPriceCents: 0 });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("Ciljna cijena mora biti barem 1 €.");
  });

  test("gives 404 for a product of a disabled store and for an unknown id", async () => {
    const { agent } = await signedIn();
    const [hidden] = await insertProducts(1, "demo-c");

    for (const id of [hidden!._id.toHexString(), MISSING_ID]) {
      const res = await agent.put(`/api/wishlist/${id}`).send({});
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("not_found");
    }
    expect(await WishlistItem.countDocuments()).toBe(0);
  });

  test("gives 400 for an id that is not an ObjectId", async () => {
    const { agent } = await signedIn();
    const res = await agent.put("/api/wishlist/abc").send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_error");
  });

  test("refuses a 21st product with 409 wishlist_full", async () => {
    const { user, agent } = await signedIn();
    await fill(user._id, await insertProducts(LIMITS.wishlistMax));
    const extra = await insertProduct({ title: "Dvadeset prvi" });

    const res = await agent.put(`/api/wishlist/${extra._id.toHexString()}`).send({});

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual(WISHLIST_FULL);
    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(LIMITS.wishlistMax);
  });

  test("still lets a full list change the target price of an item on it", async () => {
    const { user, agent } = await signedIn();
    const products = await insertProducts(LIMITS.wishlistMax);
    await fill(user._id, products);

    const res = await agent
      .put(`/api/wishlist/${products[0]!._id.toHexString()}`)
      .send({ targetPriceCents: 5_000 });

    expect(res.status).toBe(200);
  });

  test("does not count items of a disabled store: 20 visible and 1 hidden are full", async () => {
    const { user, agent } = await signedIn();
    await fill(user._id, await insertProducts(LIMITS.wishlistMax));
    await fill(user._id, await insertProducts(1, "demo-c"));
    const extra = await insertProduct({ title: "Još jedan", storeSlug: "demo-a" });

    const res = await agent.put(`/api/wishlist/${extra._id.toHexString()}`).send({});

    expect(res.status).toBe(409);
  });

  test("does not count items of a disabled store: 19 visible and 1 hidden take one more", async () => {
    const { user, agent } = await signedIn();
    await fill(user._id, await insertProducts(LIMITS.wishlistMax - 1));
    await fill(user._id, await insertProducts(1, "demo-c"));
    const extra = await insertProduct({ title: "Još jedan", storeSlug: "demo-a" });

    const res = await agent.put(`/api/wishlist/${extra._id.toHexString()}`).send({});

    expect(res.status).toBe(201);
  });

  test("two products added at once to 19 items: exactly one fits", async () => {
    const { user, agent } = await signedIn();
    await fill(user._id, await insertProducts(LIMITS.wishlistMax - 1));
    const first = await insertProduct({ title: "Prvi", storeSlug: "demo-a" });
    const second = await insertProduct({ title: "Drugi", storeSlug: "demo-a" });

    const responses = await Promise.all(
      [first, second].map((product) =>
        agent.put(`/api/wishlist/${product._id.toHexString()}`).send({}),
      ),
    );

    expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(LIMITS.wishlistMax);
  });

  test("two adds whose writes land in the other order still leave 20 items", async () => {
    const user = await insertUser();
    await fill(user._id, await insertProducts(LIMITS.wishlistMax - 1));
    const first = await insertProduct({ title: "Prvi", storeSlug: "demo-a" });
    const second = await insertProduct({ title: "Drugi", storeSlug: "demo-a" });
    const collection = WishlistItem.collection;
    const write = collection.findOneAndUpdate.bind(collection);
    let writes = 0;
    // Mongoose stamps createdAt before the write is sent; holding back the first write makes the
    // item stamped earlier land later
    const spy = vi
      .spyOn(collection, "findOneAndUpdate")
      .mockImplementation(async (...args: Parameters<typeof write>) => {
        if (writes++ === 0) await new Promise((resolve) => setTimeout(resolve, HOLD_BACK_MS));
        return write(...args);
      });

    const results = await Promise.allSettled(
      [first, second].map((product) => saveWishlistItem(user._id, product._id, {})),
    ).finally(() => spy.mockRestore());

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(LIMITS.wishlistMax);
  });

  test("the same product added twice at once is one item", async () => {
    const { user, agent } = await signedIn();
    const [product] = await insertProducts(1);
    const url = `/api/wishlist/${product!._id.toHexString()}`;

    const responses = await Promise.all([agent.put(url).send({}), agent.put(url).send({})]);

    expect(responses.map((res) => res.status).sort()).toEqual([200, 201]);
    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(1);
  });
});

describe("GET /api/wishlist", () => {
  test("lists the newest first, with the limit", async () => {
    const { user, agent } = await signedIn();
    const [older, newer] = await insertProducts(2);
    await insertWishlistItem(user._id, older!._id, { createdAt: new Date("2026-11-28T10:00:00Z") });
    await insertWishlistItem(user._id, newer!._id, { createdAt: new Date("2026-11-29T10:00:00Z") });

    const res = await agent.get("/api/wishlist");

    expect(res.status).toBe(200);
    const body = res.body as WishlistDto;
    expect(body.max).toBe(20);
    expect(body.items.map((item) => item.product.id)).toEqual([
      newer!._id.toHexString(),
      older!._id.toHexString(),
    ]);
    expect(body.items[0]!.addedAt).toBe("2026-11-29T10:00:00.000Z");
  });

  test("keeps an unavailable product and marks it", async () => {
    const { user, agent } = await signedIn();
    const product = await insertProduct({ title: "Rasprodan", available: false });
    await insertWishlistItem(user._id, product._id);

    const body = (await agent.get("/api/wishlist")).body as WishlistDto;

    expect(body.items).toHaveLength(1);
    expect(body.items[0]!.product.available).toBe(false);
  });

  test("hides items of a disabled store and of a deleted product", async () => {
    const { user, agent } = await signedIn();
    const [visible] = await insertProducts(1);
    const [hidden] = await insertProducts(1, "demo-c");
    const gone = await insertProduct({ title: "Obrisan" });
    await fill(user._id, [visible!, hidden!, gone]);
    await gone.deleteOne();

    const body = (await agent.get("/api/wishlist")).body as WishlistDto;

    expect(body.items.map((item) => item.product.id)).toEqual([visible!._id.toHexString()]);
  });
});

describe("DELETE /api/wishlist/:productId", () => {
  test("removes the item, and removing it again is still 204", async () => {
    const { user, agent } = await signedIn();
    const [product] = await insertProducts(1);
    await insertWishlistItem(user._id, product!._id);
    const url = `/api/wishlist/${product!._id.toHexString()}`;

    expect((await agent.delete(url)).status).toBe(204);
    expect(await WishlistItem.countDocuments()).toBe(0);
    expect((await agent.delete(url)).status).toBe(204);
  });
});

describe("two accounts", () => {
  test("never see or remove each other's items", async () => {
    const a = await signedIn();
    const b = await signedIn();
    const [product] = await insertProducts(1);
    await insertWishlistItem(b.user._id, product!._id);

    const list = (await a.agent.get("/api/wishlist")).body as WishlistDto;
    expect(list.items).toEqual([]);

    await a.agent.delete(`/api/wishlist/${product!._id.toHexString()}`).expect(204);
    expect(await WishlistItem.countDocuments({ userId: b.user._id })).toBe(1);
  });
});

describe("deleting the account", () => {
  test("USER_DATA_MODELS holds WishlistItem, and the items go with the account", async () => {
    expect(USER_DATA_MODELS).toContain(WishlistItem);
    const { user, agent } = await signedIn();
    await fill(user._id, await insertProducts(2));

    await agent.post("/api/auth/delete").send({ password: TEST_PASSWORD }).expect(204);

    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(0);
  });
});
