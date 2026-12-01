import { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { CapturedEmail } from "../../../db/models/captured-email";
import { Product, type ProductDocument } from "../../../db/models/product";
import { User, type UserDocument } from "../../../db/models/user";
import { createCaptureMailer } from "../../../email/capture-mailer";
import type { Mailer } from "../../../email/types";
import { createLogger } from "../../../http/logger";
import { createCaptureLogger } from "../../../test/capture-logger";
import {
  insertProduct,
  insertStore,
  insertUser,
  insertWishlistItem,
} from "../../../test/factories";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../../test/mongo";
import { sendPriceDropDigests } from "../digest";
import { createPriceDropNotifications, type CreatedNotification } from "../price-drops";

const CLIENT_URL = "http://localhost:5173";
const silent = createLogger("silent");

beforeAll(connectMemoryMongoDB);
afterAll(disconnectMemoryMongoDB);
beforeEach(async () => {
  await clearDatabase();
  await insertStore("demo-a");
});

/** Wishlists `titles` for the user, then drops each price by 10 % and runs the alert rule. */
async function dropsFor(user: UserDocument, titles: string[]): Promise<ProductDocument[]> {
  const products: ProductDocument[] = [];
  for (const title of titles) {
    const product = await insertProduct({ title, priceCents: 100_000 });
    await insertWishlistItem(user._id, product._id, { addedPriceCents: 100_000 });
    await Product.updateOne({ _id: product._id }, { $set: { priceCents: 90_000 } });
    products.push(product);
  }
  return products;
}

const created = () => createPriceDropNotifications(new Date());
const send = (notifications: CreatedNotification[], mailer: Mailer = createCaptureMailer()) =>
  sendPriceDropDigests(notifications, { mailer, clientUrl: CLIENT_URL, logger: silent });

describe("sendPriceDropDigests", () => {
  test("two notifications of one user give one email with both products and their links", async () => {
    const user = await insertUser({ email: "ana@example.com", verified: true });
    const products = await dropsFor(user, ["TV Nordtek 55", "Mobitel Kestrel 8"]);

    expect(await send(await created())).toBe(1);

    const emails = await CapturedEmail.find().lean();
    expect(emails).toHaveLength(1);
    expect(emails[0]!.to).toBe("ana@example.com");
    expect(emails[0]!.subject).toBe("Pale su cijene na tvojoj listi želja");
    for (const product of products) {
      expect(emails[0]!.text).toContain(product.title);
      expect(emails[0]!.text).toContain(`${CLIENT_URL}/proizvod/${product._id.toHexString()}`);
    }
    expect(emails[0]!.text).toContain("Demo trgovina A");
    expect(emails[0]!.text).toContain(`${CLIENT_URL}/racun`);
  });

  test("two users get one email each", async () => {
    const ana = await insertUser({ email: "ana@example.com", verified: true });
    const ivo = await insertUser({ email: "ivo@example.com", verified: true });
    await dropsFor(ana, ["TV Nordtek 55"]);
    await dropsFor(ivo, ["Mobitel Kestrel 8"]);

    expect(await send(await created())).toBe(2);

    const recipients = (await CapturedEmail.find().lean()).map((email) => email.to).sort();
    expect(recipients).toEqual(["ana@example.com", "ivo@example.com"]);
  });

  test("an unverified address gets no email", async () => {
    const user = await insertUser({ email: "ana@example.com" });
    await dropsFor(user, ["TV Nordtek 55"]);

    expect(await send(await created())).toBe(0);
    expect(await CapturedEmail.countDocuments()).toBe(0);
  });

  test("a user who turned email alerts off gets no email", async () => {
    const user = await insertUser({ email: "ana@example.com", verified: true });
    await User.updateOne({ _id: user._id }, { $set: { emailAlerts: false } });
    await dropsFor(user, ["TV Nordtek 55"]);

    expect(await send(await created())).toBe(0);
    expect(await CapturedEmail.countDocuments()).toBe(0);
  });

  test("an account stored before the setting existed counts as on", async () => {
    const user = await insertUser({ email: "ana@example.com", verified: true });
    await User.collection.updateOne({ _id: user._id }, { $unset: { emailAlerts: "" } });
    await dropsFor(user, ["TV Nordtek 55"]);

    expect(await send(await created())).toBe(1);
  });

  test("an account deleted after its notification was made gets no email", async () => {
    const user = await insertUser({ email: "ana@example.com", verified: true });
    await dropsFor(user, ["TV Nordtek 55"]);
    const notifications = await created();
    await User.deleteOne({ _id: user._id });

    expect(await send(notifications)).toBe(0);
    expect(await CapturedEmail.countDocuments()).toBe(0);
  });

  test("a mailer that throws gives 0, does not throw, and the log has no address", async () => {
    const user = await insertUser({ email: "ana@example.com", verified: true });
    await dropsFor(user, ["TV Nordtek 55"]);
    const failing: Mailer = {
      transport: "smtp",
      send: () => Promise.reject(new Error("550 mailbox ana@example.com unavailable")),
    };
    const { logger, output } = createCaptureLogger();

    const sent = await sendPriceDropDigests(await created(), {
      mailer: failing,
      clientUrl: CLIENT_URL,
      logger,
    });

    expect(sent).toBe(0);
    expect(output()).toContain("email not sent");
    expect(output()).not.toContain("ana@example.com");
  });

  test("15 notifications of one user give one email with 10 products and the rest counted", async () => {
    const user = await insertUser({ email: "ana@example.com", verified: true });
    await dropsFor(
      user,
      Array.from({ length: 15 }, (_, i) => `Proizvod ${String(i + 1).padStart(2, "0")}`),
    );

    expect(await send(await created())).toBe(1);

    const [email] = await CapturedEmail.find().lean();
    expect(email!.text.match(/Proizvod \d\d/g)).toHaveLength(10);
    expect(email!.text).toContain("i još 5");
  });

  test("no notifications send nothing", async () => {
    expect(await send([])).toBe(0);
    expect(await CapturedEmail.countDocuments()).toBe(0);
  });

  test("a notification of an unknown user id is skipped", async () => {
    const product = await insertProduct({ title: "TV Nordtek 55", priceCents: 100_000 });
    await insertWishlistItem(new Types.ObjectId(), product._id, { addedPriceCents: 100_000 });
    await Product.updateOne({ _id: product._id }, { $set: { priceCents: 90_000 } });

    expect(await send(await created())).toBe(0);
  });
});
