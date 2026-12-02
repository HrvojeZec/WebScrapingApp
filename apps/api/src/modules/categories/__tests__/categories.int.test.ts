import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { CATEGORY_SLUGS, type CategoryDto } from "@storeseeker/shared";
import { CategoryState } from "../../../db/models/category-state";
import { Meta } from "../../../db/models/meta";
import { ScrapeJob } from "../../../db/models/scrape-job";
import { testAgent } from "../../../test/agent";
import { createTestApp } from "../../../test/app";
import { insertProduct, insertStore, insertUser, TEST_PASSWORD } from "../../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { setCategoryTracked, trackedCategories } from "../categories.service";

const NOW = new Date("2026-12-02T10:00:00Z");
const buildApp = () => createTestApp({ now: () => NOW });

async function signedIn(app = buildApp()) {
  const user = await insertUser();
  const agent = testAgent(app);
  await agent
    .post("/api/auth/login")
    .send({ email: user.email, password: TEST_PASSWORD })
    .expect(200);
  return { user, agent };
}

beforeAll(connectMemoryMongoDB);
afterAll(disconnectMemoryMongoDB);
beforeEach(clearDatabase);

describe("GET /api/categories", () => {
  test("lists every category with tracked, shops and count", async () => {
    await insertStore("links");
    await insertStore("emmezeta");
    await insertStore("harveynorman", false);
    await insertProduct({ title: "Mobitel A", storeSlug: "links", categories: ["mobiteli"] });
    await insertProduct({ title: "Router B", storeSlug: "links", categories: ["mreza"] });
    await insertProduct({ title: "Router C", storeSlug: "links", categories: ["mreza"] });
    // Neither an unavailable product nor one of a switched-off shop is in search, so neither counts
    await insertProduct({
      title: "Router D",
      storeSlug: "links",
      categories: ["mreza"],
      available: false,
    });
    await insertProduct({ title: "Router E", storeSlug: "harveynorman", categories: ["mreza"] });
    await CategoryState.create({ _id: "monitori", trackedSince: NOW, trackedBy: null });
    await CategoryState.create({ _id: "konzole", trackedSince: null, trackedBy: null });

    const res = await request(buildApp()).get("/api/categories");
    expect(res.status).toBe(200);
    const body = res.body as CategoryDto[];
    expect(body.map((category) => category.slug)).toEqual([...CATEGORY_SLUGS]);
    const bySlug = Object.fromEntries(body.map((category) => [category.slug, category]));
    expect(bySlug.mobiteli).toEqual({
      slug: "mobiteli",
      label: "Mobiteli",
      tracked: true,
      shops: ["links"],
      productCount: 1,
    } satisfies CategoryDto);
    expect(bySlug.mreza).toEqual({
      slug: "mreza",
      label: "Mreža i routeri",
      tracked: false,
      shops: ["links"],
      productCount: 2,
    } satisfies CategoryDto);
    expect(bySlug.monitori).toMatchObject({ tracked: true, shops: ["links", "emmezeta"] });
    expect(bySlug.konzole).toMatchObject({ tracked: false, shops: ["links"], productCount: 0 });
    expect(bySlug.televizori?.shops).toEqual(["links", "emmezeta"]);
  });
});

describe("POST /api/categories/:slug/track", () => {
  beforeEach(async () => {
    await insertStore("links");
  });

  test("a guest cannot track", async () => {
    const res = await request(buildApp()).post("/api/categories/mreza/track");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("unauthorized");
    expect(await ScrapeJob.countDocuments()).toBe(0);
  });

  test("unknown slug is 404", async () => {
    const { agent } = await signedIn();
    const res = await agent.post("/api/categories/printeri/track");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("not_found");
  });

  test("core or already tracked is 200 and queues nothing", async () => {
    await CategoryState.create({ _id: "monitori", trackedSince: NOW, trackedBy: null });
    const { agent } = await signedIn();
    const core = await agent.post("/api/categories/mobiteli/track");
    expect(core.status).toBe(200);
    expect(core.body).toEqual({ tracked: true });
    const tracked = await agent.post("/api/categories/monitori/track");
    expect(tracked.status).toBe(200);
    expect(tracked.body).toEqual({ tracked: true });
    expect(await ScrapeJob.countDocuments()).toBe(0);
  });

  test("tracking queues one user-priority categories job and stores who and when", async () => {
    const { user, agent } = await signedIn();
    const res = await agent.post("/api/categories/mreza/track");
    expect(res.status).toBe(202);
    expect(res.body).toMatchObject({
      kind: "categories",
      source: "request",
      status: "queued",
      categories: ["mreza"],
      perStore: [{ storeSlug: "links", status: "pending" }],
      createdAt: NOW.toISOString(),
      queuePosition: 0,
    });
    const jobs = await ScrapeJob.find().lean();
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ categories: ["mreza"], priority: 0 });
    const state = await CategoryState.findById("mreza").lean();
    expect(state?.trackedSince).toEqual(NOW);
    expect(String(state?.trackedBy)).toBe(String(user._id));
    expect(await trackedCategories()).toContain("mreza");
  });

  test("two tracks at once queue one job", async () => {
    const { agent } = await signedIn();
    const [first, second] = await Promise.all([
      agent.post("/api/categories/mreza/track"),
      agent.post("/api/categories/mreza/track"),
    ]);
    expect([first.status, second.status].sort()).toEqual([200, 202]);
    expect(await ScrapeJob.countDocuments()).toBe(1);
  });

  test("no enabled shop has it → 409 no_shops", async () => {
    await clearDatabase();
    // Emmezeta has no consoles, and Links is switched off
    await insertStore("emmezeta");
    await insertStore("links", false);
    const { agent } = await signedIn();
    const res = await agent.post("/api/categories/konzole/track");
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("no_shops");
    expect(await ScrapeJob.countDocuments()).toBe(0);
    expect(await CategoryState.countDocuments()).toBe(0);
  });

  test("demo database → 409 demo_dataset", async () => {
    await Meta.create({ _id: "dataset", demo: true, seededAt: NOW });
    const { agent } = await signedIn();
    const res = await agent.post("/api/categories/mreza/track");
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("demo_dataset");
    expect(await ScrapeJob.countDocuments()).toBe(0);
    expect(await CategoryState.countDocuments()).toBe(0);
  });

  test("needs the CSRF header", async () => {
    const user = await insertUser();
    // A plain agent keeps the cookies but never sends the token header, like a forged form
    const agent = request.agent(buildApp());
    await agent
      .post("/api/auth/login")
      .send({ email: user.email, password: TEST_PASSWORD })
      .expect(200);
    const res = await agent.post("/api/categories/mreza/track");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("invalid_csrf_token");
    expect(await ScrapeJob.countDocuments()).toBe(0);
  });
});

describe("setCategoryTracked", () => {
  test("on tracks an extra and off stops it, keeping nobody as the one who added it", async () => {
    expect(await setCategoryTracked("konzole", true, NOW)).toEqual({
      slug: "konzole",
      trackedSince: NOW,
    });
    expect(await trackedCategories()).toContain("konzole");
    expect((await CategoryState.findById("konzole").lean())?.trackedBy).toBeNull();

    expect(await setCategoryTracked("konzole", false, NOW)).toEqual({
      slug: "konzole",
      trackedSince: null,
    });
    expect(await trackedCategories()).not.toContain("konzole");
  });

  test("on keeps the first date of a category already tracked", async () => {
    const earlier = new Date("2026-12-01T10:00:00Z");
    await setCategoryTracked("monitori", true, earlier);
    expect((await setCategoryTracked("monitori", true, NOW)).trackedSince).toEqual(earlier);
  });

  test("refuses a core category, which is always tracked", async () => {
    await expect(setCategoryTracked("mobiteli", false, NOW)).rejects.toThrow(/always tracked/);
  });
});

describe("trackedCategories", () => {
  test("core first, then tracked extras in catalog order", async () => {
    await CategoryState.create({ _id: "konzole", trackedSince: NOW, trackedBy: null });
    await CategoryState.create({ _id: "mreza", trackedSince: NOW, trackedBy: null });
    expect(await trackedCategories()).toEqual([
      "mobiteli",
      "laptopi",
      "televizori",
      "tableti",
      "slusalice",
      "mreza",
      "konzole",
    ]);
  });
});
