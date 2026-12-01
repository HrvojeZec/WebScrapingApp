import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import type { ProductPage } from "../../scraping/types";
import { insertProduct } from "../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../test/mongo";
import { PricePoint } from "../models/price-point";
import { Product } from "../models/product";
import { saveProductCheck } from "../save-product-check";

const NOW = new Date("2026-12-01T07:00:00Z");
const EAN = "5901292525798";

function page(overrides: Partial<ProductPage> = {}): ProductPage {
  return { priceCents: 10_000, regularPriceCents: null, available: true, ...overrides };
}

async function savedProduct(input: { ean?: string } = {}) {
  return insertProduct({
    title: "TCL 65C6K",
    storeSlug: "harveynorman",
    priceCents: 10_000,
    categories: ["televizori"],
    ...input,
  });
}

const reload = (id: unknown) => Product.findById(id).lean();

beforeAll(async () => {
  await connectMemoryMongoDB();
  await Promise.all([Product, PricePoint].map((model) => model.syncIndexes()));
});
afterEach(clearDatabase);
afterAll(disconnectMemoryMongoDB);

describe("saveProductCheck", () => {
  test("a lower price adds a point and moves the previous price and the check time", async () => {
    const product = await savedProduct();
    await saveProductCheck(
      product._id,
      { status: "ok", page: page({ priceCents: 8_999, regularPriceCents: 10_000 }) },
      NOW,
    );

    expect(await reload(product._id)).toMatchObject({
      priceCents: 8_999,
      regularPriceCents: 10_000,
      previousPriceCents: 10_000,
      priceChangedAt: NOW,
      discountPercent: 10,
      priceCheckedAt: NOW,
      lastSeenAt: NOW,
    });
    const points = await PricePoint.find({ productId: product._id }).lean();
    expect(points).toMatchObject([
      { priceCents: 8_999, regularPriceCents: 10_000, observedAt: NOW },
    ]);
  });

  test("the same price adds no point but moves the check time", async () => {
    const product = await savedProduct();
    await saveProductCheck(product._id, { status: "ok", page: page() }, NOW);

    const saved = await reload(product._id);
    expect(saved?.priceCheckedAt).toEqual(NOW);
    expect(saved?.previousPriceCents).toBeUndefined();
    expect(await PricePoint.countDocuments()).toBe(0);
  });

  test("saves the EAN of the page", async () => {
    const product = await savedProduct();
    await saveProductCheck(product._id, { status: "ok", page: page({ ean: EAN }) }, NOW);
    expect((await reload(product._id))?.ean).toBe(EAN);
  });

  test("a page without an EAN keeps the saved one", async () => {
    const product = await savedProduct({ ean: EAN });
    await saveProductCheck(product._id, { status: "ok", page: page() }, NOW);
    expect((await reload(product._id))?.ean).toBe(EAN);
  });

  test("a page that says sold out makes the product unavailable", async () => {
    const product = await savedProduct();
    await saveProductCheck(product._id, { status: "ok", page: page({ available: false }) }, NOW);
    expect((await reload(product._id))?.available).toBe(false);
  });

  test("a gone page makes the product unavailable and keeps its price and categories", async () => {
    const product = await savedProduct();
    await saveProductCheck(product._id, { status: "gone" }, NOW);

    expect(await reload(product._id)).toMatchObject({
      available: false,
      priceCents: 10_000,
      categories: ["televizori"],
      priceCheckedAt: NOW,
    });
    expect(await PricePoint.countDocuments()).toBe(0);
  });

  test.each(["skipped", "blocked", "error"] as const)("%s changes nothing", async (status) => {
    const product = await savedProduct();
    const before = await reload(product._id);
    await saveProductCheck(product._id, { status }, NOW);
    expect(await reload(product._id)).toEqual(before);
  });
});
