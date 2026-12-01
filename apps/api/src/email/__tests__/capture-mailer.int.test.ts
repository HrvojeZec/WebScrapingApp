import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { CapturedEmail } from "../../db/models/captured-email";
import { clearDatabase, connectMemoryMongoDB, disconnectMemoryMongoDB } from "../../test/mongo";
import { createCaptureMailer } from "../capture-mailer";

const DAY_SECONDS = 24 * 60 * 60;

beforeAll(connectMemoryMongoDB);
afterAll(disconnectMemoryMongoDB);
beforeEach(clearDatabase);

describe("capture mailer", () => {
  test("stores the whole message with the time it was sent", async () => {
    const message = {
      to: "ana@example.com",
      subject: "Nova lozinka za StoreSeeker",
      text: "tekst",
      html: "<p>tekst</p>",
    };
    const mailer = createCaptureMailer();
    expect(mailer.transport).toBe("capture");

    await mailer.send(message);

    const stored = await CapturedEmail.find().lean();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject(message);
    expect(stored[0]?.sentAt).toBeInstanceOf(Date);
  });

  test("keeps captured messages for 24 hours only", async () => {
    await CapturedEmail.init();
    const indexes = await CapturedEmail.collection.indexes();
    expect(indexes.find((index) => index.key.sentAt === 1)?.expireAfterSeconds).toBe(DAY_SECONDS);
  });
});
