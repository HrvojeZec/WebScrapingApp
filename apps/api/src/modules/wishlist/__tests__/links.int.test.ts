import { Types } from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import type { PendingLinksDto, ProductLinkResponse, WishlistItemDto } from "@storeseeker/shared";
import { Meta } from "../../../db/models/meta";
import { ScrapeJob } from "../../../db/models/scrape-job";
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

const HOUR_MS = 60 * 60 * 1000;
const A27 =
  "https://www.links.hr/hr/mobitel-samsung-galaxy-a27-5g-67-6gb-128gb-android-16-rozi-0103011711";
const linkOf = (n: number) => `https://www.links.hr/hr/mobitel-${n}-${1_000_000_000 + n}`;

beforeAll(async () => {
  await connectMemoryMongoDB();
  await WishlistItem.init();
});
afterAll(disconnectMemoryMongoDB);
beforeEach(async () => {
  await clearDatabase();
  await insertStore("links");
  await insertStore("harveynorman", false);
});

async function signedIn(email?: string) {
  const user = await insertUser(email ? { email } : {});
  const agent = testAgent(createTestApp());
  await agent
    .post("/api/auth/login")
    .send({ email: user.email, password: TEST_PASSWORD })
    .expect(200);
  return { user, agent };
}

async function insertLinkJob(
  userId: Types.ObjectId,
  url: string,
  fields: { status?: string; createdAt?: Date; finishedAt?: Date; error?: string } = {},
) {
  return ScrapeJob.create({
    kind: "link",
    source: "request",
    priority: 0,
    url,
    userId,
    status: fields.status ?? "queued",
    createdAt: fields.createdAt ?? new Date(),
    ...(fields.finishedAt ? { finishedAt: fields.finishedAt } : {}),
    ...(fields.error ? { error: fields.error } : {}),
  });
}

describe("a guest", () => {
  test("a guest gets 401", async () => {
    const app = createTestApp();
    for (const res of [
      await request(app).post("/api/wishlist/links").send({ url: A27 }),
      await request(app).get("/api/wishlist/links/pending"),
      await request(app).delete(`/api/wishlist/links/${new Types.ObjectId().toHexString()}`),
    ]) {
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("unauthorized");
    }
  });
});

describe("POST /api/wishlist/links", () => {
  test("a link of another site is 400 invalid_product_link", async () => {
    const { agent } = await signedIn();

    for (const url of ["https://example.com/hr/mobitel-0103011711", "", "x".repeat(501)]) {
      const res = await agent.post("/api/wishlist/links").send({ url }).expect(400);
      expect(res.body.error.code).toBe("invalid_product_link");
    }
    const res = await agent.post("/api/wishlist/links").send({ url: "https://example.com/p/1" });
    expect(res.body.error.message).toBe(
      "Zalijepi poveznicu proizvoda iz Linksa, Harvey Normana ili Emmezete.",
    );
    expect(await ScrapeJob.countDocuments()).toBe(0);
  });

  test("a known product is added at once with source link", async () => {
    const { user, agent } = await signedIn();
    const product = await insertProduct({
      title: "Samsung Galaxy A27",
      storeSlug: "links",
      priceCents: 30_999,
      url: A27,
    });

    const res = await agent.post("/api/wishlist/links").send({ url: A27 }).expect(201);

    const { item } = res.body as { item: WishlistItemDto };
    expect(item.product.id).toBe(product.id);
    expect(item.source).toBe("link");
    expect(item.addedPriceCents).toBe(30_999);
    expect(await ScrapeJob.countDocuments()).toBe(0);
    const list = await agent.get("/api/wishlist").expect(200);
    expect(list.body.items.map((i: WishlistItemDto) => i.source)).toEqual(["link"]);
    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(1);
  });

  test("a known product with tracking parameters is the same product", async () => {
    const { user, agent } = await signedIn();
    await insertProduct({ title: "Samsung Galaxy A27", storeSlug: "links", url: A27 });
    const messy = `http://links.hr/hr/Mobitel-Samsung-Galaxy-A27-5G-67-6GB-128GB-Android-16-Rozi-0103011711/?utm_source=x#reviews`;

    await agent.post("/api/wishlist/links").send({ url: messy }).expect(201);
    await agent.post("/api/wishlist/links").send({ url: A27 }).expect(200);

    expect(await WishlistItem.countDocuments({ userId: user._id })).toBe(1);
    expect(await ScrapeJob.countDocuments()).toBe(0);
  });

  test("a target price set later keeps the item on the link tab", async () => {
    const { agent } = await signedIn();
    const product = await insertProduct({ title: "A27", storeSlug: "links", url: A27 });
    await agent.post("/api/wishlist/links").send({ url: A27 }).expect(201);

    const res = await agent.put(`/api/wishlist/${product.id}`).send({ targetPriceCents: 25_000 });

    expect(res.status).toBe(200);
    expect(res.body.item).toMatchObject({ source: "link", targetPriceCents: 25_000 });
  });

  test("a product saved from search moves to the link tab when its link is pasted", async () => {
    const { user, agent } = await signedIn();
    const product = await insertProduct({ title: "A27", storeSlug: "links", url: A27 });
    await insertWishlistItem(user._id, product._id, { targetPriceCents: 25_000 });

    const res = await agent.post("/api/wishlist/links").send({ url: A27 }).expect(200);

    expect(res.body.item.source).toBe("link");
    expect(res.body.item.targetPriceCents).toBe(25_000);
  });

  test("a new link queues one job, the same link again reuses it", async () => {
    const { user, agent } = await signedIn();

    const [first, second] = await Promise.all([
      agent.post("/api/wishlist/links").send({ url: A27 }),
      agent.post("/api/wishlist/links").send({ url: `${A27}?utm_source=newsletter` }),
    ]);

    expect(first.status).toBe(202);
    expect(second.status).toBe(202);
    const job = (first.body as Extract<ProductLinkResponse, { job: unknown }>).job;
    expect(job).toMatchObject({ url: A27, status: "queued", queuePosition: 0, error: null });
    expect(second.body.job.id).toBe(job.id);
    const saved = await ScrapeJob.find().lean();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ kind: "link", priority: 0, url: A27, userId: user._id });
    expect(await WishlistItem.countDocuments()).toBe(0);
  });

  test("a failed link pasted again replaces its failed row", async () => {
    const { user, agent } = await signedIn();
    await insertLinkJob(user._id, A27, {
      status: "failed",
      error: "shop_unavailable",
      finishedAt: new Date(),
    });
    const other = await insertLinkJob(user._id, linkOf(1), {
      status: "failed",
      finishedAt: new Date(),
    });

    const res = await agent.post("/api/wishlist/links").send({ url: A27 }).expect(202);

    const pending = await agent.get("/api/wishlist/links/pending").expect(200);
    const rows = (pending.body as PendingLinksDto).jobs.map((job) => [job.id, job.status]);
    expect(rows).toEqual([
      [res.body.job.id, "queued"],
      [other.id, "failed"],
    ]);
  });

  test("a failed link whose product is known meanwhile leaves no failed row", async () => {
    const { user, agent } = await signedIn();
    await insertLinkJob(user._id, A27, { status: "failed", finishedAt: new Date() });
    await insertProduct({ title: "A27", storeSlug: "links", url: A27 });

    await agent.post("/api/wishlist/links").send({ url: A27 }).expect(201);

    expect(await ScrapeJob.countDocuments()).toBe(0);
  });

  test("a refused retry keeps the failed row", async () => {
    const { user, agent } = await signedIn();
    const failed = await insertLinkJob(user._id, A27, { status: "failed", finishedAt: new Date() });
    for (const n of [1, 2, 3]) await insertLinkJob(user._id, linkOf(n));

    await agent.post("/api/wishlist/links").send({ url: A27 }).expect(409);

    expect(await ScrapeJob.exists({ _id: failed._id })).not.toBeNull();
  });

  test("a fourth active link is 409 link_jobs_limit", async () => {
    const { user, agent } = await signedIn();
    await insertLinkJob(user._id, linkOf(1));
    await insertLinkJob(user._id, linkOf(2), { status: "running" });
    await insertLinkJob(user._id, linkOf(3));
    // Finished jobs and other people's jobs do not count
    await insertLinkJob(user._id, linkOf(4), { status: "failed", finishedAt: new Date() });
    await insertLinkJob(new Types.ObjectId(), linkOf(5));

    const res = await agent
      .post("/api/wishlist/links")
      .send({ url: linkOf(6) })
      .expect(409);

    expect(res.body.error).toEqual({
      code: "link_jobs_limit",
      message: "Već čekaju 3 poveznice. Pričekaj da se dohvate pa dodaj sljedeću.",
    });
    // The same link as an active job is still answered with that job
    await agent
      .post("/api/wishlist/links")
      .send({ url: linkOf(1) })
      .expect(202);
  });

  test("active link jobs count toward the wishlist limit", async () => {
    const { user, agent } = await signedIn();
    for (let i = 0; i < 19; i++) {
      const product = await insertProduct({ title: `Proizvod ${i}`, storeSlug: "links" });
      await insertWishlistItem(user._id, product._id);
    }
    await insertLinkJob(user._id, linkOf(1));
    const known = await insertProduct({ title: "A27", storeSlug: "links", url: A27 });

    const queued = await agent
      .post("/api/wishlist/links")
      .send({ url: linkOf(2) })
      .expect(409);
    const instant = await agent.post("/api/wishlist/links").send({ url: A27 }).expect(409);
    const heart = await agent.put(`/api/wishlist/${known.id}`).send({}).expect(409);

    for (const res of [queued, instant, heart]) expect(res.body.error.code).toBe("wishlist_full");
    expect(await ScrapeJob.countDocuments()).toBe(1);
  });

  test("a link of a disabled shop is 409 no_shops", async () => {
    const { agent } = await signedIn();

    const res = await agent
      .post("/api/wishlist/links")
      .send({ url: "https://www.harveynorman.hr/samsung-galaxy-a25" })
      .expect(409);

    expect(res.body.error).toEqual({
      code: "no_shops",
      message: "Trgovina Harvey Norman trenutno nije uključena, pa njezine poveznice ne pratimo.",
    });
  });

  test("demo database → 409 demo_dataset", async () => {
    const { agent } = await signedIn();
    await Meta.create({ _id: "dataset", demo: true, seededAt: new Date() });

    const res = await agent.post("/api/wishlist/links").send({ url: A27 }).expect(409);

    expect(res.body.error.code).toBe("demo_dataset");
    expect(await ScrapeJob.countDocuments()).toBe(0);
  });
});

describe("GET /api/wishlist/links/pending", () => {
  test("pending lists queued, running and recent failed jobs with queue position", async () => {
    const { user, agent } = await signedIn();
    const now = Date.now();
    // Someone's category crawl runs, so a queued link waits behind it
    await ScrapeJob.create({
      kind: "categories",
      source: "schedule",
      priority: 1,
      categories: ["mobiteli"],
      status: "running",
      createdAt: new Date(now - 3 * HOUR_MS),
    });
    const failed = await insertLinkJob(user._id, linkOf(1), {
      status: "failed",
      error: "not_a_product",
      createdAt: new Date(now - 3 * HOUR_MS),
      finishedAt: new Date(now - 2 * HOUR_MS),
    });
    await insertLinkJob(user._id, linkOf(2), {
      status: "failed",
      error: "not_found",
      createdAt: new Date(now - 30 * HOUR_MS),
      finishedAt: new Date(now - 25 * HOUR_MS),
    });
    await insertLinkJob(user._id, linkOf(3), {
      status: "succeeded",
      createdAt: new Date(now - HOUR_MS),
      finishedAt: new Date(now - HOUR_MS),
    });
    const running = await insertLinkJob(user._id, linkOf(4), {
      status: "running",
      createdAt: new Date(now - 2 * HOUR_MS),
    });
    const queued = await insertLinkJob(user._id, linkOf(5), {
      createdAt: new Date(now - HOUR_MS),
    });
    await insertLinkJob(new Types.ObjectId(), linkOf(6));

    const res = await agent.get("/api/wishlist/links/pending").expect(200);

    const { jobs } = res.body as PendingLinksDto;
    expect(jobs.map((job) => [job.id, job.status, job.queuePosition, job.error])).toEqual([
      [queued.id, "queued", 2, null],
      [running.id, "running", null, null],
      [failed.id, "failed", null, "not_a_product"],
    ]);
    expect(jobs[0]).toMatchObject({ url: linkOf(5), workerOnline: false });
  });

  test("an error that is not an API code reads as internal_error", async () => {
    const { user, agent } = await signedIn();
    await insertLinkJob(user._id, linkOf(1), {
      status: "failed",
      error: "worker error",
      finishedAt: new Date(),
    });

    const res = await agent.get("/api/wishlist/links/pending").expect(200);

    expect(res.body.jobs[0].error).toBe("internal_error");
  });
});

describe("DELETE /api/wishlist/links/:jobId", () => {
  test("removes the user's failed or queued job, never a running or someone else's one", async () => {
    const { user, agent } = await signedIn();
    const failed = await insertLinkJob(user._id, linkOf(1), {
      status: "failed",
      finishedAt: new Date(),
    });
    const queued = await insertLinkJob(user._id, linkOf(2));
    const running = await insertLinkJob(user._id, linkOf(3), { status: "running" });
    const foreign = await insertLinkJob(new Types.ObjectId(), linkOf(4));

    for (const job of [failed, queued, running, foreign]) {
      await agent.delete(`/api/wishlist/links/${job.id}`).expect(204);
    }

    const left = await ScrapeJob.find().lean();
    expect(left.map((job) => job._id.toHexString()).sort()).toEqual(
      [running.id, foreign.id].sort(),
    );
  });

  test("a malformed id is 400", async () => {
    const { agent } = await signedIn();
    await agent.delete("/api/wishlist/links/abc").expect(400);
  });
});

describe("account deletion", () => {
  test("deletes the user's link jobs", async () => {
    const { user, agent } = await signedIn();
    await insertLinkJob(user._id, linkOf(1));
    await insertLinkJob(user._id, linkOf(2), { status: "failed", finishedAt: new Date() });
    const other = await insertLinkJob(new Types.ObjectId(), linkOf(3));

    await agent.post("/api/auth/delete").send({ password: TEST_PASSWORD }).expect(204);

    const left = await ScrapeJob.find().lean();
    expect(left.map((job) => job._id.toHexString())).toEqual([other.id]);
  });
});
