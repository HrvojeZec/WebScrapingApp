import { Types } from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { CapturedEmail } from "../../db/models/captured-email";
import { Notification } from "../../db/models/notification";
import { PricePoint } from "../../db/models/price-point";
import { insertProduct, insertStore, insertWishlistItem } from "../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../test/mongo";
import { createControlApp } from "../control";

const app = createControlApp();

beforeAll(connectMemoryMongoDB);
afterAll(disconnectMemoryMongoDB);
beforeEach(clearDatabase);

function captureEmail(to: string, subject: string, sentAt: Date) {
  return CapturedEmail.create({ to, subject, text: `${subject} text`, html: "<p></p>", sentAt });
}

describe("GET /emails/latest", () => {
  test("answers 404 when nothing was sent to the address", async () => {
    const response = await request(app).get("/emails/latest").query({ to: "a@example.test" });

    expect(response.status).toBe(404);
  });

  test("returns the newer of two emails to the address", async () => {
    await captureEmail("a@example.test", "Older", new Date(Date.now() - 60_000));
    await captureEmail("a@example.test", "Newer", new Date());

    const response = await request(app).get("/emails/latest").query({ to: "a@example.test" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ subject: "Newer", text: "Newer text" });
  });

  test("never returns an email sent to another address", async () => {
    await captureEmail("b@example.test", "For b", new Date());

    const response = await request(app).get("/emails/latest").query({ to: "a@example.test" });

    expect(response.status).toBe(404);
  });

  test("answers 400 without an address", async () => {
    expect((await request(app).get("/emails/latest")).status).toBe(400);
  });
});

describe("POST /price-drop", () => {
  async function wishlistedProduct() {
    await insertStore("demo-a");
    const product = await insertProduct({ title: "TV Nordtek 55", priceCents: 100_000 });
    await insertWishlistItem(new Types.ObjectId(), product._id, { addedPriceCents: 100_000 });
    return product;
  }

  test("a price 10 % lower creates one notification and one price point", async () => {
    const product = await wishlistedProduct();

    const response = await request(app)
      .post("/price-drop")
      .send({ productId: product._id.toHexString(), priceCents: 90_000 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ notifications: 1 });
    const notifications = await Notification.find({ productId: product._id }).lean();
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({ priceCents: 90_000, previousPriceCents: 100_000 });
    const points = await PricePoint.find({ productId: product._id }).lean();
    expect(points.map((point) => point.priceCents)).toEqual([90_000]);
  });

  test("the same drop sent again creates no second notification", async () => {
    const product = await wishlistedProduct();
    const body = { productId: product._id.toHexString(), priceCents: 90_000 };
    await request(app).post("/price-drop").send(body);

    const response = await request(app).post("/price-drop").send(body);

    expect(response.body).toEqual({ notifications: 0 });
    expect(await Notification.countDocuments({ productId: product._id })).toBe(1);
  });

  test("answers 404 for a product that does not exist", async () => {
    const response = await request(app)
      .post("/price-drop")
      .send({ productId: new Types.ObjectId().toHexString(), priceCents: 90_000 });

    expect(response.status).toBe(404);
  });

  test.each([0, -100])("answers 400 for priceCents %i", async (priceCents) => {
    const product = await wishlistedProduct();

    const response = await request(app)
      .post("/price-drop")
      .send({ productId: product._id.toHexString(), priceCents });

    expect(response.status).toBe(400);
    expect(await Notification.countDocuments()).toBe(0);
  });

  // Mongoose takes any 12-character string as an ObjectId; a product id is always 24 hex digits
  test.each(["not-an-id", "aaaaaaaaaaaa"])("answers 400 for productId %s", async (productId) => {
    const response = await request(app).post("/price-drop").send({ productId, priceCents: 90_000 });

    expect(response.status).toBe(400);
  });
});
