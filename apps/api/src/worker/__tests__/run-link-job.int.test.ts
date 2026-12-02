import { readFileSync } from "node:fs";
import path from "node:path";
import { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { PricePoint } from "../../db/models/price-point";
import { Product } from "../../db/models/product";
import { ScrapeJob, type ScrapeJobDocument } from "../../db/models/scrape-job";
import { User } from "../../db/models/user";
import { WishlistItem } from "../../db/models/wishlist-item";
import { saveCategoryCrawl } from "../../db/save-category-crawl";
import { createLogger } from "../../http/logger";
import { systemClock, type Clock } from "../../scraping/http/clock";
import type { FetchOutcome } from "../../scraping/http/polite-fetch";
import type { PageSource } from "../../scraping/page-source";
import { linksAdapter } from "../../scraping/shops/links/adapter";
import { SHOP_ADAPTERS } from "../../scraping/shops/registry";
import { insertProduct, insertStore, insertUser, insertWishlistItem } from "../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../test/mongo";
import { claimNextJob } from "../queue";
import { runLinkJob } from "../run-link-job";

const NOW = new Date("2026-12-02T10:00:00Z");
const clock: Clock = { now: () => NOW.getTime(), sleep: systemClock.sleep };
const FIXTURES = path.resolve(__dirname, "../../scraping/shops/links/__fixtures__");
const A27 =
  "https://www.links.hr/hr/mobitel-samsung-galaxy-a27-5g-67-6gb-128gb-android-16-rozi-0103011711";
const A27_ID = "173614";
const LISTING = "https://www.links.hr/hr/mobiteli-010301";

const fixture = (name: string) => readFileSync(path.join(FIXTURES, `${name}.html`), "utf8");

/** Answers with a fixture's HTML, or with a failed outcome. */
function fixtureSource(answers: Record<string, string | Exclude<FetchOutcome, { kind: "ok" }>>) {
  const calls: string[] = [];
  const source: PageSource = {
    get(url) {
      calls.push(url);
      const answer = answers[url];
      if (answer === undefined) return Promise.resolve({ kind: "error", message: "no page" });
      if (typeof answer !== "string") return Promise.resolve(answer);
      return Promise.resolve({ kind: "ok", status: 200, url, html: fixture(answer) });
    },
  };
  return { source, calls };
}

async function queueLink(userId: Types.ObjectId, url = A27): Promise<ScrapeJobDocument> {
  await ScrapeJob.create({
    kind: "link",
    source: "request",
    priority: 0,
    url,
    userId,
    status: "queued",
    createdAt: NOW,
  });
  return (await claimNextJob(NOW))!;
}

async function run(job: ScrapeJobDocument, answers: Parameters<typeof fixtureSource>[0]) {
  const { source, calls } = fixtureSource(answers);
  await runLinkJob(
    job,
    { sources: { http: source }, adapters: SHOP_ADAPTERS, clock, logger: createLogger("silent") },
    new AbortController().signal,
  );
  return { job: (await ScrapeJob.findById(job._id).lean())!, calls };
}

describe("runLinkJob", () => {
  beforeAll(async () => {
    await connectMemoryMongoDB();
    await Product.init();
  });
  afterAll(disconnectMemoryMongoDB);
  beforeEach(async () => {
    await clearDatabase();
    await insertStore("links");
  });

  test("a new product is saved without categories with its first price point and added to the wishlist", async () => {
    const user = await insertUser();
    const { job, calls } = await run(await queueLink(user._id), { [A27]: "product-galaxy-a27" });

    expect(calls).toEqual([A27]);
    expect(job).toMatchObject({ status: "succeeded", finishedAt: NOW });
    expect(job.error ?? null).toBeNull();
    const products = await Product.find().lean();
    expect(products).toHaveLength(1);
    expect(products[0]).toMatchObject({
      storeSlug: "links",
      externalId: A27_ID,
      title: 'Mobitel SAMSUNG Galaxy A27 5G 6,7", 6GB, 128GB, Android 16, rozi',
      categories: [],
      url: A27,
      priceCents: 30_999,
      regularPriceCents: null,
      available: true,
      ean: "8806099353599",
      firstSeenAt: NOW,
      lastSeenAt: NOW,
      priceCheckedAt: NOW,
      currency: "EUR",
    });
    expect(products[0]!.matchKey).not.toBe("");
    expect(products[0]!.imageUrl).toMatch(/_550\.jpg$/);
    const points = await PricePoint.find().lean();
    expect(points).toMatchObject([{ productId: products[0]!._id, priceCents: 30_999 }]);
    const items = await WishlistItem.find().lean();
    expect(items).toMatchObject([
      { userId: user._id, productId: products[0]!._id, source: "link", addedPriceCents: 30_999 },
    ]);
  });

  test("an existing product gets the price update and the wishlist item", async () => {
    const user = await insertUser();
    const existing = await insertProduct({
      title: "Samsung Galaxy A27 (s listinga)",
      storeSlug: "links",
      priceCents: 37_999,
      categories: ["mobiteli"],
      url: `${A27}-stari-oblik`,
    });
    await Product.updateOne({ _id: existing._id }, { $set: { externalId: A27_ID } });

    const { job } = await run(await queueLink(user._id), { [A27]: "product-galaxy-a27" });

    expect(job.status).toBe("succeeded");
    const products = await Product.find().lean();
    expect(products).toHaveLength(1);
    // The listing stays the source of the title, the URL and the categories
    expect(products[0]).toMatchObject({
      _id: existing._id,
      title: "Samsung Galaxy A27 (s listinga)",
      url: `${A27}-stari-oblik`,
      categories: ["mobiteli"],
      priceCents: 30_999,
      previousPriceCents: 37_999,
      priceChangedAt: NOW,
      priceCheckedAt: NOW,
    });
    expect(await PricePoint.countDocuments({ productId: existing._id })).toBe(1);
    expect(await WishlistItem.find().lean()).toMatchObject([
      { productId: existing._id, source: "link", addedPriceCents: 30_999 },
    ]);
  });

  test("robots.txt forbids → failed robots_forbidden, no request", async () => {
    const user = await insertUser();
    const { job } = await run(await queueLink(user._id), {
      [A27]: { kind: "blocked", status: 0, reason: "robots" },
    });

    expect(job).toMatchObject({ status: "failed", error: "robots_forbidden", finishedAt: NOW });
    expect(await Product.countDocuments()).toBe(0);
    expect(await WishlistItem.countDocuments()).toBe(0);
  });

  test("404 → failed not_found", async () => {
    const user = await insertUser();
    const { job } = await run(await queueLink(user._id), {
      [A27]: { kind: "error", status: 404, message: "HTTP 404" },
    });

    expect(job).toMatchObject({ status: "failed", error: "not_found" });
  });

  test("a blocked page or a server error → failed shop_unavailable", async () => {
    const user = await insertUser();
    const blocked = await run(await queueLink(user._id), {
      [A27]: { kind: "blocked", status: 403, reason: "forbidden" },
    });
    const broken = await run(await queueLink(user._id), {
      [A27]: { kind: "error", status: 503, message: "HTTP 503" },
    });

    expect(blocked.job).toMatchObject({ status: "failed", error: "shop_unavailable" });
    expect(broken.job).toMatchObject({ status: "failed", error: "shop_unavailable" });
  });

  test("a page the parser cannot read → failed not_a_product", async () => {
    const user = await insertUser();
    const { job } = await run(await queueLink(user._id), { [A27]: "mobiteli-p1" });

    expect(job).toMatchObject({ status: "failed", error: "not_a_product" });
    expect(await Product.countDocuments()).toBe(0);
  });

  test("a disabled shop → failed no_shops, no request", async () => {
    const user = await insertUser();
    await insertStore("harveynorman", false);
    const { job, calls } = await run(
      await queueLink(user._id, "https://www.harveynorman.hr/samsung-galaxy-a25"),
      {},
    );

    expect(job).toMatchObject({ status: "failed", error: "no_shops" });
    expect(calls).toEqual([]);
  });

  test("a full wishlist at run time → failed wishlist_full", async () => {
    const user = await insertUser();
    for (let i = 0; i < 20; i++) {
      const product = await insertProduct({ title: `Proizvod ${i}`, storeSlug: "links" });
      await insertWishlistItem(user._id, product._id);
    }

    const { job } = await run(await queueLink(user._id), { [A27]: "product-galaxy-a27" });

    expect(job).toMatchObject({ status: "failed", error: "wishlist_full" });
    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(20);
    // The product is everyone's, so its page read stays saved
    expect(await Product.countDocuments({ externalId: A27_ID })).toBe(1);
  });

  test("its own running job does not take a wishlist place", async () => {
    const user = await insertUser();
    for (let i = 0; i < 19; i++) {
      const product = await insertProduct({ title: `Proizvod ${i}`, storeSlug: "links" });
      await insertWishlistItem(user._id, product._id);
    }

    const { job } = await run(await queueLink(user._id), { [A27]: "product-galaxy-a27" });

    expect(job.status).toBe("succeeded");
    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(20);
  });

  test("the user deleted the account meanwhile → failed, no item", async () => {
    const user = await insertUser();
    const job = await queueLink(user._id);
    await User.deleteOne({ _id: user._id });

    const result = await run(job, { [A27]: "product-galaxy-a27" });

    expect(result.job).toMatchObject({ status: "failed", error: "unauthorized" });
    expect(result.calls).toEqual([]);
    expect(await WishlistItem.countDocuments()).toBe(0);
  });

  test("a job deleted with the account while it ran ends quietly", async () => {
    const user = await insertUser();
    const job = await queueLink(user._id);
    await ScrapeJob.deleteOne({ _id: job._id });

    await expect(run(job, { [A27]: "product-galaxy-a27" })).resolves.toBeDefined();
  });

  test("a later category crawl of the same product updates it, no duplicate", async () => {
    const user = await insertUser();
    await run(await queueLink(user._id), { [A27]: "product-galaxy-a27" });
    const listing = linksAdapter.parseListing(fixture("mobiteli-p1"), LISTING);

    await saveCategoryCrawl({
      storeSlug: "links",
      category: "mobiteli",
      products: listing.items,
      seenAt: new Date(NOW.getTime() + 60_000),
      complete: false,
    });

    const a27 = await Product.find({ storeSlug: "links", externalId: A27_ID }).lean();
    expect(a27).toHaveLength(1);
    expect(a27[0]).toMatchObject({ categories: ["mobiteli"], priceCents: 37_999 });
    expect(await WishlistItem.find().lean()).toMatchObject([{ productId: a27[0]!._id }]);
  });
});
