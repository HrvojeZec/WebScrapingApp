import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { DEMO_STORE_SLUGS, JOB_KINDS, SHOP_SLUGS } from "@storeseeker/shared";
import { CrawlRun } from "../../db/models/crawl-run";
import { Meta } from "../../db/models/meta";
import { Product } from "../../db/models/product";
import { ScheduleState } from "../../db/models/schedule-state";
import { Store } from "../../db/models/store";
import { connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../test/mongo";
import { enqueueScheduledIfDue } from "../../worker/schedule";
import { seedE2eDataset } from "../e2e-dataset";

const NOW = new Date(2026, 11, 2, 12);

beforeAll(async () => {
  await connectMemoryMongoDB();
  await seedE2eDataset(NOW);
});
afterAll(disconnectMemoryMongoDB);

describe("seedE2eDataset", () => {
  test("has the demo stores and the three real shops, all enabled", async () => {
    const stores = await Store.find({}, { slug: 1, enabled: 1 }).lean();
    expect(stores.map((store) => store.slug).sort()).toEqual(
      [...DEMO_STORE_SLUGS, ...SHOP_SLUGS].sort(),
    );
    expect(stores.every((store) => store.enabled)).toBe(true);
  });

  test("has the demo products", async () => {
    expect(await Product.countDocuments({ storeSlug: { $in: DEMO_STORE_SLUGS } })).toBeGreaterThan(
      0,
    );
  });

  test("is not marked as the demo dataset, so refreshing prices runs the worker", async () => {
    expect(await Meta.exists({ _id: "dataset" })).toBeNull();
  });

  test("has no crawl of a real shop yet", async () => {
    expect(await CrawlRun.countDocuments({ storeSlug: { $in: SHOP_SLUGS } })).toBe(0);
  });

  test("starts no scheduled job, so only the tests' own refreshes reach the worker", async () => {
    expect(await ScheduleState.countDocuments({ _id: { $in: JOB_KINDS } })).toBe(JOB_KINDS.length);
    const tomorrowEvening = new Date(2026, 11, 3, 21);
    expect(await enqueueScheduledIfDue(tomorrowEvening)).toEqual([]);
  });
});
