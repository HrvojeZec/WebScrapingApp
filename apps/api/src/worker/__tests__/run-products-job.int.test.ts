import { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { ShopSlug } from "@storeseeker/shared";
import { Notification } from "../../db/models/notification";
import { Product, type ProductDocument } from "../../db/models/product";
import { ScrapeJob } from "../../db/models/scrape-job";
import { createLogger } from "../../http/logger";
import { createPriceDropNotifications } from "../../modules/notifications/price-drops";
import type { Clock } from "../../scraping/http/clock";
import { systemClock } from "../../scraping/http/clock";
import type { PageSource } from "../../scraping/page-source";
import type { ProductPage } from "../../scraping/types";
import { insertProduct, insertStore, insertWishlistItem } from "../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../test/mongo";
import { claimNextJob, enqueueProductsJob } from "../queue";
import type { JobDeps } from "../run-categories-job";
import { runProductsJob } from "../run-products-job";
import { fakeAdapter, fakeSource, type FakeAnswer } from "./fakes";

const NOW = new Date("2026-12-01T07:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const clock: Clock = { now: () => NOW.getTime(), sleep: systemClock.sleep };
const adapters = {
  harveynorman: fakeAdapter({}),
  links: { ...fakeAdapter({}), slug: "links" as const },
};

function page(priceCents = 10_000): ProductPage {
  return { priceCents, regularPriceCents: null, available: true };
}

async function wishlisted(title: string, storeSlug: ShopSlug = "harveynorman") {
  const product = await insertProduct({ title, storeSlug, priceCents: 10_000 });
  await insertWishlistItem(new Types.ObjectId(), product._id);
  return product;
}

async function checkedAt(product: ProductDocument, date: Date) {
  await Product.updateOne({ _id: product._id }, { $set: { priceCheckedAt: date } });
}

const reload = (product: ProductDocument) => Product.findById(product._id).lean();

async function runJob(
  answers: Record<string, FakeAnswer>,
  deps: Partial<JobDeps> = {},
  source?: PageSource,
) {
  await enqueueProductsJob({ source: "schedule", now: NOW });
  const job = (await claimNextJob(NOW))!;
  const fake = fakeSource(answers);
  await runProductsJob(
    job,
    {
      sources: { http: source ?? fake.source },
      adapters,
      clock,
      logger: createLogger("silent"),
      ...deps,
    },
    new AbortController().signal,
  );
  return { job: (await ScrapeJob.findById(job._id).lean())!, calls: fake.calls };
}

describe("runProductsJob", () => {
  beforeAll(connectMemoryMongoDB);
  afterAll(disconnectMemoryMongoDB);
  beforeEach(async () => {
    await clearDatabase();
    await insertStore("harveynorman");
    await insertStore("links");
  });

  test("a product on two wishlists is requested once, and only wishlisted ones", async () => {
    const tv = await wishlisted("TV");
    await insertWishlistItem(new Types.ObjectId(), tv._id);
    await insertStore("emmezeta", false);
    await wishlisted("Off", "emmezeta");
    await insertProduct({ title: "Nobody wants it", storeSlug: "harveynorman" });

    const { calls } = await runJob({ [tv.url]: page(9_000) });

    expect(calls).toEqual([tv.url]);
    expect(await reload(tv)).toMatchObject({ priceCents: 9_000, priceCheckedAt: NOW });
  });

  test("checks the never checked first, then the oldest, up to the limit", async () => {
    const yesterday = await wishlisted("Yesterday");
    const never = await wishlisted("Never");
    const twoDaysAgo = await wishlisted("Two days ago");
    await checkedAt(yesterday, new Date(NOW.getTime() - DAY_MS));
    await checkedAt(twoDaysAgo, new Date(NOW.getTime() - 2 * DAY_MS));

    const { calls } = await runJob(
      { [never.url]: page(), [twoDaysAgo.url]: page(), [yesterday.url]: page() },
      { priceCheckMax: 2 },
    );

    expect(calls).toEqual([never.url, twoDaysAgo.url]);
    // Left for the next job
    expect((await reload(yesterday))?.priceCheckedAt).toEqual(new Date(NOW.getTime() - DAY_MS));
  });

  test("a page robots.txt forbids is skipped and its product stays as it was", async () => {
    const old = await wishlisted("Old link");
    const before = await reload(old);

    // The polite client answers this without sending a request
    const { job } = await runJob({ [old.url]: { kind: "blocked", status: 0, reason: "robots" } });

    expect(await reload(old)).toEqual(before);
    expect(job.status).toBe("succeeded");
    expect(job.perStore[0]).toMatchObject({
      storeSlug: "harveynorman",
      status: "ok",
      pages: 0,
      products: 0,
      error: "robots.txt forbids a product page",
    });
  });

  test.each([404, 410])("a page that answers %i makes the product unavailable", async (status) => {
    const gone = await wishlisted("Gone");
    const { job } = await runJob({ [gone.url]: { kind: "error", status, message: "HTTP" } });
    expect(await reload(gone)).toMatchObject({ available: false, priceCents: 10_000 });
    expect(job.perStore[0]).toMatchObject({ status: "ok", pages: 1, products: 1 });
  });

  test("a page that is not a product page changes nothing", async () => {
    const moved = await wishlisted("Moved");
    const before = await reload(moved);

    const { job } = await runJob({ [moved.url]: null });

    expect(await reload(moved)).toEqual(before);
    expect(job.status).toBe("failed");
    expect(job.perStore[0]).toMatchObject({
      status: "error",
      pages: 1,
      products: 0,
      error: "not a product page",
    });
  });

  test("a blocked shop is asked nothing more, and the other shop is still checked", async () => {
    const first = await wishlisted("First");
    const second = await wishlisted("Second");
    await checkedAt(second, new Date(NOW.getTime() - DAY_MS));
    const links = await wishlisted("Links phone", "links");

    const { job, calls } = await runJob({
      [first.url]: { kind: "blocked", status: 403, reason: "forbidden" },
      [second.url]: page(),
      [links.url]: page(8_000),
    });

    expect(calls).toEqual([first.url, links.url]);
    expect((await reload(links))?.priceCents).toBe(8_000);
    expect(job.status).toBe("partial");
    const byShop = Object.fromEntries(job.perStore.map((part) => [part.storeSlug, part]));
    expect(byShop.harveynorman).toMatchObject({ status: "blocked", pages: 1, products: 0 });
    expect(byShop.links).toMatchObject({ status: "ok", pages: 1, products: 1 });
  });

  test("counts requests and successful checks, and a failed one makes the job partial", async () => {
    const ok = await wishlisted("Fine");
    const broken = await wishlisted("Broken");
    await checkedAt(broken, new Date(NOW.getTime() - DAY_MS));

    const { job } = await runJob({
      [ok.url]: page(),
      [broken.url]: { kind: "error", status: 500, message: "HTTP 500" },
    });

    expect(job).toMatchObject({ kind: "products", status: "partial", finishedAt: NOW });
    expect(job.perStore[0]).toMatchObject({
      status: "partial",
      pages: 2,
      products: 1,
      error: "HTTP 500",
    });
  });

  test("calls onPricesChecked once with the end of the job", async () => {
    const tv = await wishlisted("TV");
    const onPricesChecked = vi.fn(() => Promise.resolve());

    const { job } = await runJob({ [tv.url]: page() }, { onPricesChecked });

    expect(job.status).toBe("succeeded");
    expect(onPricesChecked).toHaveBeenCalledOnce();
    expect(onPricesChecked).toHaveBeenCalledWith(job.finishedAt);
  });

  test("with price-drop alerts, a wishlisted product 10 % cheaper gives exactly one notification", async () => {
    const tv = await wishlisted("TV");

    // The real clock: a fixed date older than the TTL would let Mongo delete the notification
    await runJob(
      { [tv.url]: page(9_000) },
      {
        clock: systemClock,
        onPricesChecked: async (now) => {
          await createPriceDropNotifications(now);
        },
      },
    );

    const notifications = await Notification.find().lean();
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({ priceCents: 9_000, previousPriceCents: 10_000 });
    expect(notifications[0]!.productId.equals(tv._id)).toBe(true);
  });

  test("an onPricesChecked that throws leaves the job succeeded", async () => {
    const tv = await wishlisted("TV");
    const onPricesChecked = vi.fn(() => Promise.reject(new Error("alerts failed")));

    const { job } = await runJob({ [tv.url]: page() }, { onPricesChecked });

    expect(job.status).toBe("succeeded");
    expect(onPricesChecked).toHaveBeenCalledOnce();
  });

  test("a stop between two products ends the job before the next one", async () => {
    const first = await wishlisted("First");
    const second = await wishlisted("Second");
    await checkedAt(second, new Date(NOW.getTime() - DAY_MS));
    await enqueueProductsJob({ source: "schedule", now: NOW });
    const job = (await claimNextJob(NOW))!;
    const controller = new AbortController();
    const calls: string[] = [];
    // The stop arrives while the first page is already on its way back
    const source: PageSource = {
      get(url) {
        calls.push(url);
        controller.abort(new Error("worker stopped"));
        return Promise.resolve({ kind: "ok", status: 200, url, html: JSON.stringify(page()) });
      },
    };
    const onPricesChecked = vi.fn(() => Promise.resolve());

    await expect(
      runProductsJob(
        job,
        { sources: { http: source }, adapters, clock, onPricesChecked },
        controller.signal,
      ),
    ).rejects.toThrow("worker stopped");
    expect(calls).toEqual([first.url]);
    expect(onPricesChecked).not.toHaveBeenCalled();
  });
});
