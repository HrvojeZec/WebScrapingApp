import { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { CORE_CATEGORY_SLUGS } from "@storeseeker/shared";
import { CategoryState } from "../../db/models/category-state";
import { ScheduleState } from "../../db/models/schedule-state";
import { ScrapeJob } from "../../db/models/scrape-job";
import { Store } from "../../db/models/store";
import { insertProduct, insertWishlistItem } from "../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../test/mongo";
import { claimNextJob } from "../queue";
import { enqueueScheduledIfDue } from "../schedule";

const MORNING = new Date(2026, 10, 25, 8, 0);

async function addWishlistItem() {
  const product = await insertProduct({ title: "TV", storeSlug: "harveynorman" });
  await insertWishlistItem(new Types.ObjectId(), product._id);
}

describe("enqueueScheduledIfDue", () => {
  beforeAll(connectMemoryMongoDB);
  afterAll(disconnectMemoryMongoDB);
  beforeEach(async () => {
    await clearDatabase();
    await Store.create({
      slug: "harveynorman",
      name: "Harvey Norman",
      baseUrl: "https://www.harveynorman.hr",
    });
  });

  test("a first run adds one scheduled job for every core category", async () => {
    const [job] = await enqueueScheduledIfDue(MORNING);
    expect(job).toMatchObject({
      kind: "categories",
      source: "schedule",
      priority: 1,
      categories: [...CORE_CATEGORY_SLUGS],
    });
    expect(await ScrapeJob.countDocuments()).toBe(1);
  });

  test("the scheduled categories job covers tracked extras and not untracked ones", async () => {
    await CategoryState.create([
      { _id: "monitori", trackedSince: MORNING, trackedBy: null },
      { _id: "konzole", trackedSince: null, trackedBy: null },
    ]);
    const [job] = await enqueueScheduledIfDue(MORNING);
    expect(job?.categories).toEqual([...CORE_CATEGORY_SLUGS, "monitori"]);
  });

  test("the same slot does not add a second job", async () => {
    await enqueueScheduledIfDue(MORNING);
    await ScrapeJob.updateMany({}, { status: "succeeded" });
    expect(await enqueueScheduledIfDue(new Date(2026, 10, 25, 9, 30))).toEqual([]);
    expect(await ScrapeJob.countDocuments()).toBe(1);
  });

  test("two calls at once add one job", async () => {
    const jobs = await Promise.all([
      enqueueScheduledIfDue(MORNING),
      enqueueScheduledIfDue(MORNING),
    ]);
    expect(jobs.flat()).toHaveLength(1);
    expect(await ScrapeJob.countDocuments()).toBe(1);
  });

  test("a worker off for two days adds one catch-up job, not one per missed slot", async () => {
    await enqueueScheduledIfDue(MORNING);
    await ScrapeJob.updateMany({}, { status: "succeeded" });
    expect(await enqueueScheduledIfDue(new Date(2026, 10, 27, 8, 0))).toHaveLength(1);
    expect(await ScrapeJob.countDocuments()).toBe(2);
  });

  test("an active job for every category moves the slot without a new job", async () => {
    await enqueueScheduledIfDue(MORNING);
    await claimNextJob(MORNING);
    const evening = new Date(2026, 10, 25, 19, 5);
    expect(await enqueueScheduledIfDue(evening)).toEqual([]);
    expect(await ScrapeJob.countDocuments()).toBe(1);
    const state = await ScheduleState.findById("categories").lean();
    expect(state?.lastSlotAt).toEqual(new Date(2026, 10, 25, 19, 0));
  });

  describe("the wishlist check", () => {
    beforeEach(async () => {
      // This morning's crawl is already queued, so only the wishlist slot is due at 8:00
      await ScheduleState.create({ _id: "categories", lastSlotAt: new Date(2026, 10, 25, 7, 0) });
    });

    test("8:00 adds one wishlist job and 8:30 adds nothing", async () => {
      await addWishlistItem();
      const jobs = await enqueueScheduledIfDue(MORNING);
      expect(jobs).toHaveLength(1);
      expect(jobs[0]).toMatchObject({
        kind: "products",
        source: "schedule",
        categories: [],
        perStore: [{ storeSlug: "harveynorman", status: "pending" }],
      });
      await ScrapeJob.updateMany({}, { status: "succeeded" });
      expect(await enqueueScheduledIfDue(new Date(2026, 10, 25, 8, 30))).toEqual([]);
    });

    test("without a wishlisted product there is no job, and the slot is used up", async () => {
      expect(await enqueueScheduledIfDue(MORNING)).toEqual([]);
      const state = await ScheduleState.findById("products").lean();
      expect(state?.lastSlotAt).toEqual(MORNING);
    });

    test("a wishlist job still queued gets no second one", async () => {
      await addWishlistItem();
      await enqueueScheduledIfDue(MORNING);
      expect(await enqueueScheduledIfDue(new Date(2026, 10, 25, 20, 0))).toHaveLength(1);
      expect(await ScrapeJob.countDocuments({ kind: "products" })).toBe(1);
    });
  });

  test("a worker off from 6 to 21 adds one crawl and one wishlist job, the crawl first", async () => {
    await addWishlistItem();
    await ScheduleState.create([
      { _id: "categories", lastSlotAt: new Date(2026, 10, 24, 19, 0) },
      { _id: "products", lastSlotAt: new Date(2026, 10, 24, 20, 0) },
    ]);
    const nine = new Date(2026, 10, 25, 21, 0);

    expect(await enqueueScheduledIfDue(nine)).toHaveLength(2);
    expect((await claimNextJob(nine))?.kind).toBe("categories");
    expect((await claimNextJob(nine))?.kind).toBe("products");
  });
});
