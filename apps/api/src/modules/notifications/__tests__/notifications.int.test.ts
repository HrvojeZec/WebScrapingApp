import { Types } from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { LIMITS, type NotificationsDto } from "@storeseeker/shared";
import { Notification } from "../../../db/models/notification";
import { Product } from "../../../db/models/product";
import { testAgent } from "../../../test/agent";
import { createTestApp } from "../../../test/app";
import {
  insertNotification,
  insertProduct,
  insertStore,
  insertUser,
  TEST_PASSWORD,
} from "../../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { USER_DATA_MODELS } from "../../auth/auth.service";

const MINUTE_MS = 60_000;
// Real time: a fixed date older than the TTL would let Mongo delete notifications mid-test
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * MINUTE_MS);

beforeAll(connectMemoryMongoDB);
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

const isRead = async (id: Types.ObjectId) =>
  (await Notification.findById(id).lean())!.readAt !== null;

describe("a guest", () => {
  test("gets 401 on every notification route", async () => {
    const app = createTestApp();
    for (const res of [
      await request(app).get("/api/notifications"),
      await request(app)
        .post("/api/notifications/read")
        .send({ ids: [new Types.ObjectId().toHexString()] }),
      await request(app).post("/api/notifications/read-all"),
    ]) {
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("unauthorized");
    }
  });
});

describe("GET /api/notifications", () => {
  test("gives the newest first, at most the list size, and counts every unread one", async () => {
    const { user, agent } = await signedIn();
    const product = await insertProduct({ title: "TV Nordtek 55", priceCents: 90_000 });
    const total = LIMITS.notificationsListMax + 2;
    for (let i = 0; i < total; i++) {
      await insertNotification(user._id, product._id, {
        priceCents: 90_000 - i,
        createdAt: minutesAgo(i),
        readAt: i === 0 ? minutesAgo(0) : null,
      });
    }

    const res = await agent.get("/api/notifications").expect(200);
    const body = res.body as NotificationsDto;

    expect(body.items).toHaveLength(LIMITS.notificationsListMax);
    expect(body.items.map((item) => item.priceCents)).toEqual(
      Array.from({ length: LIMITS.notificationsListMax }, (_, i) => 90_000 - i),
    );
    expect(body.unreadCount).toBe(total - 1);
    expect(body.items[0]).toMatchObject({
      product: {
        id: product._id.toHexString(),
        title: "TV Nordtek 55",
        storeName: "Demo trgovina A",
      },
      priceCents: 90_000,
      previousPriceCents: 100_000,
      targetPriceCents: null,
      read: true,
    });
    expect(body.items[1]!.read).toBe(false);
    expect(Date.parse(body.items[0]!.createdAt)).not.toBeNaN();
  });

  test("leaves out and does not count notifications of a disabled store or a deleted product", async () => {
    const { user, agent } = await signedIn();
    const shown = await insertProduct({ title: "Vidljiv" });
    const hidden = await insertProduct({ title: "Isključen", storeSlug: "demo-c" });
    const deleted = await insertProduct({ title: "Obrisan" });
    await insertNotification(user._id, shown._id);
    await insertNotification(user._id, hidden._id);
    await insertNotification(user._id, deleted._id);
    await Product.deleteOne({ _id: deleted._id });

    const body = (await agent.get("/api/notifications").expect(200)).body as NotificationsDto;

    expect(body.items.map((item) => item.product.title)).toEqual(["Vidljiv"]);
    expect(body.unreadCount).toBe(1);
  });

  test("shows only the user's own notifications", async () => {
    const { agent } = await signedIn();
    const other = await insertUser();
    const product = await insertProduct({ title: "Tuđi" });
    await insertNotification(other._id, product._id);

    const body = (await agent.get("/api/notifications").expect(200)).body as NotificationsDto;

    expect(body).toEqual({ items: [], unreadCount: 0 });
  });
});

describe("POST /api/notifications/read", () => {
  test("marks the user's own notification and quietly skips someone else's", async () => {
    const { user, agent } = await signedIn();
    const other = await insertUser();
    const product = await insertProduct({ title: "TV" });
    const own = await insertNotification(user._id, product._id);
    const theirs = await insertNotification(other._id, product._id);

    await agent
      .post("/api/notifications/read")
      .send({ ids: [own._id.toHexString(), theirs._id.toHexString()] })
      .expect(204);

    expect(await isRead(own._id)).toBe(true);
    expect(await isRead(theirs._id)).toBe(false);
  });

  test("rejects an empty list with 400", async () => {
    const { agent } = await signedIn();
    const res = await agent.post("/api/notifications/read").send({ ids: [] });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("Odaberi barem jednu obavijest.");
  });
});

describe("POST /api/notifications/read-all", () => {
  test("marks all of the user's notifications and leaves another user's", async () => {
    const { user, agent } = await signedIn();
    const other = await insertUser();
    const product = await insertProduct({ title: "TV" });
    const first = await insertNotification(user._id, product._id);
    const second = await insertNotification(user._id, product._id);
    const theirs = await insertNotification(other._id, product._id);

    await agent.post("/api/notifications/read-all").expect(204);

    expect(await isRead(first._id)).toBe(true);
    expect(await isRead(second._id)).toBe(true);
    expect(await isRead(theirs._id)).toBe(false);
  });
});

describe("CSRF", () => {
  test("both POST routes without the CSRF header get 403 and change nothing", async () => {
    const user = await insertUser();
    const product = await insertProduct({ title: "TV" });
    const notification = await insertNotification(user._id, product._id);
    // A plain agent keeps the cookies but never sends the token header, like a forged form
    const agent = request.agent(createTestApp());
    await agent
      .post("/api/auth/login")
      .send({ email: user.email, password: TEST_PASSWORD })
      .expect(200);

    for (const res of [
      await agent.post("/api/notifications/read").send({ ids: [notification._id.toHexString()] }),
      await agent.post("/api/notifications/read-all"),
    ]) {
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("invalid_csrf_token");
    }
    expect(await isRead(notification._id)).toBe(false);
  });
});

describe("account deletion", () => {
  test("USER_DATA_MODELS holds Notification, and the notifications go with the account", async () => {
    expect(USER_DATA_MODELS).toContain(Notification);
    const { user, agent } = await signedIn();
    const product = await insertProduct({ title: "TV" });
    await insertNotification(user._id, product._id);

    await agent.post("/api/auth/delete").send({ password: TEST_PASSWORD }).expect(204);

    expect(await Notification.countDocuments({ userId: user._id })).toBe(0);
  });
});
